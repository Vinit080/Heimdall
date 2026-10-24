from flask import request, jsonify, current_app
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required, get_jwt, decode_token
from app.models.user import User
from app.models.session import UserSession
from app import db, bcrypt, limiter
import ipaddress
import pyotp
import uuid
from app.api import bp

def check_ip_allowlist(user, ip_str):
    if not user.allowed_ips:
        return True
    try:
        ip = ipaddress.ip_address(ip_str)
        allowed_cidrs = [cidr.strip() for cidr in user.allowed_ips.split(',')]
        for cidr in allowed_cidrs:
            if ip in ipaddress.ip_network(cidr):
                return True
        return False
    except Exception:
        return False

def register_device_session(user_id, ip_address, user_agent):
    existing = UserSession.query.filter_by(user_id=user_id, ip_address=ip_address, user_agent=user_agent).first()
    if not existing:
        current_app.logger.warning(f"NEW DEVICE DETECTED for user_id={user_id} from {ip_address} using {user_agent}")

    active_sessions = UserSession.query.filter_by(user_id=user_id, is_active=True).order_by(UserSession.created_at.desc()).all()
    if len(active_sessions) >= 5:
        for session in active_sessions[4:]:
            session.is_active = False

    jti = str(uuid.uuid4())
    new_session = UserSession(
        user_id=user_id,
        jti=jti,
        ip_address=ip_address,
        user_agent=user_agent
    )
    db.session.add(new_session)
    db.session.commit()
    return jti

SUPPORT_EMAILS = {
    'vaishnavipunyarthi.sit.it@gmail.com',
    'sanviraina.it.sit@gmail.com',
    'sanketnagade.it.sit@gmail.com',
    'vinitchakane@gmail.com'
}


@bp.route('/auth/register', methods=['POST'])
@limiter.limit("20 per minute")
def register():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip()
    password = data.get('password') or ''
    
    if not username or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    try:
        if User.query.filter((User.username.ilike(username)) | (User.email.ilike(email))).first():
            return jsonify({"message": "Operator handle or email is already registered"}), 400
            
        is_first_user = User.query.count() == 0
        clean_email = email.lower()
        is_support_user = clean_email in {e.lower() for e in SUPPORT_EMAILS}

        if is_first_user:
            role = 'Admin'
        elif is_support_user:
            role = 'Support'
        else:
            role = 'User'
        
        password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
        new_user = User(
            username=username,
            email=email,
            password_hash=password_hash,
            role=role
        )
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({"message": "User registered successfully", "role": role}), 201
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"[Auth Register Error]: {e}")
        return jsonify({"message": f"Database authorization error: {str(e)}"}), 500

@bp.route('/auth/login', methods=['POST'])
@limiter.limit("20 per minute")
def login():
    data = request.get_json() or {}
    identifier = (data.get('username') or '').strip()
    password = data.get('password') or ''
    
    if not identifier or not password:
        return jsonify({"message": "Credentials required"}), 400

    try:
        user = User.query.filter(
            (User.username.ilike(identifier)) | (User.email.ilike(identifier))
        ).first()
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"[Auth Login DB Error]: {e}")
        return jsonify({"message": f"Database connection error: {str(e)}"}), 500

    if not user:
        return jsonify({"message": "Invalid operator credentials"}), 401

    pw_valid = False
    try:
        pw_valid = bcrypt.check_password_hash(user.password_hash, password)
    except (ValueError, TypeError):
        # Plaintext fallback for legacy/seed users, auto-upgrade to bcrypt
        if user.password_hash == password:
            pw_valid = True
            try:
                user.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
                db.session.commit()
            except Exception:
                db.session.rollback()

    if not pw_valid:
        return jsonify({"message": "Invalid operator credentials"}), 401

    if not check_ip_allowlist(user, request.remote_addr):
        current_app.logger.warning(f"Login denied by IP Allowlist for user_id={user.id} from {request.remote_addr}")
        return jsonify({"message": "Access denied from this network"}), 403

    if user.totp_enabled:
        import datetime
        temp_token = create_access_token(
            identity=str(user.id), 
            additional_claims={"mfa_pending": True},
            expires_delta=datetime.timedelta(minutes=5)
        )
        return jsonify({
            "mfa_required": True,
            "temp_token": temp_token
        }), 200

    jti = register_device_session(user.id, request.remote_addr, request.headers.get('User-Agent'))
    access_token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
    decoded = decode_token(access_token)
    actual_jti = decoded['jti']
    
    session = UserSession.query.filter_by(jti=jti).first()
    if session:
        session.jti = actual_jti
        db.session.commit()

    return jsonify({
        "access_token": access_token, 
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role
        }
    }), 200

@bp.route('/auth/login/mfa', methods=['POST'])
@limiter.limit("5 per minute")
@jwt_required()
def login_mfa():
    claims = get_jwt()
    if not claims.get('mfa_pending'):
        return jsonify({"message": "Invalid token type"}), 400

    data = request.get_json()
    code = data.get('code')
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)

    if not user or not user.totp_secret:
        return jsonify({"message": "MFA not configured"}), 400

    totp = pyotp.TOTP(user.totp_secret)
    if not totp.verify(code):
        return jsonify({"message": "Invalid MFA code"}), 401

    jti_mock = register_device_session(user.id, request.remote_addr, request.headers.get('User-Agent'))
    access_token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
    decoded = decode_token(access_token)
    
    session = UserSession.query.filter_by(jti=jti_mock).first()
    if session:
        session.jti = decoded['jti']
        db.session.commit()

    return jsonify({
        "access_token": access_token, 
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role
        }
    }), 200

@bp.route('/auth/me', methods=['GET'])
@jwt_required()
def get_me():
    if get_jwt().get('mfa_pending'):
        return jsonify({"message": "MFA required"}), 403
        
    current_user_id = get_jwt_identity()
    user = db.session.get(User, current_user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
        
    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "totp_enabled": user.totp_enabled
    }), 200

@bp.route('/auth/mfa/setup', methods=['POST'])
@jwt_required()
def setup_mfa():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    
    if user.totp_enabled:
        return jsonify({"message": "MFA is already enabled"}), 400

    secret = pyotp.random_base32()
    user.totp_secret = secret
    db.session.commit()

    totp = pyotp.TOTP(secret)
    provisioning_uri = totp.provisioning_uri(name=user.email, issuer_name="ThreatNexus")
    
    return jsonify({
        "secret": secret,
        "provisioning_uri": provisioning_uri
    }), 200

@bp.route('/auth/mfa/verify', methods=['POST'])
@jwt_required()
def verify_mfa():
    data = request.get_json()
    code = data.get('code')
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)

    if user.totp_enabled:
        return jsonify({"message": "MFA already verified"}), 400

    totp = pyotp.TOTP(user.totp_secret)
    if totp.verify(code):
        user.totp_enabled = True
        db.session.commit()
        return jsonify({"message": "MFA successfully enabled"}), 200
    
    return jsonify({"message": "Invalid code"}), 400

@bp.route('/auth/sessions', methods=['GET'])
@jwt_required()
def get_sessions():
    user_id = get_jwt_identity()
    sessions = UserSession.query.filter_by(user_id=user_id).order_by(UserSession.last_active.desc()).all()
    return jsonify([s.to_dict() for s in sessions]), 200

@bp.route('/auth/sessions/<int:session_id>', methods=['DELETE'])
@jwt_required()
def revoke_session(session_id):
    user_id = get_jwt_identity()
    session = db.session.get(UserSession, session_id)
    if not session or str(session.user_id) != str(user_id):
        return jsonify({"message": "Session not found"}), 404
        
    session.is_active = False
    db.session.commit()
    return jsonify({"message": "Session revoked"}), 200
