"""No implicit loading of old developer or remote database configuration."""

import os
import secrets
from pathlib import Path
from cryptography.fernet import Fernet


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
            app.config["SQLALCHEMY_DATABASE_URI"] = os.environ["DATABASE_URL"].replace(
                "postgres://", "postgresql://", 1
            )
            app.config["RATELIMIT_STORAGE_URI"] = os.environ["REDIS_URL"]
            app.config["RATELIMIT_SWALLOW_ERRORS"] = True
            app.config["RATELIMIT_IN_MEMORY_FALLBACK_ENABLED"] = True
        else:
            app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
                "SOC_DEV_URL", "sqlite:///development.db"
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
