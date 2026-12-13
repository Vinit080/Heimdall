"""Local only. Run after installing requirements and building frontend/dist."""

from pathlib import Path
import os
from getpass import getpass
from flask_migrate import upgrade

from app import create_app, db, bcrypt, mount_frontend
from app.models.user import User

ROOT = Path(__file__).resolve().parent
DIST = ROOT.parent / "frontend" / "dist"


def demo_app():
    app = create_app("demo")
    mount_frontend(app, DIST)
    return app


if __name__ == "__main__":
    os.chdir(ROOT)
    if not (DIST / "index.html").is_file():
        raise SystemExit("Build the UI first with pnpm --dir frontend build")
    app = demo_app()
    with app.app_context():
        upgrade()
        if not User.query.count():
            print(
                "Create a local demonstration administrator. Do not use production credentials."
            )
            name = input("Username: ").strip()
            password = getpass("New password (12-72 bytes): ")
            if (
                not 1 <= len(name) <= 64
                or not 12 <= len(password.encode()) <= 72
                or password != password.strip()
                or password != getpass("Confirm password: ")
            ):
                raise SystemExit("Invalid name or password, or passwords differed.")
            db.session.add(
                User(
                    username=name,
                    email="examiner@example.invalid",
                    role="Admin",
                    password_hash=bcrypt.generate_password_hash(password).decode(),
                )
            )
            db.session.commit()
    print("Demo only · http://127.0.0.1:8080/demo-lab")
    app.run(host="127.0.0.1", port=8080, threaded=True)
