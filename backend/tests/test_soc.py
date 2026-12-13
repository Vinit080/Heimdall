import pytest
from app import db, bcrypt
from app.models.user import User


def account(client, role="Admin", name="alex"):
    db.session.add(
        User(
            username=name,
            email=name + "@example.org",
            role=role,
            password_hash=bcrypt.generate_password_hash("only-for-testing").decode(),
        )
    )
    db.session.commit()
    result = client.post(
        "/api/auth/login", json=dict(username=name, password="only-for-testing")
    )
    return {"Authorization": "Bearer " + result.json["access_token"]}


@pytest.fixture
def admin(client):
    return account(client)


def test_batch(client, admin):
    c = client
    key = c.post(
        "/api/v1/sources", headers=admin, json=dict(kind="webhook", name="Gateway")
    ).json["key"]
    headers = {"X-Source-Key": key}
    batch = [
        dict(
            event_id=str(i),
            timestamp=f"2026-10-01T04:00:0{i}+04:00",
            action="auth.failure",
            host="node",
            src="192.0.2.5",
            password="secret",
        )
        for i in range(6)
    ]

    def send():
        return c.post("/api/v1/ingest", headers=headers, json=batch + [{}])

    assert send().json == dict(accepted=6, duplicates=0, rejected=1, alerts=[1])
    assert send().json["duplicates"] == 6
    event = c.get("/api/v1/events/1", headers=admin).json
    assert "password" not in event["raw"] and event["observed"].endswith("00:00:00Z")
    assert c.get("/api/v1/alerts/1", headers=admin).json["count"] == 6
    assert c.get("/api/v1/overview?hours=87600", headers=admin).json["events"] == 6
    assert (
        c.post("/api/v1/alerts/1/escalate", json={}, headers=admin).status_code == 201
    )

    def stage(**data):
        return c.patch("/api/v1/incidents/1", headers=admin, json=data)

    assert stage(status="Closed").status_code == 409
    for s in ["Triaged", "Investigating", "Containment", "Remediation", "Recovery"]:
        assert stage(status=s).status_code == 200
    assert stage(status="Closed", resolution="Reviewed").status_code == 409
    assert (
        stage(
            status="Closed", checklist=["Evidence reviewed"], resolution="Reviewed"
        ).status_code
        == 200
    )
    assert stage(status="Investigating", reason="New evidence").status_code == 200
    assert len(c.get("/api/v1/incidents/1", headers=admin).json["events"]) == 6
    c.patch("/api/v1/sources/1", json={"revoke": True}, headers=admin)
    assert send().status_code == 401


def test_permissions(client, admin):
    auditor = account(client, "Auditor", "audit")
    assert client.get("/api/v1/events", headers=auditor).status_code == 403
    assert client.get("/api/v1/incidents", headers=auditor).status_code == 200
    assert client.get("/api/v1/events?sort=sql", headers=admin).status_code == 400
    assert client.post("/api/v1/ingest", headers=admin, json=[]).status_code == 403
    assert client.post("/api/v1/events", headers=admin, json=[]).status_code == 400
    assert (
        client.patch(
            "/api/v1/users/2", headers=admin, json=dict(active=False)
        ).status_code
        == 200
    )
    assert client.get("/api/v1/incidents", headers=auditor).status_code == 401
