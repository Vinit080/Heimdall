from flask import Flask, jsonify
from config import config
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from celery import Celery
from flask_socketio import SocketIO

db = SQLAlchemy()
jwt = JWTManager()
bcrypt = Bcrypt()
limiter = Limiter(key_func=get_remote_address)
celery = Celery(__name__, broker='redis://localhost:6379/0', backend='redis://localhost:6379/0')
socketio = SocketIO()

def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Configure Redis and Celery from app config
    import os
    redis_url = os.getenv('CELERY_BROKER_URL', 'redis://localhost:6379/0')
    app.config['CELERY_BROKER_URL'] = redis_url
    app.config['CELERY_RESULT_BACKEND'] = redis_url
    celery.conf.update(app.config)

    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}}) # Allow CORS for frontend
    limiter.init_app(app)
    
    # Initialize SocketIO with Redis message queue to support external emitters (Celery, Kafka Consumers)
    socketio.init_app(app, cors_allowed_origins="*", message_queue=redis_url, async_mode='gevent')

    # Global Error Handlers
    @app.errorhandler(404)
    def not_found_error(error):
        return jsonify({"error": "Resource not found", "status": 404}), 404

    @app.errorhandler(429)
    def ratelimit_error(error):
        return jsonify({"error": f"Rate limit exceeded: {error.description}", "status": 429}), 429

    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({"error": "Internal server error", "status": 500}), 500

    # Register Blueprints
    from app.api import bp as api_bp
    app.register_blueprint(api_bp, url_prefix='/api')

    from app.api.intel import bp as intel_bp
    app.register_blueprint(intel_bp, url_prefix='/api')
    
    from app.api.ai import bp as ai_bp
    app.register_blueprint(ai_bp, url_prefix='/api')

    # Register Middleware
    from app.middleware import register_middleware
    register_middleware(app)

    return app
