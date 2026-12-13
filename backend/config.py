"""No implicit loading of old developer or remote database configuration."""

import os
import re
import secrets
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from cryptography.fernet import Fernet


def database_uri(raw_url):
    """Normalize postgres:// scheme and route IPv6-only Supabase direct hosts via IPv4 pooler."""
    # Reassembling a SQLite URL with urlunsplit drops the empty authority.
    if raw_url.startswith("sqlite:"):
        return raw_url
    url = raw_url.replace("postgres://", "postgresql://", 1)
    parts = urlsplit(url)
    host = parts.hostname or ""
    match = re.fullmatch(r"db\.([a-zA-Z0-9_-]+)\.supabase\.co", host)
    query = parts.query
    if match or host.endswith(".pooler.supabase.com"):
        params = dict(parse_qsl(query, keep_blank_values=True))
        if "sslmode" not in params:
            params["sslmode"] = "require"
            query = urlencode(params)
    if not match:
        return urlunsplit((parts.scheme, parts.netloc, parts.path, query, parts.fragment))
    ref = match.group(1)
    region = os.getenv("SUPABASE_POOLER_REGION", "ap-northeast-2")
    pooler_host = os.getenv("SUPABASE_POOLER_HOST", f"aws-0-{region}.pooler.supabase.com")
    user = parts.username or "postgres"
    user_part = f"{user}.{ref}" if "." not in user else user
    auth = f"{user_part}:{parts.password}" if parts.password is not None else user_part
    netloc = f"{auth}@{pooler_host}:{parts.port or 5432}"
    return urlunsplit((parts.scheme, netloc, parts.path, query, parts.fragment))


class Config:
    TESTING = False
    DEMO = False
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
        "hide_parameters": True,
    }
    MAX_CONTENT_LENGTH = 2 * 1024 * 1024
    JWT_TOKEN_LOCATION = ["headers"]
    BATCH_SIZE = 500

    @classmethod
    def init_app(cls, app):
        app.config.update(
            SECRET_KEY=secrets.token_hex(32),
            JWT_SECRET_KEY=secrets.token_hex(32),
            ENCRYPTION_KEY=Fernet.generate_key(),
            RATELIMIT_STORAGE_URI="memory://",
        )
        if cls.TESTING:
            return
        if cls.DEMO:
            Path(app.instance_path).mkdir(exist_ok=True, parents=True)
            app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + str(
                Path(app.instance_path) / "demo.db"
            )
            return
        if cls is Production:
            for key in (
                "SECRET_KEY",
                "JWT_SECRET_KEY",
                "ENCRYPTION_KEY",
                "DATABASE_URL",
                "REDIS_URL",
            ):
                if len(os.getenv(key, "")) < (12 if key.endswith("URL") else 32):
                    raise RuntimeError(f"Missing or invalid {key}")
                app.config[key] = os.environ[key]
            Fernet(app.config["ENCRYPTION_KEY"])
            if app.config["SECRET_KEY"] == app.config["JWT_SECRET_KEY"]:
                raise RuntimeError("Use distinct signing keys")
            app.config["SQLALCHEMY_DATABASE_URI"] = database_uri(
                os.environ["DATABASE_URL"]
            )
            app.config["RATELIMIT_STORAGE_URI"] = os.environ["REDIS_URL"]
            app.config["RATELIMIT_SWALLOW_ERRORS"] = True
            app.config["RATELIMIT_IN_MEMORY_FALLBACK_ENABLED"] = True
        else:
            app.config["SQLALCHEMY_DATABASE_URI"] = database_uri(
                os.getenv("SOC_DEV_URL", "sqlite:///development.db")
            )
            app.config["ENCRYPTION_KEY"] = os.getenv("ENCRYPTION_KEY")
        app.config["BATCH_SIZE"] = max(
            1, min(int(os.getenv("SOC_BATCH_SIZE", "500")), 2000)
        )


class Testing(Config):
    TESTING = True
    RATELIMIT_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


class Demo(Config):
    DEMO = True


class Production(Config):
    pass


config = dict(
    default=Config,
    development=Config,
    testing=Testing,
    demo=Demo,
    production=Production,
)
