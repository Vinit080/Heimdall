from datetime import datetime, timezone
from app import db


class IoC(db.Model):
    __tablename__ = 'iocs'

    id = db.Column(db.Integer, primary_key=True)
    indicator = db.Column(db.String(255), nullable=False)
    # IP, URL, Domain, Hash
    type = db.Column(db.String(50), nullable=False)
    # AlienVault, Honeypot, etc.
    source = db.Column(db.String(100), nullable=False)
    # 0-100
    confidence = db.Column(db.Integer, nullable=False, default=50)
    severity = db.Column(db.String(50), nullable=False, default='Medium')
    # Active, False Positive, Blocked
    status = db.Column(db.String(50), nullable=False, default='Active')
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'indicator': self.indicator,
            'type': self.type,
            'source': self.source,
            'confidence': self.confidence,
            'severity': self.severity,
            'status': self.status,
            'created_at': (
                self.created_at.isoformat() if self.created_at else None
            )
        }
