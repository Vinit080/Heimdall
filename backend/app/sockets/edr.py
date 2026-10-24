from flask_socketio import Namespace, emit, join_room
from app.models.agent import Agent
from app.models.case import Case
from app import db
import logging
import uuid
from datetime import datetime, timezone
from flask import request

logger = logging.getLogger(__name__)

# To route commands to specific agents, we map their hostname/ip to their Socket SID
connected_agents = {}

class EDRNamespace(Namespace):
    def on_connect(self, auth=None):
        from flask import current_app
        import hmac
        expected_key = current_app.config.get('EDR_AGENT_KEY')
        token = None
        if auth and isinstance(auth, dict):
            token = auth.get('token') or auth.get('agent_key')
        if not token:
            token = request.headers.get('X-Agent-Key') or request.args.get('token')

        if expected_key and not current_app.config.get('TESTING'):
            if not token or not hmac.compare_digest(str(token), str(expected_key)):
                logger.warning(f"[EDR Socket] Unauthorized connection attempt from {request.remote_addr}")
                return False

        logger.info(f"[EDR Socket] Client connected: {request.sid}")

    def on_disconnect(self):
        logger.info(f"[EDR Socket] Client disconnected: {request.sid}")
        # Find which agent this SID belonged to
        disconnected_hostname = None
        for hostname, sid in connected_agents.items():
            if sid == request.sid:
                disconnected_hostname = hostname
                break
                
        if disconnected_hostname:
            del connected_agents[disconnected_hostname]
            # Mark agent as offline in DB
            # We don't have app context easily here unless we pass it, but we can do it via current_app
            from flask import current_app
            with current_app.app_context():
                agent = Agent.query.filter_by(hostname=disconnected_hostname).first()
                if agent and agent.status != 'Isolated':
                    agent.status = 'Offline'
                    db.session.commit()
            logger.info(f"[EDR Socket] Agent {disconnected_hostname} marked offline.")

    def on_register(self, data):
        """Called by the agent when it first connects."""
        hostname = data.get('hostname')
        ip = data.get('ip')
        os_info = data.get('os', 'Unknown')
        
        if not hostname:
            return
            
        connected_agents[hostname] = request.sid
        join_room(request.sid)
        
        from flask import current_app
        with current_app.app_context():
            agent = Agent.query.filter_by(hostname=hostname).first()
            if not agent:
                agent = Agent(id=f"agt-{uuid.uuid4().hex[:8]}", hostname=hostname, ip=ip, os=os_info, status='Online') # type: ignore
                db.session.add(agent)
            else:
                if agent.status != 'Isolated':
                    agent.status = 'Online'
                agent.ip = ip
            
            agent.last_seen = datetime.now(timezone.utc)
            db.session.commit()
            
            logger.info(f"[EDR Socket] Agent {hostname} registered with SID {request.sid}")
            
            # If the DB says it should be isolated, tell it immediately
            if agent.status == 'Isolated':
                emit('isolate_command', {}, to=request.sid)

    def on_telemetry(self, data):
        """Continuous stream of telemetry from the agent."""
        hostname = data.get('hostname')
        telemetry = data.get('telemetry')
        
        if not hostname or not telemetry:
            return
            
        from flask import current_app
        with current_app.app_context():
            agent = Agent.query.filter_by(hostname=hostname).first()
            if agent:
                agent.cpu = telemetry.get('cpu', 0.0)
                agent.ram = telemetry.get('ram', 0.0)
                agent.disk = telemetry.get('disk', 0.0)
                agent.last_seen = datetime.now(timezone.utc)
                db.session.commit()

    def on_alert(self, data):
        """Critical alerts sent by the agent (e.g. ransomware detected)"""
        hostname = data.get('hostname', 'Unknown-Endpoint')
        event_type = data.get('event_type')
        severity = data.get('severity', 'Low')
        details = data.get('details', {})
        
        logger.warning(f"[EDR Socket] ALERT from {hostname}: {event_type} - {severity}")
        
        if severity in ['High', 'Critical']:
            from flask import current_app
            with current_app.app_context():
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
                
                new_case = Case(title=title, description=description, severity=severity, status="Open")
                db.session.add(new_case)
                
                agent = Agent.query.filter_by(hostname=hostname).first()
                if agent:
                    agent.alerts += 1
                
                db.session.commit()

def register_edr_events(socketio):
    socketio.on_namespace(EDRNamespace('/edr'))
