from datetime import timedelta
import ipaddress
import pyotp
from flask import request, abort, g
from flask_jwt_extended import create_access_token, decode_token, get_jwt, jwt_required
from app import db, bcrypt, limiter
from app.models.user import User
from app.models.session import UserSession
from app.soc import body, string
from app.soc.accounts import now
from app.api import bp


def issue(user, pending=False):
    if not pending:
        user.last_login = now()
        for session in (
            UserSession.query.filter_by(user_id=user.id, is_active=True)
            .order_by(UserSession.created_at.desc())
            .offset(4)
        ):
            session.is_active = False
    token = create_access_token(
        identity=str(user.id),
        additional_claims={"mfa_pending": pending},
        expires_delta=timedelta(minutes=5 if pending else 60),
    )
    db.session.add(
        UserSession(
            user_id=user.id,
            jti=decode_token(token)["jti"],
            ip_address=request.remote_addr,
            user_agent=request.headers.get("User-Agent", "")[:255],
        )
    )
    db.session.commit()
    if pending:
        return {"mfa_required": True, "temp_token": token}
    return {"access_token": token, "user": profile(user)}


def profile(user):
    return dict(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        totp_enabled=user.totp_enabled,
    )


@bp.post("/auth/register")
def register():
    abort(403, "An invitation is required")


@bp.post("/auth/login")
@limiter.limit("10 per minute")
def login():
    data = body()
    identifier = string(data, "username", 120).lower()
    pw = string(data, "password", 72)
    user = User.query.filter(
        (db.func.lower(User.username) == identifier)
        | (db.func.lower(User.email) == identifier)
    ).first()
    try:
        valid = (
            user
            and user.active
            and len(pw.encode()) <= 72
            and bcrypt.check_password_hash(user.password_hash, pw)
        )
    except (TypeError, ValueError):
        valid = False
    if not valid:
        abort(401, "Invalid credentials")
    g.uid = user.id
    if user.allowed_ips and not any(
        ipaddress.ip_address(request.remote_addr) in ipaddress.ip_network(net.strip())
        for net in user.allowed_ips.split(",")
    ):
        abort(403)
    return issue(user, user.totp_enabled)


@bp.post("/auth/login/mfa")
@limiter.limit("5 per minute")
@jwt_required()
def login_mfa():
    if not g.actor.totp_enabled or not pyotp.TOTP(g.actor.totp_secret).verify(
        string(body(), "code", 6)
    ):
        abort(401)
    if (
        UserSession.query.filter_by(jti=get_jwt()["jti"], is_active=True).update(
            {"is_active": False}
        )
        != 1
    ):
        abort(401)
    return issue(g.actor)


@bp.get("/auth/me")
@jwt_required()
def me():
    return profile(g.actor)


@bp.post("/auth/logout")
@jwt_required()
def logout():
    UserSession.query.filter_by(jti=get_jwt()["jti"]).update({"is_active": False})
    db.session.commit()
    return {}, 200


@bp.post("/auth/mfa/setup")
@jwt_required()
def setup():
    if g.actor.totp_enabled:
        abort(409)
    g.actor.totp_secret = pyotp.random_base32()
    db.session.commit()
    return {"secret": g.actor.totp_secret}


@bp.post("/auth/mfa/verify")
@jwt_required()
@limiter.limit("5 per minute")
def verify():
    if (
        g.actor.totp_enabled
        or not g.actor.totp_secret
        or not pyotp.TOTP(g.actor.totp_secret).verify(string(body(), "code", 6))
    ):
        abort(400)
    g.actor.totp_enabled = True
    UserSession.query.filter(
        UserSession.user_id == g.uid, UserSession.jti != get_jwt()["jti"]
    ).update({"is_active": False})
    db.session.commit()
    return {"message": "Enabled"}


@bp.get("/auth/sessions")
@jwt_required()
def sessions():
    return [
        s.to_dict()
        for s in UserSession.query.filter_by(user_id=g.uid)
        .order_by(UserSession.id.desc())
        .limit(50)
    ]


@bp.delete("/auth/sessions/<int:sid>")
@jwt_required()
def revoke(sid):
    if not UserSession.query.filter_by(id=sid, user_id=g.uid).update(
        {"is_active": False}
    ):
        abort(404)
    db.session.commit()
    return {"message": "Revoked"}
