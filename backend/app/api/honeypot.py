from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
from app import db
from app.models.threat_event import ThreatEvent
from sqlalchemy import func, desc

@bp.route('/honeypot/events', methods=['GET'])
@jwt_required()
def get_honeypot_events():
    """Returns the latest threat events from the database."""
    # We query the latest 20 events. (Ideally filtered by source='honeypot' if using multiple sources)
    recent_events = ThreatEvent.query.order_by(ThreatEvent.timestamp.desc()).limit(20).all()
    
    events = [
        {
            "id": str(evt.id),
            "source_ip": evt.source_ip,
            "country": evt.country_code or "Unknown",
            "target_port": evt.destination_port or 0,
            "protocol": evt.protocol or "TCP",
            "timestamp": evt.timestamp.isoformat() + "Z" if evt.timestamp else ""
        }
        for evt in recent_events
    ]
    return jsonify(events), 200

@bp.route('/honeypot/stats', methods=['GET'])
@jwt_required()
def get_honeypot_stats():
    """Returns aggregated honeypot statistics for charting from DB."""
    
    # Top 5 Ports
    port_counts = db.session.query(
        ThreatEvent.destination_port, 
        func.count(ThreatEvent.id).label('total')
    ).filter(ThreatEvent.destination_port.isnot(None)).group_by(ThreatEvent.destination_port).order_by(desc('total')).limit(5).all()
    
    top_ports = []
    for p in port_counts:
        # Provide a standard service name mapping if possible, else just port
        port_num = p[0]
        name = str(port_num)
        if port_num == 22: name = "22 (SSH)"
        elif port_num == 3389: name = "3389 (RDP)"
        elif port_num == 445: name = "445 (SMB)"
        elif port_num == 23: name = "23 (Telnet)"
        elif port_num == 80: name = "80 (HTTP)"
        top_ports.append({"port": name, "attacks": p[1]})
        
    # Top 5 Countries
    country_counts = db.session.query(
        ThreatEvent.country_code, 
        func.count(ThreatEvent.id).label('total')
    ).group_by(ThreatEvent.country_code).order_by(desc('total')).limit(5).all()
    
    top_countries = [
        {"country": c[0] or "Unknown", "attacks": c[1]}
        for c in country_counts
    ]
    
    stats = {
        "top_ports": top_ports,
        "top_countries": top_countries
    }
    return jsonify(stats), 200

import hashlib
import uuid
import math
import re
from flask import request

def calculate_entropy(data):
    """Calculates Shannon Entropy of a byte array to detect packing/encryption."""
    if not data:
        return 0.0
    entropy = 0
    for x in range(256):
        p_x = float(data.count(x)) / len(data)
        if p_x > 0:
            entropy += - p_x * math.log(p_x, 2)
    return entropy

def extract_strings(data, min_length=5):
    """Extracts printable ASCII strings from binary data."""
    strings = re.findall(b'[ -~]{%d,}' % min_length, data)
    return [s.decode('ascii', errors='ignore') for s in strings]

@bp.route('/honeypot/upload', methods=['POST'])
@jwt_required()
def upload_virus_to_honeypot():
    """Uploads a file and performs custom in-house static malware analysis."""
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    content = file.read()
    file_size = len(content)
    md5_hash = hashlib.md5(content, usedforsecurity=False).hexdigest()
    sha256_hash = hashlib.sha256(content).hexdigest()
    
    # ==========================================
    # Heimdall Custom Static Analysis Engine
    # ==========================================
    
    # 1. Shannon Entropy (High entropy > 7.2 usually means packed or encrypted)
    entropy = calculate_entropy(content)
    is_packed = entropy > 7.2
    
    # 2. Suspicious String / Indicator Extraction
    strings = extract_strings(content)
    suspicious_indicators = [
        'cmd.exe', 'powershell', 'WScript.Shell', 'CreateRemoteThread', 
        'VirtualAlloc', 'LoadLibrary', 'http://', 'https://', 'Invoke-Expression',
        'stratum+tcp://', 'WSAStartup', 'Software\\Microsoft\\Windows\\CurrentVersion\\Run'
    ]
    
    found_indicators = list(set([ind for ind in suspicious_indicators if any(ind.lower() in s.lower() for s in strings)]))
    
    # 3. Heuristic Scoring
    threat_score = 0
    
    if is_packed:
        threat_score += 40  # High entropy strongly implies obfuscation/packing
        
    threat_score += (len(found_indicators) * 15)  # Add weight for every suspicious string found
    
    is_malicious = threat_score >= 50
    threat_level = "Low"
    if threat_score >= 70:
        threat_level = "Critical"
    elif threat_score >= 40:
        threat_level = "High"
    elif threat_score >= 20:
        threat_level = "Medium"

    # Discord Alert Integration
        try:
            from app.services.notifier import send_discord_alert
            if threat_level in ["High", "Critical"]:
                import threading
                alert_data = {
                    'sha256': sha256_hash,
                    'threat_score': threat_score,
                    'entropy': round(entropy, 2),
                    'indicators_found': found_indicators
                }
                threading.Thread(target=send_discord_alert, args=(alert_data,)).start()
        except ImportError:
            pass

    result = {
        "message": "File statically analyzed by Heimdall Core Engine",
        "filename": file.filename,
        "size_bytes": file_size,
        "md5": md5_hash,
        "sha256": sha256_hash,
        "entropy": round(entropy, 2),
        "is_packed": is_packed,
        "indicators_found": found_indicators,
        "threat_score": threat_score,
        "is_malicious": is_malicious,
        "threat_level": threat_level,
        "analysis_id": str(uuid.uuid4())
    }
    
    return jsonify(result), 200

