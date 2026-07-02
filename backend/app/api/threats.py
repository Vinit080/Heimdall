from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
from app.models.ioc import IoC
from app import db
import random
import uuid

@bp.route('/threats', methods=['GET'])
@jwt_required()
def get_threats():
    # Allow filtering by type or status
    ioc_type = request.args.get('type')
    status = request.args.get('status')
    
    query = IoC.query
    if ioc_type:
        query = query.filter_by(type=ioc_type)
    if status:
        query = query.filter_by(status=status)
        
    iocs = query.order_by(IoC.created_at.desc()).all()
    return jsonify([ioc.to_dict() for ioc in iocs]), 200

@bp.route('/threats', methods=['POST'])
@jwt_required()
def create_threat():
    data = request.get_json()
    indicator = data.get('indicator')
    ioc_type = data.get('type', 'IP')
    source = data.get('source', 'Manual Entry')
    severity = data.get('severity', 'Medium')
    confidence = data.get('confidence', 50)
    
    if not indicator:
        return jsonify({"message": "Indicator is required"}), 400
        
    new_ioc = IoC(
        indicator=indicator, 
        type=ioc_type, 
        source=source, 
        severity=severity,
        confidence=confidence
    )
    db.session.add(new_ioc)
    db.session.commit()
    
    return jsonify(new_ioc.to_dict()), 201

@bp.route('/threats/<int:id>', methods=['PUT'])
@jwt_required()
def update_threat(id):
    ioc = db.session.get(IoC, id)
    if not ioc:
        return jsonify({"message": "IoC not found"}), 404
        
    data = request.get_json()
    if 'status' in data:
        ioc.status = data['status']
    if 'severity' in data:
        ioc.severity = data['severity']
    if 'confidence' in data:
        ioc.confidence = data['confidence']
        
    db.session.commit()
    return jsonify(ioc.to_dict()), 200

@bp.route('/threats/generate', methods=['POST'])
@jwt_required()
def generate_threats():
    """Simulates pulling from multiple external threat feeds"""
    count = request.args.get('count', 20, type=int)
    
    sources = ['AlienVault OTX', 'CrowdStrike Falcon', 'Internal Honeypot', 'AbuseIPDB', 'Mandiant']
    types = ['IP', 'URL', 'Domain', 'Hash']
    severities = ['Low', 'Medium', 'High', 'Critical']
    
    new_iocs = []
    for _ in range(count):
        ioc_type = random.choice(types)
        if ioc_type == 'IP':
            indicator = f"{random.randint(1,255)}.{random.randint(1,255)}.{random.randint(1,255)}.{random.randint(1,255)}"
        elif ioc_type == 'URL':
            domains = ['evil.com', 'phishing-login.net', 'malware-drop.org', 'secure-update-now.ru']
            indicator = f"http://{random.choice(domains)}/payload.exe"
        elif ioc_type == 'Domain':
            domains = ['bad-actor.net', 'c2-server.info', 'stolen-data-drop.com']
            indicator = random.choice(domains)
        else:
            indicator = uuid.uuid4().hex + uuid.uuid4().hex  # Mock SHA256
            
        new_ioc = IoC(
            indicator=indicator,
            type=ioc_type,
            source=random.choice(sources),
            confidence=random.randint(40, 100),
            severity=random.choice(severities)
        )
        db.session.add(new_ioc)
        new_iocs.append(new_ioc)
        
    db.session.commit()
    return jsonify({"message": f"Successfully aggregated {count} new IoCs", "count": count}), 201
