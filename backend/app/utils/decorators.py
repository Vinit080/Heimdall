from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app import db
from app.models.user import User
from app.utils.permissions import get_role_permissions

def require_role(role_name):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            uid = user_id.get('id') if isinstance(user_id, dict) else user_id
            user = db.session.get(User, uid)
            if not user or user.role != role_name:
                return jsonify({"error": f"Role '{role_name}' required"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def require_permission(permission_name):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            uid = user_id.get('id') if isinstance(user_id, dict) else user_id
            user = db.session.get(User, uid)
            
            if not user:
                return jsonify({"error": "User not found"}), 401
                
            perms = get_role_permissions(user.role)
            if permission_name not in perms:
                return jsonify({"error": f"Permission '{permission_name}' required"}), 403
                
            return fn(*args, **kwargs)
        return wrapper
    return decorator
