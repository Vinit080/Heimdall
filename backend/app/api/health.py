from app.api import bp
from app import db


@bp.get("/health")
def health_check():
    return {"status": "ok", "message": "Heimdall API is running"}


@bp.get("/health/db")
def health_db():
    db.session.execute(db.text("SELECT active FROM users LIMIT 1"))
    db.session.execute(db.text("SELECT id FROM executions LIMIT 1"))
    return {"status": "connected"}
