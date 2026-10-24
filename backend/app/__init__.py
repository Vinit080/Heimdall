from flask import Flask, jsonify, request
from config import config
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from celery import Celery
from flask_socketio import SocketIO
from flask_migrate import Migrate
from werkzeug.middleware.proxy_fix import ProxyFix
import os

db = SQLAlchemy()
jwt = JWTManager()
bcrypt = Bcrypt()
migrate = Migrate()


def get_client_ip():
    """Extract real client IP, prioritizing Cloudflare CF-Connecting-IP header."""
    cf_ip = request.headers.get('CF-Connecting-IP')
    if cf_ip:
        return cf_ip.strip()
    return get_remote_address()


limiter = Limiter(
    key_func=get_client_ip,
    default_limits=["200 per minute", "2000 per hour"]
)
celery = Celery(__name__, broker='redis://localhost:6379/0', backend='redis://localhost:6379/0')
socketio = SocketIO()


def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    config[config_name].init_app(app)

    # Apply ProxyFix so Flask respects X-Forwarded-For and X-Forwarded-Proto behind reverse proxy
    app.wsgi_app = ProxyFix(
        app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_port=1, x_prefix=1
    )

    # Configure Redis and Celery if provided, otherwise gracefully fall back to memory
    redis_url = os.getenv('REDIS_URL') or os.getenv('CELERY_BROKER_URL')
    if redis_url:
        app.config['CELERY_BROKER_URL'] = redis_url
        app.config['CELERY_RESULT_BACKEND'] = redis_url
        app.config['RATELIMIT_STORAGE_URI'] = redis_url
        celery.conf.update(app.config)
    else:
        app.config['RATELIMIT_STORAGE_URI'] = 'memory://'

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    bcrypt.init_app(app)
    
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload: dict) -> bool:
        jti = jwt_payload["jti"]
        # Skip blocklist for mfa_pending tokens as they aren't tied to a session yet
        if jwt_payload.get("mfa_pending"):
            return False
            
        from app.models.session import UserSession
        session = db.session.query(UserSession).filter_by(jti=jti).first()
        if not session or not session.is_active:
            return True
        return False
        
    cors_origins = os.getenv('CORS_ORIGINS', '*').split(',') if os.getenv('CORS_ORIGINS') else '*'
    CORS(app, resources={r"/api/*": {"origins": cors_origins}})
    limiter.init_app(app)
    
    # Initialize SocketIO. In production with multiple workers, message_queue coordinates events via Redis if available
    socketio_kwargs = {"cors_allowed_origins": cors_origins}
    if redis_url and config_name == 'production':
        socketio_kwargs["message_queue"] = redis_url

    socketio.init_app(app, **socketio_kwargs)

    from app.sockets.sandbox import register_sandbox_events
    from app.sockets.edr import register_edr_events
    register_sandbox_events(socketio)
    register_edr_events(socketio)

    # Global Error Handlers
    @app.errorhandler(404)
    def not_found_error(error):
        return jsonify({"error": "Resource not found", "status": 404}), 404

    @app.errorhandler(429)
    def ratelimit_error(error):
        return jsonify({"error": f"Rate limit exceeded: {error.description}", "status": 429}), 429

    @app.errorhandler(Exception)
    def handle_exception(error):
        db.session.rollback()
        
        from flask import request
        from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
        import traceback
        
        user_id = None
        try:
            # We don't want the error handler to crash if jwt is invalid
            verify_jwt_in_request(optional=True)
            uid = get_jwt_identity()
            user_id = uid.get('id') if isinstance(uid, dict) else uid
        except Exception:
            pass
            
        tb = traceback.format_exc()
        app.logger.error(f"Unhandled Exception: {str(error)}\n{tb}")
        
        from app.models.error_log import ErrorLog
        error_log = ErrorLog(
            user_id=user_id,
            endpoint=request.path,
            method=request.method,
            error_message=str(error),
            traceback_data=tb,
            ip_address=request.headers.get('CF-Connecting-IP') or request.remote_addr
        )
        
        try:
            db.session.add(error_log)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            app.logger.error(f"Failed to save error log: {e}")
            
        from werkzeug.exceptions import HTTPException
        if isinstance(error, HTTPException):
            return jsonify({"error": error.description, "status": error.code}), error.code
            
        return jsonify({"error": "Internal server error", "status": 500}), 500

    # Register Blueprints
    from app.api import bp as api_bp
    app.register_blueprint(api_bp, url_prefix='/api')

    # Root Health & Discovery Endpoint for Load Balancers & Direct Probes
    @app.route('/', methods=['GET', 'HEAD'])
    def root_index():
        return jsonify({
            "service": "Heimdall Cyber Defense API Engine",
            "status": "ok",
            "health": "/api/health",
            "documentation": "https://www.heimdall.bond",
            "support": "https://support.heimdall.bond"
        }), 200

    # Clean Favicon handler to eliminate 404 log noise
    @app.route('/favicon.ico', methods=['GET', 'HEAD'])
    def favicon():
        return ('', 204)

    # Active Deception Barrier against automated vulnerability recon bots
    @app.route('/.env', methods=['GET', 'POST', 'HEAD'])
    @app.route('/.git', methods=['GET', 'POST', 'HEAD'])
    @app.route('/config.js', methods=['GET', 'POST', 'HEAD'])
    def block_recon_probes():
        return jsonify({
            "error": "Access Denied: Recon probe intercepted by Heimdall Perimeter",
            "status": 403
        }), 403

    # Initialize Logger
    from app.utils.logger import setup_logger
    setup_logger(app)

    # Register Middleware
    from app.middleware import register_middleware
    register_middleware(app)

    return app
