from app import db
from datetime import datetime, timezone
from cryptography.fernet import Fernet
from flask import current_app


def get_fernet():
    key = current_app.config.get('ENCRYPTION_KEY')
    if not key:
        if current_app.config.get('TESTING') or current_app.config.get('DEBUG'):
            key = b'sixkO4UjV5Fz_O_5X01n2vYmB87J4tE0WjBf9F4h8E0='
        else:
            raise RuntimeError("CRITICAL SECURITY ERROR: ENCRYPTION_KEY must be configured in production!")
    elif isinstance(key, str):
        key = key.encode('utf-8')
    return Fernet(key)


class MailIntegration(db.Model):
    __tablename__ = 'mail_integrations'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    imap_server = db.Column(db.String(255), nullable=False)
    imap_user = db.Column(db.String(255), nullable=False)
    imap_password = db.Column(db.String(255), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )

    def __init__(
        self, user_id, imap_server, imap_user, imap_password, is_active=True
    ):
        self.user_id = user_id
        self.imap_server = imap_server
        self.imap_user = imap_user
        if imap_password:
            self.imap_password = (
                get_fernet().encrypt(imap_password.encode()).decode()
            )
        else:
            self.imap_password = imap_password
        self.is_active = is_active

    @property
    def decrypted_password(self):
        if not self.imap_password:
            return None
        try:
            return get_fernet().decrypt(self.imap_password.encode()).decode()
        except Exception:
            # Fallback if existing passwords weren't encrypted
            return self.imap_password

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "imap_server": self.imap_server,
            "imap_user": self.imap_user,
            "is_active": self.is_active,
            "created_at": (
                self.created_at.isoformat() if self.created_at else None
            )
        }


class SecurityConfig(db.Model):
    __tablename__ = 'security_configs'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    provider = db.Column(db.String(50), nullable=False, index=True)
    config_data = db.Column(db.Text, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def set_config(self, data_dict):
        import json
        raw_json = json.dumps(data_dict)
        self.config_data = get_fernet().encrypt(raw_json.encode()).decode()

    def get_config(self):
        import json
        try:
            decrypted = get_fernet().decrypt(self.config_data.encode()).decode()
            return json.loads(decrypted)
        except Exception:
            return {}

    def to_dict(self):
        return {
            "id": self.id,
            "provider": self.provider,
            "config": self.get_config(),
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

