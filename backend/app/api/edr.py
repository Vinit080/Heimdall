import hmac
import logging
import uuid
from datetime import datetime, timezone
from flask import request, jsonify, current_app
from app.api import bp
from app.models.case import Case
from app.models.ioc import IoC
from app.models.agent import Agent
from app.models.user import ApiKey
from app import db, bcrypt, limiter
from app.utils.decorators import require_permission

logger = logging.getLogger(__name__)


def verify_agent_auth():
    """Verify that incoming EDR request is authenticated via agent key or API key."""
    agent_key = request.headers.get('X-Agent-Key') or request.headers.get('X-API-Key')
    if not agent_key:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            agent_key = auth_header.split(' ', 1)[1]

    if not agent_key:
        return False

    # Check against configured EDR_AGENT_KEY
    expected_agent_key = current_app.config.get('EDR_AGENT_KEY')
    if expected_agent_key and hmac.compare_digest(str(agent_key), str(expected_agent_key)):
        return True

    # Check against ApiKey database table
    prefix = agent_key[:8]
    keys = ApiKey.query.filter_by(prefix=prefix, is_active=True).all()
    for key in keys:
        if bcrypt.check_password_hash(key.key_hash, agent_key):
            key.usage_count += 1
            key.last_used_at = datetime.now(timezone.utc)
            db.session.commit()
            return True

    return False


@bp.route('/edr/telemetry', methods=['POST'])
@limiter.limit("120 per minute")
def receive_telemetry():
    if not verify_agent_auth():
        return jsonify({"error": "Unauthorized: valid X-Agent-Key or X-API-Key required"}), 401

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
        
    hostname = data.get('hostname', 'Unknown-Endpoint')
    event_type = data.get('event_type')
    severity = data.get('severity', 'Low')
    details = data.get('details', {})
    
    logger.info(f"[EDR] Received {severity} alert from {hostname}: {event_type}")
    
    # If the severity is High or Critical, automatically escalate to an Incident Case
    if severity in ['High', 'Critical']:
        title = f"[EDR Alert] {event_type} on {hostname}"
        
        description_lines = [
            f"**Endpoint:** {hostname}",
            f"**Alert Type:** {event_type}",
            f"**Severity:** {severity}",
            "\n**Telemetry Details:**"
        ]
        
        for k, v in details.items():
            description_lines.append(f"- **{k}**: {v}")
            
        description = "\n".join(description_lines)
        
        new_case = Case(
            title=title,
            description=description,
            severity=severity,
            status="Open"
        )
        
        db.session.add(new_case)
        db.session.commit()
        logger.info(f"[EDR] Auto-created Case for {hostname}")
        
    # Register / Update Agent
    ip = request.headers.get('CF-Connecting-IP') or request.remote_addr
    agent = Agent.query.filter_by(hostname=hostname).first()
    if not agent:
        agent = Agent(id=f"agt-{uuid.uuid4().hex[:8]}", hostname=hostname, ip=ip, os='Windows (Agent)', status='Online')
        db.session.add(agent)
    
    agent.last_seen = datetime.now(timezone.utc)
    
    telemetry = data.get('telemetry')
    if telemetry:
        agent.cpu = telemetry.get('cpu', 0.0)
        agent.ram = telemetry.get('ram', 0.0)
        agent.disk = telemetry.get('disk', 0.0)
    
    # Check command queue for the agent (if it's isolated, tell the agent)
    command = agent.status or 'Online'
        
    if event_type:
        agent.alerts = (agent.alerts or 0) + 1
        
    db.session.commit()
        
    return jsonify({"status": "received", "action": "logged", "command": command}), 200


@bp.route('/edr/agents', methods=['GET'])
@require_permission('edr:read')
def get_agents():
    agents = Agent.query.all()
    return jsonify([a.to_dict() for a in agents]), 200


@bp.route('/edr/agents/<agent_id>/isolate', methods=['POST'])
@require_permission('edr:isolate')
def isolate_agent(agent_id):
    agent = db.session.get(Agent, agent_id)
    if not agent:
        return jsonify({"error": "Agent not found"}), 404
        
    agent.status = 'Isolated' if agent.status != 'Isolated' else 'Online'
    db.session.commit()
    
    return jsonify(agent.to_dict()), 200

