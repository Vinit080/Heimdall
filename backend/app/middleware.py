import time
from flask import request, g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models.audit import AuditLog
from app import db

def register_middleware(app):
    @app.before_request
    def start_timer():
        g.start_time = time.time()

    @app.after_request
    def process_after_request(response):
        # 1. Observability: Log latency
        if hasattr(g, 'start_time'):
            latency_ms = (time.time() - g.start_time) * 1000
            # We pass latency_ms and status_code so the JSONFormatter can extract them
            app.logger.info("Request completed", extra={'latency_ms': round(latency_ms, 2), 'status_code': response.status_code})

        # 2. Security: Add Security Headers
        response.headers['Content-Security-Policy'] = "default-src 'self'; img-src 'self' data: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';"
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'

        # 3. Existing Audit Log
        if request.method in ['POST', 'PUT', 'DELETE', 'PATCH']:
            user_id = None
            try:
                verify_jwt_in_request(optional=True)
                uid = get_jwt_identity()
                user_id = uid.get('id') if isinstance(uid, dict) else uid
            except Exception:
                pass
            
            log = AuditLog(
                user_id=user_id,
                method=request.method,
                endpoint=request.path,
                status_code=response.status_code,
                ip_address=request.headers.get('CF-Connecting-IP') or request.remote_addr
            )
            
            try:
                db.session.add(log)
                db.session.commit()
            except Exception as e:
                db.session.rollback()
                app.logger.error(f"Failed to write audit log: {e}")
                
        return response
