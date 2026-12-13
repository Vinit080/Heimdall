import click
from flask import Blueprint, g, request, abort, current_app
from flask_jwt_extended import verify_jwt_in_request
from app import db, bcrypt
from app.models.user import User

soc = Blueprint("soc", __name__)
ROLES = {
    "Admin",
    "SOC Manager",
    "Tier 1 Analyst",
    "Tier 2 Analyst",
    "Auditor",
    "Demo Viewer",
}


@soc.before_request
def authorize():
    if request.endpoint in {
        "soc.ingest",
        "soc.accept",
        "soc.request_access",
        "soc.environment",
        "soc.intake",
        "soc.track",
    }:
        return
    verify_jwt_in_request()
    if g.actor.role not in ROLES:
        abort(403)
    if g.actor.role == "Auditor" and request.endpoint not in {
        "soc.incidents",
        "soc.incident",
        "soc.audit",
        "soc.report",
        "soc.updates",
        "soc.me",
    }:
        abort(403)
    if request.method != "GET" and g.actor.role in {"Auditor", "Demo Viewer"}:
        abort(403)


def require(*roles):
    if g.actor.role not in ("Admin", *roles):
        abort(403)


def body():
    data = request.get_json()
    if not isinstance(data, dict):
        abort(400, "Expected a JSON object")
    return data


def string(data, key, limit=160, optional=False):
    value = data.get(key, "")
    if (
        not isinstance(value, str)
        or len(value) > limit
        or "\0" in value
        or (not optional and not value.strip())
    ):
        abort(400, f"Invalid {key}")
    return value.strip()


@soc.get("/environment")
def environment():
    return {"demo": current_app.config["DEMO"]}


def register_commands(app):
    maintenance.retention(app)

    @app.cli.command("bootstrap")
    @click.argument("username")
    @click.argument("email")
    @click.password_option()
    def bootstrap(username, email, password):
        """Create the initial administrator only on an empty installation."""
        if (
            User.query.count()
            or password != password.strip()
            or not 12 <= len(password.encode()) <= 72
            or "@" not in email
        ):
            raise click.ClickException(
                "Requires empty users table, email and a 12–72 byte password"
            )
        db.session.add(
            User(
                username=username,
                email=email.lower(),
                role="Admin",
                password_hash=bcrypt.generate_password_hash(password).decode(),
            )
        )
        db.session.commit()


from . import (
    accounts,
    telemetry,
    investigation,
    security,
    operations,
    reports,
    lab,
    maintenance,
    hunt,
)  # noqa: E402,F401
