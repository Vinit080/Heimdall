from datetime import datetime, timezone
from app import db


class CanaryToken(db.Model):
    __tablename__ = 'canary_tokens'

    id = db.Column(db.Integer, primary_key=True)
    token_id = db.Column(db.String(64), unique=True, nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    memo = db.Column(db.String(255), nullable=True)
    token_type = db.Column(db.String(50), default='HTTP Decoy URL')
    trigger_count = db.Column(db.Integer, default=0)
    last_triggered_at = db.Column(db.DateTime, nullable=True)
    last_attacker_ip = db.Column(db.String(45), nullable=True)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'token_id': self.token_id,
            'name': self.name,
            'memo': self.memo,
            'token_type': self.token_type,
            'trigger_count': self.trigger_count,
            'last_triggered_at': (
                self.last_triggered_at.isoformat()
                if self.last_triggered_at else None
            ),
            'last_attacker_ip': self.last_attacker_ip,
            'created_at': (
                self.created_at.isoformat() if self.created_at else None
            )
        }
