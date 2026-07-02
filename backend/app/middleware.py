from flask import request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models.audit import AuditLog
from app import db

def register_middleware(app):
    @app.after_request
    def audit_log(response):
        # Only log mutating requests (POST, PUT, DELETE, PATCH)
        if request.method in ['POST', 'PUT', 'DELETE', 'PATCH']:
            user_id = None
            try:
                # Attempt to extract user identity if JWT is present
                verify_jwt_in_request(optional=True)
                user_id = get_jwt_identity()
            except Exception:
                pass
            
            log = AuditLog(
                user_id=user_id,
                method=request.method,
                endpoint=request.path,
                status_code=response.status_code,
                ip_address=request.remote_addr
            )
            
            try:
                db.session.add(log)
                db.session.commit()
            except Exception as e:
                db.session.rollback()
                app.logger.error(f"Failed to write audit log: {e}")
                
        return response
