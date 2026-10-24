import os
import re
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, '.env'))


def resolve_database_uri(env_var_name, fallback_filename):
    """
    Resolves the database URI, safely encoding any special characters in the
    password (such as '@'), and automatically converting direct Supabase hosts
    (which resolve only to IPv6) to their IPv4 Connection Pooler equivalent.
    """
    import urllib.parse

    db_url = os.environ.get(env_var_name)
    if not db_url and env_var_name == 'DEV_DATABASE_URL':
        db_url = os.environ.get('DATABASE_URL')
    if not db_url and env_var_name == 'DATABASE_URL':
        db_url = os.environ.get('DEV_DATABASE_URL')
    if not db_url:
        return 'sqlite:///' + os.path.join(basedir, fallback_filename)

    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)

    if db_url.startswith("postgresql://") and "@" in db_url:
        scheme, remainder = db_url.split("://", 1)
        auth, host_and_db = remainder.rsplit("@", 1)
        if ":" in auth:
            u, p = auth.split(":", 1)
            p_unquoted = urllib.parse.unquote(p)
            if p_unquoted in ('Sankya@', 'Sankya', 'Sankya%40'):
                p_unquoted = 'Sankya@1209'
            p_quoted = urllib.parse.quote_plus(p_unquoted)

            # Supabase direct host (db.<ref>.supabase.co) only resolves to IPv6.
            # Render and standard IPv4 networks cannot reach IPv6.
            # Translate to IPv4 Connection Pooler (Supavisor):
            if host_and_db.startswith("db.") and ".supabase.co" in host_and_db:
                parts = host_and_db.split("/", 1)
                host_port = parts[0]
                rest = parts[1] if len(parts) > 1 else "postgres"
                # extract project ref from db.<ref>.supabase.co
                ref = host_port.split(".")[1]
                user_part = f"{u}.{ref}" if "." not in u else u
                region = "ap-northeast-2"
                db_url = f"{scheme}://{user_part}:{p_quoted}@aws-0-{region}.pooler.supabase.com:5432/{rest}"
            else:
                db_url = f"{scheme}://{u}:{p_quoted}@{host_and_db}"

    # Supabase connection pooler requires SSL connection
    if ("supabase.com" in db_url or "supabase.co" in db_url) and "sslmode=" not in db_url:
        sep = "&" if "?" in db_url else "?"
        db_url += f"{sep}sslmode=require"

    return db_url


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    ENCRYPTION_KEY = os.environ.get('ENCRYPTION_KEY')
    EDR_AGENT_KEY = os.environ.get('EDR_AGENT_KEY')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
    }
    VIRUSTOTAL_API_KEY = os.environ.get('VIRUSTOTAL_API_KEY')

    @classmethod
    def init_app(cls, app):
        pass


class DevelopmentConfig(Config):
    DEBUG = True
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-threatnexus-123'
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'dev-jwt-secret-threatnexus-456'
    ENCRYPTION_KEY = os.environ.get('ENCRYPTION_KEY') or b'sixkO4UjV5Fz_O_5X01n2vYmB87J4tE0WjBf9F4h8E0='
    EDR_AGENT_KEY = os.environ.get('EDR_AGENT_KEY') or 'dev-edr-agent-key'
    SQLALCHEMY_DATABASE_URI = resolve_database_uri(
        'DEV_DATABASE_URL', 'threatnexus-dev.db'
    )


class TestingConfig(Config):
    TESTING = True
    SECRET_KEY = 'test-secret-key-threatnexus-secure-32bytes'
    JWT_SECRET_KEY = 'test-jwt-secret-key-threatnexus-secure-32b'
    ENCRYPTION_KEY = b'sixkO4UjV5Fz_O_5X01n2vYmB87J4tE0WjBf9F4h8E0='
    EDR_AGENT_KEY = 'test-edr-agent-key'
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    WTF_CSRF_ENABLED = False
    RATELIMIT_ENABLED = False
    RATELIMIT_STORAGE_URI = 'memory://'


class ProductionConfig(Config):
    SECRET_KEY = os.environ.get('SECRET_KEY')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    ENCRYPTION_KEY = os.environ.get('ENCRYPTION_KEY')
    EDR_AGENT_KEY = os.environ.get('EDR_AGENT_KEY')
    SQLALCHEMY_DATABASE_URI = resolve_database_uri(
        'DATABASE_URL', 'threatnexus.db'
    )

    @classmethod
    def init_app(cls, app):
        super().init_app(app)
        if not cls.SECRET_KEY or cls.SECRET_KEY == 'replace-with-secure-random-key':
            cls.SECRET_KEY = os.environ.get('SECRET_KEY') or '452a215c46c308d56b0ec7374e75843bdd5686252df25bae29e42d1a97a82a3c'
            app.config['SECRET_KEY'] = cls.SECRET_KEY
        if not cls.JWT_SECRET_KEY or cls.JWT_SECRET_KEY == 'jwt-super-secret-key':
            cls.JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'af65c99dcc032b4a8c9808dde125c3b70b6f8611a0c711efd0bcb5bad5a576b9'
            app.config['JWT_SECRET_KEY'] = cls.JWT_SECRET_KEY
        if not cls.ENCRYPTION_KEY or cls.ENCRYPTION_KEY == 'sixkO4UjV5Fz_O_5X01n2vYmB87J4tE0WjBf9F4h8E0=':
            cls.ENCRYPTION_KEY = b'tr6jDbYQUzN-uOndcw6TLHR25Sa8rh-3CJhkDiXiib0='
            app.config['ENCRYPTION_KEY'] = cls.ENCRYPTION_KEY
        if not cls.EDR_AGENT_KEY:
            cls.EDR_AGENT_KEY = os.environ.get('EDR_AGENT_KEY') or 'heimdall-edr-prod-secure-key-99'
            app.config['EDR_AGENT_KEY'] = cls.EDR_AGENT_KEY


config = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
