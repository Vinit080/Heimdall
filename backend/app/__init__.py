import os
import uuid
from werkzeug.middleware.proxy_fix import ProxyFix
from flask import Flask, g, request, jsonify, abort
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, verify_jwt_in_request
from flask_bcrypt import Bcrypt
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_migrate import Migrate
from werkzeug.exceptions import HTTPException
from sqlalchemy.exc import IntegrityError
from config import config
from celery import Celery


db = SQLAlchemy()
jwt = JWTManager()
bcrypt = Bcrypt()
migrate = Migrate()
limiter = Limiter(key_func=get_remote_address, default_limits=["600 per minute"])
celery = Celery(__name__)


def create_app(config_name="default"):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    config[config_name].init_app(app)
    if config_name == "production" and os.environ.get("TRUST_PROXY") == "1":
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    bcrypt.init_app(app)
    limiter.init_app(app)
    from app.models.session import UserSession
    from app.models.audit import AuditLog
    from app.models.error_log import ErrorLog  # noqa: F401
    from app.api import bp
    from app.soc import soc, register_commands
    from app.utils.logger import setup_logger

    setup_logger(app)
    app.register_blueprint(bp, url_prefix="/api")
    app.register_blueprint(soc, url_prefix="/api/v1")
    register_commands(app)
    # Keep the old login URLs during client migration, using identical permission checks.
    for rule in list(app.url_map.iter_rules()):
        if rule.rule.startswith("/api/auth/"):
            app.add_url_rule(
                rule.rule.replace("/api/", "/api/v1/", 1),
                rule.endpoint,
                app.view_functions[rule.endpoint],
                methods=rule.methods - {"OPTIONS", "HEAD"},
            )

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return jsonify(error="Invalid session. Sign in again."), 401

    @jwt.token_in_blocklist_loader
    def revoked(header, payload):
        session = UserSession.query.filter_by(
            jti=payload["jti"], is_active=True, user_id=int(payload["sub"])
        ).first()
        if not session or not session.user or not session.user.active:
            return True
        if bool(payload.get("mfa_pending")) != (request.endpoint == "api.login_mfa"):
            return True
        if session.user.role == "Demo Viewer" and not app.config["DEMO"]:
            return True
        g.actor = session.user
        g.uid = session.user_id
        return False

    @app.before_request
    def protect_legacy():
        g.trace = uuid.uuid4().hex
        if request.blueprint != "api" or request.method == "OPTIONS":
            return
        if request.path.startswith(("/api/auth/", "/api/v1/auth/", "/api/health")):
            return
        if not app.config["DEMO"] and (
            request.path.startswith("/api/canary/auth/")
            or request.path == "/api/edr/telemetry"
        ):
            return
        verify_jwt_in_request()
        if g.actor.role != "Admin" or app.config["DEMO"]:
            abort(403)

    @app.errorhandler(Exception)
    def failure(exc):
        db.session.rollback()
        if isinstance(exc, HTTPException):
            return jsonify(error=exc.description), exc.code
        if isinstance(exc, IntegrityError):
            return jsonify(error="Conflicting record. Refresh and retry."), 409
        app.logger.error(
            "Request %s failed (%s)", getattr(g, "trace", "-"), type(exc).__name__
        )
        return jsonify(error="Internal server error"), 500

    @app.after_request
    def finish(response):
        trace = getattr(g, "trace", uuid.uuid4().hex)
        response.headers.update(
            {
                "X-Request-ID": trace,
                "Cache-Control": "no-store",
                "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
                "X-Frame-Options": "DENY",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "no-referrer",
            }
        )
        if request.endpoint in ("web", "root") and (
            app.config["DEMO"] or app.config.get("SERVE_FRONTEND")
        ):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"
            )
        if response.status_code >= 400 and response.is_json:
            data = response.get_json()
            response.set_data(
                app.json.dumps(
                    {
                        "error": "Internal server error"
                        if response.status_code >= 500
                        else data.get("error")
                        or data.get("msg")
                        or data.get("message")
                        or "Request failed",
                        "request_id": trace,
                        "status": response.status_code,
                    }
                )
            )
        if request.method in ("POST", "PUT", "PATCH", "DELETE") or request.endpoint in (
            "soc.download",
            "soc.report",
        ):
            db.session.rollback()
            try:
                path = request.path if request.url_rule else "(unknown)"
                if "/canary/auth/" in path:
                    path = "/api/canary/auth/[redacted]"
                db.session.add(
                    AuditLog(
                        user_id=getattr(g, "uid", None),
                        method=request.method,
                        endpoint=path[:255],
                        status_code=response.status_code,
                        ip_address=request.remote_addr,
                    )
                )
                db.session.commit()
            except Exception:
                db.session.rollback()
                app.logger.error("Audit unavailable for request %s", trace)
        return response

    @app.get("/")
    def root():
        return {
            "service": "Heimdall Cyber Defense API Engine",
            "status": "ok",
            "health": "/api/health",
        }

    return app


def mount_frontend(app, dist):
    """Serve a built SPA bundle alongside the API without a separate proxy."""
    from flask import send_from_directory

    app.config["SERVE_FRONTEND"] = True

    @app.get("/<path:path>")
    def web(path):
        if path == "api" or path.startswith("api/"):
            abort(404)
        filename = path if "." in path else "index.html"
        # Some Windows MIME registries have an empty entry for WebP.
        mimetype = "image/webp" if filename.endswith(".webp") else None
        return send_from_directory(dist, filename, mimetype=mimetype)

    @app.after_request
    def spa(response):
        if request.path == "/":
            return send_from_directory(dist, "index.html")
        return response
