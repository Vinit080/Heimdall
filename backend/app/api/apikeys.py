import secrets
from datetime import datetime, timezone
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db, bcrypt
from app.api import bp
from app.models.user import ApiKey, User
from functools import wraps
from app.utils.decorators import require_role

def require_api_key(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        api_key = request.headers.get('X-API-Key')
        if not api_key:
            return jsonify({"message": "Missing API Key header"}), 401
            
        # Verify API Key
        # Since we only store hashes, we must find the key by prefix first if we want to optimize, 
        # or just check all active keys. For scale, storing prefix + hash is best.
        prefix = api_key[:8]
        keys = ApiKey.query.filter_by(prefix=prefix, is_active=True).all()
        
        valid_key = None
        for key in keys:
            if bcrypt.check_password_hash(key.key_hash, api_key):
                valid_key = key
                break
                
        if not valid_key:
            return jsonify({"message": "Invalid API Key"}), 401
            
        # Update usage stats
        valid_key.usage_count += 1
        valid_key.last_used_at = datetime.now(timezone.utc)
        db.session.commit()
            
        # You could attach the user to request or g object here
        return f(*args, **kwargs)
    return decorated_function

@bp.route('/apikeys', methods=['GET'])
@jwt_required()
def list_api_keys():
    user_id = get_jwt_identity()
    keys = ApiKey.query.filter_by(user_id=user_id, is_active=True).all()
    
    return jsonify([{
        "id": k.id,
        "name": k.name,
        "prefix": k.prefix,
        "created_at": k.created_at.isoformat() if k.created_at else None,
        "usage_count": k.usage_count,
        "last_used_at": k.last_used_at.isoformat() if k.last_used_at else None
    } for k in keys]), 200

@bp.route('/apikeys', methods=['POST'])
@jwt_required()
def generate_api_key():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    name = data.get('name', 'Default Key')
    
    # Generate a secure 32-byte API key
    raw_key = "hmdl_" + secrets.token_urlsafe(32)
    prefix = raw_key[:8]
    key_hash = bcrypt.generate_password_hash(raw_key).decode('utf-8')
    
    new_key = ApiKey(user_id=user_id, key_hash=key_hash, prefix=prefix, name=name)
    db.session.add(new_key)
    db.session.commit()
    
    return jsonify({
        "message": "API Key generated successfully. Save this now, it won't be shown again.",
        "api_key": raw_key,
        "name": name
    }), 201

@bp.route('/apikeys/<int:key_id>', methods=['DELETE'])
@jwt_required()
def revoke_api_key(key_id):
    user_id = get_jwt_identity()
    key = ApiKey.query.filter_by(id=key_id, user_id=user_id).first()
    
    if not key:
        return jsonify({"error": "Key not found"}), 404
        
    key.is_active = False
    db.session.commit()
    
    return jsonify({"message": "API Key revoked."}), 200

@bp.route('/apikeys/all', methods=['GET'])
@require_role('Admin')
def list_all_api_keys():
    keys = ApiKey.query.order_by(ApiKey.created_at.desc()).all()
    
    return jsonify([{
        "id": k.id,
        "name": k.name,
        "prefix": k.prefix,
        "username": k.user.username if k.user else 'Unknown',
        "is_active": k.is_active,
        "created_at": k.created_at.isoformat() if k.created_at else None,
        "usage_count": k.usage_count,
        "last_used_at": k.last_used_at.isoformat() if k.last_used_at else None
    } for k in keys]), 200
