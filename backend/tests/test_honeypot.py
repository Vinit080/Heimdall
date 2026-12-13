from conftest import provision
from app import db
from app.models.threat_event import ThreatEvent


def get_token(client, username="honeypotuser"):
    provision(
        client,
        json={
            "username": username,
            "email": f"{username}@heimdall.local",
            "password": "Password123!",
        },
    )
    res = client.post(
        "/api/auth/login", json={"username": username, "password": "Password123!"}
    )
    return res.get_json()["access_token"]


def seed_honeypot_events(app):
    with app.app_context():
        ports = [22, 80, 445, 3389, 23]
        countries = ["US", "CN", "RU", "DE", "NL"]
        for i in range(15):
            evt = ThreatEvent(
                source_ip=f"192.168.1.{i + 1}",
                country_code=countries[i % len(countries)],
                destination_port=ports[i % len(ports)],
                protocol="TCP",
                threat_type="honeypot",
                severity="High",
                source="honeypot",
            )
            db.session.add(evt)
        db.session.commit()


def test_get_honeypot_events(client, app):
    seed_honeypot_events(app)
    token = get_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/honeypot/events", headers=headers)

    assert res.status_code == 200
    data = res.get_json()
    assert len(data) >= 10
    assert "source_ip" in data[0]
    assert "target_port" in data[0]


def test_get_honeypot_stats(client, app):
    seed_honeypot_events(app)
    token = get_token(client, "hpuser2")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/honeypot/stats", headers=headers)

    assert res.status_code == 200
    data = res.get_json()
    assert "top_ports" in data
    assert "top_countries" in data
    assert len(data["top_ports"]) == 5
