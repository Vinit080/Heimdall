from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
import random
from datetime import datetime, timedelta, timezone

import redis
import json
import os

redis_host = 'redis' if os.getenv('FLASK_ENV') == 'production' else 'localhost'
redis_client = redis.Redis(host=redis_host, port=6379, db=0, decode_responses=True)

@bp.route('/intel/cve', methods=['GET'])
@jwt_required()
def get_cve():
    """Returns a simulated feed of recent Common Vulnerabilities and Exposures, with Redis caching."""
    cached_cves = redis_client.get('cves_feed')
    if cached_cves:
        return jsonify(json.loads(cached_cves)), 200

    cves = [
        {
            "id": "CVE-2026-1044",
            "description": "Remote Code Execution vulnerability in major enterprise VPN gateway.",
            "cvss": 9.8,
            "severity": "Critical",
            "published_date": (datetime.now() - timedelta(days=2)).isoformat(),
            "software": "VPN Gateway Pro v12.1"
        },
        {
            "id": "CVE-2026-0812",
            "description": "Cross-Site Scripting (XSS) in popular open-source CMS plugin.",
            "cvss": 6.1,
            "severity": "Medium",
            "published_date": (datetime.now() - timedelta(days=5)).isoformat(),
            "software": "CMS Builder Plugin < 4.2"
        },
        {
            "id": "CVE-2026-2291",
            "description": "Privilege Escalation due to misconfigured permissions in cloud storage daemon.",
            "cvss": 8.4,
            "severity": "High",
            "published_date": (datetime.now() - timedelta(days=10)).isoformat(),
            "software": "CloudStored v2.0"
        },
        {
            "id": "CVE-2026-0001",
            "description": "Information Disclosure via timing side-channel in crypto library.",
            "cvss": 4.3,
            "severity": "Low",
            "published_date": (datetime.now() - timedelta(days=14)).isoformat(),
            "software": "libcrypto-fast"
        },
        {
            "id": "CVE-2026-3004",
            "description": "Zero-day RCE found in widely used virtualization hypervisor.",
            "cvss": 10.0,
            "severity": "Critical",
            "published_date": (datetime.now() - timedelta(hours=12)).isoformat(),
            "software": "HyperOS v9"
        }
    ]
    redis_client.setex('cves_feed', 3600, json.dumps(cves))
    return jsonify(cves), 200

@bp.route('/intel/mitre', methods=['GET'])
@jwt_required()
def get_mitre_matrix():
    """Returns a simplified MITRE ATT&CK Matrix mapping."""
    tactics = [
        {
            "id": "TA0001",
            "name": "Initial Access",
            "techniques": [
                {"id": "T1189", "name": "Drive-by Compromise", "active": random.choice([True, False, False])},
                {"id": "T1190", "name": "Exploit Public-Facing Application", "active": random.choice([True, False])},
                {"id": "T1566", "name": "Phishing", "active": True} # Always active for visual flair
            ]
        },
        {
            "id": "TA0002",
            "name": "Execution",
            "techniques": [
                {"id": "T1059", "name": "Command and Scripting Interpreter", "active": random.choice([True, False])},
                {"id": "T1203", "name": "Exploitation for Client Execution", "active": False},
                {"id": "T1569", "name": "System Services", "active": random.choice([True, False, False])}
            ]
        },
        {
            "id": "TA0003",
            "name": "Persistence",
            "techniques": [
                {"id": "T1098", "name": "Account Manipulation", "active": random.choice([True, False])},
                {"id": "T1543", "name": "Create or Modify System Process", "active": False},
                {"id": "T1546", "name": "Event Triggered Execution", "active": random.choice([True, False])}
            ]
        },
        {
            "id": "TA0004",
            "name": "Privilege Escalation",
            "techniques": [
                {"id": "T1548", "name": "Abuse Elevation Control Mechanism", "active": random.choice([True, False])},
                {"id": "T1068", "name": "Exploitation for Privilege Escalation", "active": True},
                {"id": "T1053", "name": "Scheduled Task/Job", "active": False}
            ]
        },
        {
            "id": "TA0005",
            "name": "Defense Evasion",
            "techniques": [
                {"id": "T1140", "name": "Deobfuscate/Decode Files or Information", "active": False},
                {"id": "T1070", "name": "Indicator Removal", "active": random.choice([True, False])},
                {"id": "T1027", "name": "Obfuscated Files or Information", "active": True}
            ]
        }
    ]
    return jsonify(tactics), 200

import uuid

@bp.route('/intel/stix/export', methods=['GET'])
@jwt_required()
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
