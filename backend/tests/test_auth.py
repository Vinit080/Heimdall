from datetime import datetime, timedelta
from types import SimpleNamespace

from conftest import provision
import pyotp


def test_closed_registration(client):
    assert client.post("/api/auth/register", json={}).status_code == 403
    assert client.get("/api/auth/me").status_code == 401


def test_mfa(client, monkeypatch):
    # Only pin the OTP clock. JWT, session expiry and the verifier stay real.
    class Clock(datetime):
        @classmethod
        def now(cls, tz=None):
            return current

    current = Clock(2026, 1, 1, 12, 0, 15)
    monkeypatch.setattr(pyotp.totp, "datetime", SimpleNamespace(datetime=Clock))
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
    current += timedelta(seconds=60)
    fresh = {"code": pyotp.TOTP(secret).now()}
    # Six-digit codes can coincide at different time steps.
    while fresh == code:
        current += timedelta(seconds=30)
        fresh = {"code": pyotp.TOTP(secret).now()}
    assert client.post("/api/auth/login/mfa", headers=challenge, json=code).status_code == 401
    code = fresh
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
