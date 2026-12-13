from conftest import provision


def get_token(client, username="caseuser", role="User"):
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


def test_create_and_get_case(client):
    token = get_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    # Create Case
    res = client.post(
        "/api/cases",
        json={
            "title": "Suspicious Login",
            "description": "Multiple failed logins from 10.0.0.1",
            "severity": "High",
        },
        headers=headers,
    )
    assert res.status_code == 201
    case_id = res.get_json()["id"]

    # Get Cases
    res = client.get("/api/cases", headers=headers)
    assert res.status_code == 200
    assert len(res.get_json()) > 0

    # Get Single Case
    res = client.get(f"/api/cases/{case_id}", headers=headers)
    assert res.status_code == 200
    assert res.get_json()["title"] == "Suspicious Login"


def test_update_case(client):
    token = get_token(client, "caseuser2")
    headers = {"Authorization": f"Bearer {token}"}

    # Create Case
    res = client.post(
        "/api/cases", json={"title": "Test Case", "severity": "Low"}, headers=headers
    )
    case_id = res.get_json()["id"]

    # Update Case
    res = client.put(
        f"/api/cases/{case_id}",
        json={"status": "In Progress", "severity": "Medium"},
        headers=headers,
    )
    assert res.status_code == 200
    json_data = res.get_json()
    assert json_data["status"] == "In Progress"
    assert json_data["severity"] == "Medium"


def test_delete_case(client):
    # First user is Admin
    admin_token = get_token(client, "adminuser", "Admin")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Second user is User
    user_token = get_token(client, "normaluser", "User")
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # Create Case
    res = client.post("/api/cases", json={"title": "To Delete"}, headers=admin_headers)
    case_id = res.get_json()["id"]

    # Normal user cannot delete
    res = client.delete(f"/api/cases/{case_id}", headers=user_headers)
    assert res.status_code == 403

    # Admin can delete
    res = client.delete(f"/api/cases/{case_id}", headers=admin_headers)
    assert res.status_code == 200
