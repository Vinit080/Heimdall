from datetime import datetime, timedelta, timezone
import hashlib
import re
import secrets
from flask import abort, current_app, g
from sqlalchemy.exc import IntegrityError
from app import db, bcrypt, limiter
from app.models.user import User
from app.models.session import UserSession
from . import soc, require, body, string, ROLES


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


class Grant(db.Model):
    __tablename__ = "access_grants"
    digest = db.Column(db.String(64), primary_key=True)
    email = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    user_id = db.Column(db.ForeignKey("users.id"))
    expires = db.Column(db.DateTime, nullable=False)


class AccessRequest(db.Model):
    __tablename__ = "access_requests"
    id = db.Column(
        db.String(24), primary_key=True, default=lambda: secrets.token_hex(12)
    )
    email = db.Column(db.String(120), unique=True, nullable=False)
    created = db.Column(db.DateTime, nullable=False, default=now)


@soc.post("/access-requests")
@limiter.limit("5 per minute")
def request_access():
    if current_app.config["DEMO"]:
        abort(403)
    data = body()
    email = string(data, "email", 120).lower()
    if set(data) != {"email"} or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        abort(400, "Enter a valid email address")
    # Keep account, invitation and pending request status private.
    if not (
        User.query.filter(db.func.lower(User.email) == email).first()
        or Grant.query.filter(Grant.email == email, Grant.expires > now()).first()
        or AccessRequest.query.filter_by(email=email).first()
    ):
        db.session.add(AccessRequest(email=email))
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            if not AccessRequest.query.filter_by(email=email).first():
                raise
    return {
        "message": "If eligible, your request will be reviewed by an administrator."
    }, 202


@soc.get("/access-requests")
def access_requests():
    require()
    return [
        {"id": r.id, "email": r.email, "created": r.created.isoformat() + "Z"}
        for r in AccessRequest.query.order_by(AccessRequest.created).limit(50)
    ]


@soc.delete("/access-requests/<rid>")
def deny_access(rid):
    require()
    if AccessRequest.query.filter_by(id=rid).delete() != 1:
        abort(404)
    db.session.commit()
    return {"denied": True}


@soc.post("/access-requests/<rid>/approve")
def approve_access(rid):
    require()
    role = string(body(), "role", 20)
    pending = db.get_or_404(AccessRequest, rid, with_for_update=True)
    email = pending.email
    if AccessRequest.query.filter_by(id=rid).delete() != 1:
        abort(409)
    return issue_grant(email, role, reset=False)


@soc.get("/users")
def users():
    require("SOC Manager", "Tier 1 Analyst", "Tier 2 Analyst")
    return [
        dict(id=u.id, username=u.username, role=u.role, active=u.active)
        for u in User.query.order_by(User.username)
    ]


@soc.patch("/users/<int:uid>")
def update_user(uid):
    require()
    u = db.get_or_404(User, uid)
    data = body()
    if uid == g.uid or not data or set(data) - {"active", "role"}:
        abort(400)
    if "active" in data:
        if type(data["active"]) is not bool:
            abort(400)
        u.active = data["active"]
    if "role" in data:
        role = string(data, "role", 20)
        if role not in ROLES or (
            role == "Demo Viewer" and not current_app.config["DEMO"]
        ):
            abort(400)
        u.role = role
        u.role_id = None
    if not u.active or "role" in data:
        UserSession.query.filter_by(user_id=uid).update({"is_active": False})
        Grant.query.filter_by(user_id=uid).delete()
    db.session.commit()
    return {"active": u.active, "role": u.role}


@soc.post("/grants")
def invite():
    require()
    data = body()
    email = string(data, "email", 120).lower()
    role = string(data, "role", 20)
    AccessRequest.query.filter_by(email=email).delete()
    return issue_grant(email, role, reset=data.get("reset") is True)


def issue_grant(email, role, reset):
    user = User.query.filter(db.func.lower(User.email) == email).first()
    if (
        "@" not in email
        or role not in ROLES
        or (role == "Demo Viewer" and not current_app.config["DEMO"])
    ):
        abort(400)
    if bool(user) != reset:
        abort(409, "Check the email and reset option")
    key = secrets.token_urlsafe(32)
    Grant.query.filter_by(email=email).delete()
    db.session.add(
        Grant(
            digest=digest(key),
            email=email,
            role=role,
            user_id=user.id if user else None,
            expires=now() + timedelta(minutes=30),
        )
    )
    db.session.commit()
    return {"code": key}, 201


@soc.post("/accept")
@limiter.limit("10 per minute")
def accept():
    data = body()
    password = string(data, "password", 72)
    grant = db.session.get(Grant, digest(string(data, "code")))
    if not grant or grant.expires <= now() or not 12 <= len(password.encode()) <= 72:
        abort(400, "Invalid code or password length")
    if grant.user_id:
        u = db.get_or_404(User, grant.user_id)
        UserSession.query.filter_by(user_id=u.id).update({"is_active": False})
    else:
        name = string(data, "username", 64)
        if (
            User.query.filter(db.func.lower(User.username) == name.lower()).first()
            or "@" in name
        ):
            abort(409, "Choose another username")
        u = User(username=name, email=grant.email, role=grant.role)
        db.session.add(u)
    u.password_hash = bcrypt.generate_password_hash(password).decode()
    if Grant.query.filter_by(digest=grant.digest).delete() != 1:
        abort(409)
    db.session.commit()
    return {"message": "Sign in with the new password"}
