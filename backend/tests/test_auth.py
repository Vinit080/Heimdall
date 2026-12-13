from conftest import provision
import pyotp


def test_closed_registration(client):
    assert client.post("/api/auth/register", json={}).status_code == 403
    assert client.get("/api/auth/me").status_code == 401


def test_mfa(client):
    data = dict(
        username="operator", email="op@example.org", password="example-test-only"
    )
    provision(client, json=data)

    def login():
        return client.post("/api/auth/login", json=data).json

    def bearer(token):
        return {"Authorization": "Bearer " + token}

    h = bearer(login()["access_token"])
    secret = client.post("/api/auth/mfa/setup", headers=h).json["secret"]
    code = {"code": pyotp.TOTP(secret).now()}
    assert client.post("/api/auth/mfa/verify", headers=h, json=code).status_code == 200
    challenge = bearer(login()["temp_token"])
    assert client.get("/api/cases", headers=challenge).status_code == 401
    r = client.post("/api/auth/login/mfa", headers=challenge, json=code)
    assert r.status_code == 200
    assert (
        client.post("/api/auth/login/mfa", headers=challenge, json=code).status_code
        == 401
    )
    assert (
        client.get("/api/auth/me", headers=bearer(r.json["access_token"])).status_code
        == 200
    )
