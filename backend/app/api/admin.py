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
    from app.models.role import Role
    data = request.get_json()
    new_role = data.get('role')
    
    # Check if role exists in DB or in default list
    db_role = Role.query.filter_by(name=new_role).first()
    if not db_role and new_role not in ['Admin', 'Security Analyst', 'User']:
        return jsonify({"message": f"Role '{new_role}' does not exist"}), 400
        
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
        
    user.role = new_role
    if db_role:
        user.role_id = db_role.id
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


# ==========================================
# DYNAMIC SUPABASE RBAC MANAGEMENT ENDPOINTS
# ==========================================

@bp.route('/admin/roles', methods=['GET'])
@require_permission('users:read')
def get_all_roles():
    """List all roles from Supabase database with their assigned permissions."""
    from app.models.role import Role
    roles = Role.query.order_by(Role.id.asc()).all()
    return jsonify([r.to_dict() for r in roles]), 200


@bp.route('/admin/roles', methods=['POST'])
@require_permission('users:write')
def create_role():
    """Create a new custom role in Supabase database."""
    from app.models.role import Role, Permission
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    description = (data.get('description') or '').strip()
    permission_slugs = data.get('permissions') or []

    if not name or len(name) < 2:
        return jsonify({"message": "Role name is required (min 2 characters)"}), 400

    if Role.query.filter_by(name=name).first():
        return jsonify({"message": f"Role '{name}' already exists"}), 400

    new_role = Role(name=name, description=description, is_system=False)

    if permission_slugs:
        perms = []
        for slug in permission_slugs:
            perm = Permission.query.filter_by(slug=slug).first()
            if not perm:
                perm = Permission(slug=slug, name=slug, category="Custom")
                db.session.add(perm)
            perms.append(perm)
        new_role.permissions = perms

    db.session.add(new_role)
    db.session.commit()
    return jsonify(new_role.to_dict()), 201


@bp.route('/admin/roles/<int:role_id>', methods=['PUT'])
@require_permission('users:write')
def update_role(role_id):
    """Update role description or assigned permissions."""
    from app.models.role import Role, Permission
    role = db.session.get(Role, role_id)
    if not role:
        return jsonify({"message": "Role not found"}), 404

    data = request.get_json() or {}
    if 'description' in data:
        role.description = (data.get('description') or '').strip()

    if 'name' in data and not role.is_system:
        new_name = (data.get('name') or '').strip()
        if new_name and new_name != role.name:
            if Role.query.filter_by(name=new_name).first():
                return jsonify({"message": f"Role '{new_name}' already exists"}), 400
            role.name = new_name

    if 'permissions' in data:
        permission_slugs = data.get('permissions') or []
        perms = []
        for slug in permission_slugs:
            perm = Permission.query.filter_by(slug=slug).first()
            if not perm:
                perm = Permission(slug=slug, name=slug, category="Custom")
                db.session.add(perm)
            perms.append(perm)
        role.permissions = perms

    db.session.commit()
    return jsonify(role.to_dict()), 200


@bp.route('/admin/roles/<int:role_id>', methods=['DELETE'])
@require_permission('users:delete')
def delete_role(role_id):
    """Delete a custom role (system roles cannot be deleted)."""
    from app.models.role import Role
    role = db.session.get(Role, role_id)
    if not role:
        return jsonify({"message": "Role not found"}), 404

    if role.is_system:
        return jsonify({"message": "Cannot delete core system role"}), 400

    # Check if any user is currently assigned to this role
    assigned_count = User.query.filter((User.role_id == role.id) | (User.role == role.name)).count()
    if assigned_count > 0:
        return jsonify({"message": f"Cannot delete role: {assigned_count} operator(s) currently assigned. Reassign them first."}), 400

    db.session.delete(role)
    db.session.commit()
    return jsonify({"message": f"Role '{role.name}' deleted successfully"}), 200


@bp.route('/admin/permissions', methods=['GET'])
@require_permission('users:read')
def get_all_permissions():
    """List all available granular permissions grouped by category."""
    from app.models.role import Permission
    perms = Permission.query.order_by(Permission.category.asc(), Permission.name.asc()).all()
    return jsonify([p.to_dict() for p in perms]), 200
