import uuid
from datetime import datetime, timezone
from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app import db, socketio
from app.api import bp
from app.models.canary_token import CanaryToken
from app.models.threat_event import ThreatEvent


@bp.route('/canary/tokens', methods=['GET'])
@jwt_required()
def list_canary_tokens():
    """Returns all configured Honey-Tokens."""
    tokens = CanaryToken.query.order_by(CanaryToken.created_at.desc()).all()
    return jsonify([t.to_dict() for t in tokens]), 200


@bp.route('/canary/generate', methods=['POST'])
@jwt_required()
def generate_canary():
    """Generates and persists a tracking Honey-Token (Canary Decoy)."""
    data = request.get_json() or {}
    name = data.get('name', 'Unlabeled Trap')
    memo = data.get('memo', 'Deception token')
    token_type = data.get('token_type', 'HTTP Decoy URL')

    token_id = uuid.uuid4().hex
    canary_url = f"{request.host_url}api/canary/auth/{token_id}"

    new_token = CanaryToken(
        token_id=token_id,
        name=name,
        memo=memo,
        token_type=token_type
    )
    db.session.add(new_token)
    db.session.commit()

    return jsonify({
        "message": "Honey-Token deployed successfully",
        "token": new_token.to_dict(),
        "bait_url": canary_url,
        "instructions": (
            "Place this URL or token in bait locations (e.g., '.env', "
            "config files, decoy git repos, or internal spreadsheets). "
            "Any access triggers an instant Critical alarm."
        )
    }), 201


@bp.route('/canary/tokens/<token_id>', methods=['DELETE'])
@jwt_required()
def delete_canary(token_id):
    """Deletes/revokes an active Honey-Token."""
    token = CanaryToken.query.filter_by(token_id=token_id).first()
    if not token:
        return jsonify({"error": "Canary token not found"}), 404

    db.session.delete(token)
    db.session.commit()
    return jsonify({"message": "Canary token revoked successfully"}), 200


@bp.route('/canary/auth/<token_id>', methods=['GET', 'POST'])
def trigger_canary(token_id):
    """
    Decoy endpoint. When an attacker accesses this fake URL,
    Heimdall captures their fingerprint and triggers an alert.
    """
    token = CanaryToken.query.filter_by(token_id=token_id).first()
    if not token:
        return jsonify({"message": "Invalid API Key or expired token"}), 401

    attacker_ip = request.remote_addr
    user_agent = request.headers.get('User-Agent', 'Unknown')
    now = datetime.now(timezone.utc)

    # 1. Update Token Hit Telemetry
    token.trigger_count += 1
    token.last_triggered_at = now
    token.last_attacker_ip = attacker_ip

    # 2. Log Critical Threat Event
    new_threat = ThreatEvent(
        timestamp=now,
        source_ip=attacker_ip,
        country_code="UNKNOWN",
        destination_port=443 if request.is_secure else 80,
        protocol="HTTP/HTTPS",
        threat_type="Honey-Token Triggered",
        severity="Critical",
        source=f"Canary Engine: {token.name}"
    )
    db.session.add(new_threat)
    db.session.commit()

    # 3. Real-Time Socket.IO Alert broadcast to all active analysts
    try:
        socketio.emit('new_threat', {
            "id": str(new_threat.id),
            "source_ip": attacker_ip,
            "threat_type": f"CANARY TRIPPED: {token.name}",
            "severity": "Critical",
            "country": "UNKNOWN",
            "timestamp": now.isoformat()
        })
    except Exception as e:
        print(f"[CANARY] WebSocket broadcast error: {e}")

    # 4. Optional Discord Alert
    try:
        from app.services.notifier import send_discord_alert
        import threading
        alert_data = {
            'sha256': f"TRAP: {token.name}",
            'threat_score': 100,
            'entropy': 0,
            'indicators_found': [
                f"IP: {attacker_ip}",
                f"Agent: {user_agent}",
                f"Trap Name: {token.name}"
            ]
        }
        threading.Thread(target=send_discord_alert, args=(alert_data,)).start()
    except Exception:
        pass

    # Return deceptive generic response so attacker thinks it was invalid credentials
    return jsonify({"message": "Invalid credentials or unauthorized"}), 401
