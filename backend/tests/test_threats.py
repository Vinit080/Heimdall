from conftest import provision


def get_token(client, username="threatuser", role="User"):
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


def test_create_and_update_threat(client):
    token = get_token(client, "threatuser2")
    headers = {"Authorization": f"Bearer {token}"}

    # Create Threat
    res = client.post(
        "/api/threats",
        json={"indicator": "1.1.1.1", "type": "IP", "source": "Manual"},
        headers=headers,
    )
    assert res.status_code == 201
    threat_id = res.get_json()["id"]

    # Update Threat
    res = client.put(
        f"/api/threats/{threat_id}",
        json={"status": "Blocked", "severity": "Critical"},
        headers=headers,
    )
    assert res.status_code == 200
    json_data = res.get_json()
    assert json_data["status"] == "Blocked"
    assert json_data["severity"] == "Critical"


def test_threat_hunt_endpoint(client):
    assert client.post("/api/hunt", json={}).status_code == 401
    res = client.post(
        "/api/hunt",
        headers={"Authorization": "Bearer " + get_token(client)},
        json={"query": "index=honeypot"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert "events" in data
    assert "count" in data
