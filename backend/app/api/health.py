from flask import jsonify, current_app
from app.api import bp
from app import db
from sqlalchemy import text

@bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'ok',
        'message': 'Heimdall API is running'
    }), 200

@bp.route('/health/db', methods=['GET'])
def health_db():
    uri = current_app.config.get('SQLALCHEMY_DATABASE_URI', '')
    masked_uri = uri
    if '@' in uri and ':' in uri:
        try:
            prefix, rest = uri.split('://', 1)
            auth, host = rest.rsplit('@', 1)
            user = auth.split(':', 1)[0]
            masked_uri = f"{prefix}://{user}:***@{host}"
        except Exception:
            masked_uri = "postgresql://***"
    try:
        res = db.session.execute(text("SELECT 1;")).scalar()
        return jsonify({
            "status": "connected",
            "db_result": res,
            "database_uri": masked_uri
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            "status": "error",
            "exception": str(e),
            "exception_type": type(e).__name__,
            "database_uri": masked_uri
        }), 500

