from flask import request, jsonify
from flask_jwt_extended import jwt_required
import psutil
from app.api import bp
from app.models.user import User, ApiKey
from app.models.audit import AuditLog
from app.models.error_log import ErrorLog
from app import db
from app.utils.decorators import require_permission

@bp.route('/admin/users', methods=['GET'])
@require_permission('users:read')
def get_all_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify([{
        "id": u.id,
        "username": u.username,
        "email": u.email,
        "role": u.role,
        "created_at": u.created_at.isoformat() if u.created_at else None,
        "last_login": u.last_login.isoformat() if u.last_login else None
    } for u in users]), 200

@bp.route('/admin/users/<int:user_id>/role', methods=['PUT'])
@require_permission('users:write')
def update_user_role(user_id):
    data = request.get_json()
    new_role = data.get('role')
    
    if new_role not in ['Admin', 'Security Analyst', 'User']:
        return jsonify({"message": "Invalid role specified"}), 400
        
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
        
    user.role = new_role
    db.session.commit()
    return jsonify({"message": f"User role updated to {new_role}"}), 200

@bp.route('/admin/users/<int:user_id>', methods=['DELETE'])
@require_permission('users:delete')
def delete_user(user_id):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
        
    if user.role == 'Admin' and User.query.filter_by(role='Admin').count() <= 1:
        return jsonify({"message": "Cannot delete the last Admin!"}), 400
        
    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "User deleted"}), 200

@bp.route('/admin/audit_logs', methods=['GET'])
@require_permission('audit:read')
def get_audit_logs():
    limit = request.args.get('limit', 100, type=int)
    logs = AuditLog.query.order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return jsonify([log.to_dict() for log in logs]), 200

@bp.route('/admin/error_logs', methods=['GET'])
@require_permission('audit:read')
def get_error_logs():
    limit = request.args.get('limit', 50, type=int)
    logs = ErrorLog.query.order_by(ErrorLog.timestamp.desc()).limit(limit).all()
    return jsonify([log.to_dict() for log in logs]), 200

@bp.route('/admin/apikeys/<int:key_id>', methods=['DELETE'])
@require_permission('api_keys:manage')
def admin_revoke_api_key(key_id):
    key = db.session.get(ApiKey, key_id)
    
    if not key:
        return jsonify({"error": "Key not found"}), 404
        
    key.is_active = False
    db.session.commit()
    
    return jsonify({"message": "API Key revoked globally by Admin."}), 200

@bp.route('/admin/system_health', methods=['GET'])
@require_permission('system:read')
def system_health():
    try:
        cpu_usage = psutil.cpu_percent(interval=0.1)
        memory_info = psutil.virtual_memory()
        disk_info = psutil.disk_usage('/')
        
        # safely get net connections
        try:
            connections = len(psutil.net_connections())
        except Exception:
            connections = 0
            
        return jsonify({
            "cpu_percent": cpu_usage,
            "memory_percent": memory_info.percent,
            "memory_total": memory_info.total,
            "memory_used": memory_info.used,
            "disk_percent": disk_info.percent,
            "disk_total": disk_info.total,
            "disk_free": disk_info.free,
            "active_connections": connections
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
