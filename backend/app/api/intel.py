from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
from app import db
from datetime import datetime, timezone

@bp.route('/intel/mitre', methods=['GET'])
@jwt_required()
def get_mitre_matrix():
    """Returns a dynamic MITRE ATT&CK Matrix mapping correlated with real database events."""
    from app.models.case import Case
    from app.models.threat_event import ThreatEvent
    from app.models.agent import Agent
    
    # 1. Direct Telemetry Signals
    has_public_port_attacks = db.session.query(ThreatEvent.id).filter(
        ThreatEvent.destination_port.in_([22, 80, 443, 3389, 445, 8080])
    ).first() is not None

    has_phishing = db.session.query(ThreatEvent.id).filter(
        (ThreatEvent.source.ilike('%imap%')) | (ThreatEvent.threat_type.ilike('%phish%'))
    ).first() is not None

    has_canary_trips = db.session.query(ThreatEvent.id).filter(
        ThreatEvent.threat_type.ilike('%Honey-Token%')
    ).first() is not None

    has_shell_commands = db.session.query(ThreatEvent.id).filter(
        (ThreatEvent.threat_type.ilike('%cowrie%')) | (ThreatEvent.threat_type.ilike('%command%'))
    ).first() is not None

    has_isolated_endpoints = db.session.query(Agent.id).filter(
        Agent.status == 'Isolated'
    ).first() is not None

    # 2. Case Context Signals
    open_cases = Case.query.filter_by(status='Open').all()
    case_corpus = " ".join([f"{c.title} {c.description}".lower() for c in open_cases])

    def check_active(tech_id, signal, fallback_keywords):
        if signal or tech_id.lower() in case_corpus:
            return True
        for kw in fallback_keywords:
            if kw.lower() in case_corpus:
                return True
        return False

    tactics = [
        {
            "id": "TA0001",
            "name": "Initial Access",
            "techniques": [
                {"id": "T1189", "name": "Drive-by Compromise", "active": check_active("T1189", False, ["drive-by", "watering hole"])},
                {"id": "T1190", "name": "Exploit Public-Facing Application", "active": check_active("T1190", has_public_port_attacks, ["public-facing", "cowrie", "cve"])},
                {"id": "T1566", "name": "Phishing", "active": check_active("T1566", has_phishing, ["phishing", "attachment", "email"])}
            ]
        },
        {
            "id": "TA0002",
            "name": "Execution",
            "techniques": [
                {"id": "T1059", "name": "Command and Scripting Interpreter", "active": check_active("T1059", has_shell_commands, ["command", "powershell", "bash", "cmd"])},
                {"id": "T1203", "name": "Exploitation for Client Execution", "active": check_active("T1203", False, ["client execution", "macro"])},
                {"id": "T1569", "name": "System Services", "active": check_active("T1569", False, ["system services", "service execution"])}
            ]
        },
        {
            "id": "TA0003",
            "name": "Persistence",
            "techniques": [
                {"id": "T1098", "name": "Account Manipulation", "active": check_active("T1098", has_canary_trips, ["account manipulation", "credential reset"])},
                {"id": "T1543", "name": "Create or Modify System Process", "active": check_active("T1543", False, ["system process", "service creation"])},
                {"id": "T1546", "name": "Event Triggered Execution", "active": check_active("T1546", False, ["event triggered", "wmi", "startup"])}
            ]
        },
        {
            "id": "TA0004",
            "name": "Privilege Escalation",
            "techniques": [
                {"id": "T1548", "name": "Abuse Elevation Control Mechanism", "active": check_active("T1548", has_isolated_endpoints, ["uac", "sudo", "elevation"])},
                {"id": "T1068", "name": "Exploitation for Privilege Escalation", "active": check_active("T1068", False, ["privilege escalation", "root exploit"])},
                {"id": "T1053", "name": "Scheduled Task/Job", "active": check_active("T1053", False, ["scheduled task", "cron"])}
            ]
        },
        {
            "id": "TA0005",
            "name": "Defense Evasion",
            "techniques": [
                {"id": "T1140", "name": "Deobfuscate/Decode Files or Information", "active": check_active("T1140", False, ["deobfuscate", "base64"])},
                {"id": "T1070", "name": "Indicator Removal", "active": check_active("T1070", False, ["indicator removal", "clear logs"])},
                {"id": "T1027", "name": "Obfuscated Files or Information", "active": check_active("T1027", False, ["packed", "encrypted payload", "high entropy"])}
            ]
        }
    ]
    return jsonify(tactics), 200

import uuid
from app.api.apikeys import require_api_key

@bp.route('/intel/stix/export', methods=['GET'])
@require_api_key
def export_stix():
    """Exports active IOCs in STIX 2.1 JSON format for Enterprise Firewalls & SIEMs."""
    from app.models.ioc import IoC
    iocs = IoC.query.all()
    
    stix_objects = []
    
    # Create the required STIX Identity object representing Heimdall
    heimdall_identity_id = f"identity--{uuid.uuid4()}"
    now_utc = datetime.now(timezone.utc).isoformat()
    identity = {
        "type": "identity",
        "spec_version": "2.1",
        "id": heimdall_identity_id,
        "created": now_utc,
        "modified": now_utc,
        "name": "Heimdall Enterprise SOC",
        "identity_class": "system"
    }
    stix_objects.append(identity)
    
    for ioc in iocs:
        stix_type = "indicator"
        
        # Map Heimdall IOC types to STIX pattern syntax
        pattern = ""
        if ioc.type == "IP":
            pattern = f"[ipv4-addr:value = '{ioc.indicator}']"
        elif ioc.type == "Domain":
            pattern = f"[domain-name:value = '{ioc.indicator}']"
        elif ioc.type == "Hash":
            pattern = f"[file:hashes.'SHA-256' = '{ioc.indicator}']"
        elif ioc.type == "URL":
            pattern = f"[url:value = '{ioc.indicator}']"
        else:
            continue # Skip unsupported types
            
        indicator = {
            "type": stix_type,
            "spec_version": "2.1",
            "id": f"indicator--{uuid.uuid4()}",
            "created_by_ref": heimdall_identity_id,
            "created": ioc.created_at.isoformat() + "Z",
            "modified": ioc.created_at.isoformat() + "Z",
            "name": f"Malicious {ioc.type}",
            "description": ioc.source,
            "indicator_types": ["malicious-activity"],
            "pattern": pattern,
            "pattern_type": "stix",
            "valid_from": ioc.created_at.isoformat() + "Z"
        }
        stix_objects.append(indicator)
        
    bundle = {
        "type": "bundle",
        "id": f"bundle--{uuid.uuid4()}",
        "objects": stix_objects
    }
    
    return jsonify(bundle), 200
