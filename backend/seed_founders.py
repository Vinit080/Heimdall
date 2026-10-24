import os
from app import create_app, db, bcrypt
from app.models.user import User

FOUNDERS = [
    {
        "username": "vinitchakane",
        "email": "vinitchakane@gmail.com",
        "role": "Admin",
        "name": "Vinit Chakane"
    },
    {
        "username": "vaishnavipunyarthi",
        "email": "vaishnavipunyarthi.sit.it@gmail.com",
        "role": "Support",
        "name": "Vaishnavi Punyarthi"
    },
    {
        "username": "sanviraina",
        "email": "sanviraina.it.sit@gmail.com",
        "role": "Support",
        "name": "Sanvi Raina"
    },
    {
        "username": "sanketnagade",
        "email": "sanketnagade.it.sit@gmail.com",
        "role": "Support",
        "name": "Sanket Nagade"
    }
]


def seed():
    app = create_app()
    with app.app_context():
        default_pwd = os.getenv(
            "DEFAULT_FOUNDER_PASSWORD", "Heimdall@Defense2026!"
        )
        pw_hash = bcrypt.generate_password_hash(default_pwd).decode('utf-8')

        for f in FOUNDERS:
            user = User.query.filter(
                (User.email == f["email"]) | (User.username == f["username"])
            ).first()
            if not user:
                user = User(
                    username=f["username"],
                    email=f["email"],
                    password_hash=pw_hash,
                    role=f["role"]
                )
                db.session.add(user)
                print(f"Created {f['name']} ({f['email']}) as '{f['role']}'")
            else:
                user.role = f["role"]
                print(f"Updated {f['name']} ({f['email']}) to '{f['role']}'")

        db.session.commit()
        print("All founders and support users successfully synced to DB.")


if __name__ == "__main__":
    seed()
