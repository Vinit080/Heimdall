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
    pw_diag = {}
    if '@' in uri and ':' in uri:
        try:
            prefix, rest = uri.split('://', 1)
            auth, host = rest.rsplit('@', 1)
            user, pw = auth.split(':', 1)
            masked_uri = f"{prefix}://{user}:***@{host}"
            pw_diag = {
                "pw_len": len(pw),
                "has_percent40": "%40" in pw,
                "has_at": "@" in pw,
                "pw_prefix": pw[:2] if len(pw) >= 2 else pw,
                "pw_suffix": pw[-2:] if len(pw) >= 2 else pw,
                "user": user,
            }
        except Exception as e:
            masked_uri = "postgresql://***"
            pw_diag = {"parse_err": str(e)}
    try:
        res = db.session.execute(text("SELECT 1;")).scalar()
        return jsonify({
            "status": "connected",
            "db_result": res,
            "database_uri": masked_uri,
            "pw_diag": pw_diag
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            "status": "error",
            "exception": str(e),
            "exception_type": type(e).__name__,
            "database_uri": masked_uri,
            "pw_diag": pw_diag
        }), 500

