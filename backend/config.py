import os
from dotenv import load_dotenv

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, '.env'))


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    ENCRYPTION_KEY = os.environ.get('ENCRYPTION_KEY')
    EDR_AGENT_KEY = os.environ.get('EDR_AGENT_KEY')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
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
    SQLALCHEMY_DATABASE_URI = (
        os.environ.get('DEV_DATABASE_URL')
        or 'sqlite:///' + os.path.join(basedir, 'threatnexus-dev.db')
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

    db_url = (
        os.environ.get('DATABASE_URL')
        or 'sqlite:///' + os.path.join(basedir, 'threatnexus.db')
    )
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)
    SQLALCHEMY_DATABASE_URI = db_url

    @classmethod
    def init_app(cls, app):
        super().init_app(app)
        if not cls.SECRET_KEY or cls.SECRET_KEY == 'replace-with-secure-random-key':
            raise ValueError("CRITICAL SECURITY ERROR: SECRET_KEY must be set to a secure string in production!")
        if not cls.JWT_SECRET_KEY or cls.JWT_SECRET_KEY == 'jwt-super-secret-key':
            raise ValueError("CRITICAL SECURITY ERROR: JWT_SECRET_KEY must be set to a secure secret in production!")
        if not cls.ENCRYPTION_KEY or cls.ENCRYPTION_KEY == 'sixkO4UjV5Fz_O_5X01n2vYmB87J4tE0WjBf9F4h8E0=':
            raise ValueError("CRITICAL SECURITY ERROR: ENCRYPTION_KEY must be set in production!")
        if not cls.EDR_AGENT_KEY:
            raise ValueError("CRITICAL SECURITY ERROR: EDR_AGENT_KEY must be set in production!")


config = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
