from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timezone
from app.api import bp
from app.models.ioc import IoC
from app.models.threat_event import ThreatEvent
from app.models.canary_token import CanaryToken
from app.models.agent import Agent
from app.models.audit import AuditLog
from app import db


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


from sqlalchemy import func

@bp.route('/hunt', methods=['POST'])
def threat_hunt():
    data = request.get_json() or {}
    query_str = data.get('query', '').strip()

    query = ThreatEvent.query

    tokens = query_str.split()
    free_terms = []

    for token in tokens:
        if '=' in token:
            k, v = token.split('=', 1)
            k = k.strip().lower()
            v = v.strip().strip('"\'')
            if k == 'index':
                if v == 'honeypot':
                    query = query.filter((ThreatEvent.threat_type.ilike('%honeypot%')) | (ThreatEvent.source.ilike('%honeypot%')))
                elif v == 'edr':
                    query = query.filter((ThreatEvent.source.ilike('%edr%')) | (ThreatEvent.threat_type.ilike('%agent%')))
                elif v in ('canary', 'token'):
                    query = query.filter(ThreatEvent.threat_type.ilike('%Honey-Token%'))
            elif k in ('src_ip', 'ip'):
                if '*' in v:
                    query = query.filter(ThreatEvent.source_ip.like(v.replace('*', '%')))
                else:
                    query = query.filter(ThreatEvent.source_ip == v)
            elif k in ('dest_port', 'port'):
                try:
                    query = query.filter(ThreatEvent.destination_port == int(v))
                except ValueError:
                    pass
            elif k == 'severity':
                query = query.filter(ThreatEvent.severity.ilike(v))
            elif k == 'protocol':
                query = query.filter(ThreatEvent.protocol.ilike(v))
            elif k == 'country':
                query = query.filter(ThreatEvent.country_code.ilike(v))
        else:
            free_terms.append(token)

    for term in free_terms:
        term_clean = term.strip('"\'')
        if term_clean:
            query = query.filter(
                (ThreatEvent.source_ip.ilike(f"%{term_clean}%")) |
                (ThreatEvent.threat_type.ilike(f"%{term_clean}%")) |
                (ThreatEvent.source.ilike(f"%{term_clean}%")) |
                (ThreatEvent.country_code.ilike(f"%{term_clean}%"))
            )

    total_scanned = db.session.query(func.count(ThreatEvent.id)).scalar() or 0
    results = query.order_by(ThreatEvent.timestamp.desc()).limit(100).all()

    out = []
    for r in results:
        out.append({
            "timestamp": r.timestamp.isoformat() if r.timestamp else "",
            "ip": r.source_ip or "0.0.0.0",  # nosec B104
            "port": r.destination_port or 0,
            "raw": (
                f"severity={r.severity or 'Medium'} type=\"{r.threat_type or 'General'}\" "
                f"source=\"{r.source or 'Sensor'}\" proto={r.protocol or 'TCP'} "
                f"src_ip={r.source_ip} dest_port={r.destination_port} country={r.country_code or 'UNKNOWN'}"
            )
        })

    return jsonify({"events": out, "count": total_scanned}), 200


