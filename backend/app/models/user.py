from app import db
from datetime import datetime, timezone
from app.models.role import Role  # noqa: F401 (Ensures Role is registered for foreign key resolution)


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(
        db.String(64), unique=True, index=True, nullable=False
    )
    email = db.Column(db.String(120), unique=True, index=True, nullable=False)
    active = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())
    password_hash = db.Column(db.String(128), nullable=False)
    # Roles: Admin, Security Analyst, Support, User
    role = db.Column(db.String(20), nullable=False, default='User')
    role_id = db.Column(db.Integer, db.ForeignKey('roles.id'), nullable=True)
    assigned_role = db.relationship('Role', backref=db.backref('users', lazy=True))
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )
    last_login = db.Column(db.DateTime, nullable=True)
    totp_secret = db.Column(db.String(32), nullable=True)
    totp_enabled = db.Column(db.Boolean, default=False)
    # Comma-separated CIDRs
    allowed_ips = db.Column(db.String(255), nullable=True)

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def __repr__(self):
        return f'<User {self.username} ({self.role})>'


class ApiKey(db.Model):
    __tablename__ = 'api_keys'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    key_hash = db.Column(db.String(128), unique=True, nullable=False)
    # Store first 8 chars for display
    prefix = db.Column(db.String(8), nullable=False)
    name = db.Column(db.String(64), nullable=False, default="Default Key")
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc)
    )
    is_active = db.Column(db.Boolean, default=True)
    usage_count = db.Column(db.Integer, default=0, nullable=False)
    last_used_at = db.Column(db.DateTime, nullable=True)

    user = db.relationship('User', backref=db.backref('api_keys', lazy=True))

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def __repr__(self):
        return f'<ApiKey {self.prefix}***>'
