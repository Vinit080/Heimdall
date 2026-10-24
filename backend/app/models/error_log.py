from app import db
from datetime import datetime, timezone


class ErrorLog(db.Model):
    __tablename__ = 'error_logs'

    id = db.Column(db.Integer, primary_key=True)
    # Nullable for unauthenticated requests
    user_id = db.Column(db.Integer, nullable=True)
    endpoint = db.Column(db.String(255), nullable=True)
    method = db.Column(db.String(10), nullable=True)
    error_message = db.Column(db.Text, nullable=False)
    traceback_data = db.Column(db.Text, nullable=True)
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
            'endpoint': self.endpoint,
            'method': self.method,
            'error_message': self.error_message,
            'traceback_data': self.traceback_data,
            'ip_address': self.ip_address,
            'timestamp': self.timestamp.isoformat() + 'Z'
        }
