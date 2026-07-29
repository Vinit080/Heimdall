from datetime import datetime, timezone
from app import db

class IoC(db.Model):
    __tablename__ = 'iocs'
    
    id = db.Column(db.Integer, primary_key=True)
    indicator = db.Column(db.String(255), nullable=False)
    type = db.Column(db.String(50), nullable=False) # IP, URL, Domain, Hash
    source = db.Column(db.String(100), nullable=False) # AlienVault, Honeypot, etc.
    confidence = db.Column(db.Integer, nullable=False, default=50) # 0-100
    severity = db.Column(db.String(50), nullable=False, default='Medium')
    status = db.Column(db.String(50), nullable=False, default='Active') # Active, False Positive, Blocked
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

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
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
