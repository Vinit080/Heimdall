import pytest
from app import create_app, db


@pytest.fixture
def app():
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def provision(client, json):
    from app.models.user import User
    from app import bcrypt

    data = dict(json)
    db.session.add(
        User(
            **dict(
                username=data["username"],
                email=data["email"],
                password_hash=bcrypt.generate_password_hash(data["password"]).decode(),
            ),
            role="Admin" if not User.query.count() else "User",
        )
    )
    db.session.commit()
