"""Test-only installation with disposable SQLite storage. Run via Playwright."""

import os
from tempfile import TemporaryDirectory
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import create_app, db, bcrypt
from app.models.user import User
from flask_migrate import upgrade

with TemporaryDirectory() as directory:
    os.environ["SOC_DEV_URL"] = "sqlite:///" + str(Path(directory) / "browser.db")
    app = create_app("development")
    app.config["DEMO"] = os.getenv("TEST_DEMO") == "1"
    app.config["TESTING"] = True
    with app.app_context():
        upgrade()
        db.session.add(
            User(
                username="examiner",
                role="Admin",
                email="test@example.org",
                password_hash=bcrypt.generate_password_hash(
                    os.environ["TEST_PASSWORD"]
                ).decode(),
            )
        )
        db.session.commit()
    app.run(host="127.0.0.1", port=18081, threaded=True)
