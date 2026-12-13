from conftest import provision
from app.models.agent import Agent
from app import db


def get_token(client, username="edr_admin"):
    provision(
        client,
        json={
            "username": username,
            "email": f"{username}@threatnexus.io",
            "password": "Password123!",
        },
    )
    res = client.post(
        "/api/auth/login", json={"username": username, "password": "Password123!"}
    )
    return res.get_json()["access_token"]


def test_edr_telemetry_retired(client):
    assert client.post("/api/edr/telemetry", json={}).status_code == 410


def test_edr_agents_unauthorized(client):
    res = client.get("/api/edr/agents")
    assert res.status_code == 401


def test_edr_agents_authorized(client, app):
    admin_token = get_token(client, username="admin_first")
    with app.app_context():
        agent = Agent(
            id="agt-100",
            hostname="SRV-DC01",
            ip="10.0.0.5",
            os="Windows Server",
            status="Online",
        )
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.get("/api/edr/agents", headers=headers)
    assert res.status_code == 200
    agents = res.get_json()
    assert any(a["hostname"] == "SRV-DC01" for a in agents)


def test_edr_isolate_permission_denied_for_regular_user(client, app):
    # First user is Admin, second user is User
    get_token(client, username="first_admin_user")
    user_token = get_token(client, username="second_regular_user")

    with app.app_context():
        agent = Agent(
            id="agt-200", hostname="WORKSTATION-99", ip="10.0.0.99", status="Online"
        )
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {user_token}"}
    res = client.post("/api/edr/agents/agt-200/isolate", headers=headers)
    assert res.status_code == 403


def test_edr_isolate_and_unisolate_authorized(client, app):
    admin_token = get_token(client, username="admin_isolate_user")
    with app.app_context():
        agent = Agent(
            id="agt-300", hostname="TARGET-PC", ip="10.0.0.88", status="Online"
        )
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {admin_token}"}

    assert (
        client.post("/api/edr/agents/agt-300/isolate", headers=headers).status_code
        == 410
    )
