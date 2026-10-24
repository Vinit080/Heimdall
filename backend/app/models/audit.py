from app import db
from datetime import datetime, timezone


class AuditLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    # Nullable for unauthenticated requests
    user_id = db.Column(db.Integer, nullable=True)
    method = db.Column(db.String(10), nullable=False)
    endpoint = db.Column(db.String(255), nullable=False)
    status_code = db.Column(db.Integer, nullable=False)
    ip_address = db.Column(db.String(45), nullable=True)
    timestamp = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'method': self.method,
            'endpoint': self.endpoint,
            'status_code': self.status_code,
            'ip_address': self.ip_address,
            'timestamp': self.timestamp.isoformat() + 'Z'
        }
