from app import db
from datetime import datetime, timezone


class ThreatEvent(db.Model):
    __tablename__ = 'threat_events'
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), index=True
    )
    source_ip = db.Column(db.String(45), nullable=False)
    country_code = db.Column(db.String(5), nullable=True)
    destination_port = db.Column(db.Integer, nullable=True)
    protocol = db.Column(db.String(10), nullable=True)
    threat_type = db.Column(db.String(100), nullable=True)
    severity = db.Column(db.String(20), nullable=True)
    # e.g., 'honeypot', 'generator'
    source = db.Column(db.String(50), nullable=True)

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'timestamp': (
                self.timestamp.isoformat() + 'Z' if self.timestamp else None
            ),
            'source_ip': self.source_ip,
            'country': self.country_code or 'Unknown',
            'target_port': self.destination_port,
            'protocol': self.protocol or 'TCP',
            'type': self.threat_type,
            'severity': self.severity,
            'source': self.source
        }
