import os
from flask import request, jsonify, current_app
from app.api import bp

@bp.route('/internal/emit', methods=['POST'])
def internal_emit():
    """
    Webhook endpoint for internal scripts (like tarpit.py) to broadcast 
    SocketIO events to the frontend UI without needing Redis for IPC.
    Secured against external spoofing.
    """
    secret = os.environ.get('INTERNAL_WEBHOOK_SECRET') or current_app.config.get('SECRET_KEY')
    header_secret = request.headers.get('X-Internal-Secret')
    is_loopback = request.remote_addr in ('127.0.0.1', '::1', 'localhost')
    
    # Require either the internal secret or local loopback connection
    if not is_loopback and (not header_secret or header_secret != secret):
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data"}), 400
        
    event_name = data.get('event', 'new_threat')
    payload = data.get('payload', {})
    
    # We must import socketio here to avoid circular imports
    from app import socketio
    
    # Broadcast to all connected WebSockets
    socketio.emit(event_name, payload)
    
    return jsonify({"success": True}), 200
