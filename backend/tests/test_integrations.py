from conftest import provision
from app.models.integration import MailIntegration, get_fernet
from app import db


def test_mail_integration_encryption(app):
    with app.app_context():
        integration = MailIntegration(
            user_id=1,
            imap_server="imap.example.com",
            imap_user="analyst@example.com",
            imap_password="SuperSecretPassword123!",
        )
        db.session.add(integration)
        db.session.commit()

        # Password in database should not be plaintext
        assert integration.imap_password != "SuperSecretPassword123!"
        # Fernet decrypt verification
        decrypted = get_fernet().decrypt(integration.imap_password.encode()).decode()
        assert decrypted == "SuperSecretPassword123!"
        # Model decrypted_password property verification
        assert integration.decrypted_password == "SuperSecretPassword123!"


def test_mail_integration_rejects_plaintext(app):
    with app.app_context():
        integration = MailIntegration(
            user_id=1,
            imap_server="imap.legacy.com",
            imap_user="legacy@example.com",
            imap_password="PlainPassword",
        )
        # Overwrite with legacy unencrypted password
        integration.imap_password = "PlainPassword"
        db.session.add(integration)
        db.session.commit()

        assert integration.decrypted_password is None


def test_security_config_encryption(app):
    from app.models.integration import SecurityConfig

    with app.app_context():
        sec = SecurityConfig(user_id=1, provider="intel")
        sec.set_config({"engine_key": "example-engine-value", "mesh_token": "example-token-value"})
        db.session.add(sec)
        db.session.commit()

        assert "example-engine-value" not in sec.config_data
        loaded = sec.get_config()
        assert loaded["engine_key"] == "example-engine-value"
        assert loaded["mesh_token"] == "example-token-value"


def test_ai_phishing_analysis_heuristics(client):
    # Register & login
    provision(
        client,
        json={
            "username": "aiuser",
            "email": "ai@heimdall.local",
            "password": "Password123!",
        },
    )
    login_res = client.post(
        "/api/auth/login", json={"username": "aiuser", "password": "Password123!"}
    )
    token = login_res.get_json()["access_token"]

    res = client.post(
        "/api/ai/analyze-phishing",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "email_text": "URGENT: Your account has been suspended! Click http://evil-login.com/reset to enter your password and avoid wire transfer freeze."
        },
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["threat_level"] in ("Suspicious", "Malicious")
    assert data["heuristic_points"] >= 50
    assert len(data["extracted_iocs"]) > 0
