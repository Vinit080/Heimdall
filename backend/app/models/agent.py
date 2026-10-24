from app import db
from datetime import datetime, timezone


class Agent(db.Model):
    __tablename__ = 'agents'
    id = db.Column(db.String(64), primary_key=True)
    hostname = db.Column(db.String(255), nullable=False)
    ip = db.Column(db.String(64), nullable=False)
    os = db.Column(db.String(128))
    status = db.Column(db.String(32), default='Online')
    last_seen = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )
    alerts = db.Column(db.Integer, default=0)
    cpu = db.Column(db.Float, default=0.0)
    ram = db.Column(db.Float, default=0.0)
    disk = db.Column(db.Float, default=0.0)

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if getattr(self, 'alerts', None) is None:
            self.alerts = 0
        if getattr(self, 'status', None) is None:
            self.status = 'Online'

    def to_dict(self):
        return {
            'id': self.id,
            'hostname': self.hostname,
            'ip': self.ip,
            'os': self.os,
            'status': self.status,
            'last_seen': (
                self.last_seen.isoformat() if self.last_seen else None
            ),
            'alerts': self.alerts,
            'cpu': self.cpu,
            'ram': self.ram,
            'disk': self.disk
        }
