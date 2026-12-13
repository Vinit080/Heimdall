from datetime import timedelta
import importlib.util
from pathlib import Path
import secrets
import sys

from flask_migrate import upgrade
from app import db, bcrypt
from app.models.user import User
from app.soc.accounts import now
from app.soc.models import Event
from test_soc import admin  # noqa: F401


def test_restart_token(client):
    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": "Bearer invalid"}
    )
    assert (
        response.status_code == 401
        and response.json["request_id"] == response.headers["X-Request-ID"]
    )


def test_stream_and_findings(client, admin):
    c = client
    r = c.post(
        "/api/v1/events",
        json=[dict(action="network.observed", src="192.0.2.20")],
        headers=admin,
    )
    assert r.status_code == 201 and not r.json["alerts"]
    stream = c.get("/api/v1/updates", headers=admin, buffered=False)
    assert next(stream.response).startswith(b"data: ")
    stream.close()
    data = {"reason": "Escalate for validation"}
    for expected in (201, 200):
        assert (
            c.post("/api/v1/events/1/finding", json=data, headers=admin).status_code
            == expected
        )
    assert c.get("/api/v1/alerts/1", headers=admin).json["events"][0]["id"] == 1


def test_retention_excludes_evidence(app, client, admin, monkeypatch):
    monkeypatch.setenv("SOC_RETENTION_DAYS", "30")
    client.post(
        "/api/v1/events",
        headers=admin,
        json=[dict(host="pc", action=a) for a in ["heartbeat", "process.flagged"]],
    )
    Event.query.update({"ingested": now() - timedelta(days=90)})
    db.session.commit()
    runner = app.test_cli_runner()
    assert runner.invoke(args=["retention"]).exit_code == 0
    assert Event.query.count() == 2
    assert runner.invoke(args=["retention", "--apply"]).exit_code == 0
    assert Event.query.one().action == "process.flagged"


def test_sensor_once(monkeypatch, client, admin):
    path = Path(__file__).resolve().parents[2] / "agent" / "heimdall_agent.py"
    spec = importlib.util.spec_from_file_location("sensor", path)
    sensor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sensor)
    key = client.post(
        "/api/v1/sources", headers=admin, json={"name": "lab-host", "kind": "endpoint"}
    ).json["key"]
    monkeypatch.setenv("HEIMDALL_SOURCE_KEY", key)
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "sensor",
            "--api",
            "http://127.0.0.1:8080",
            "--once",
            "--hostname",
            "lab-host",
        ],
    )

    def local(url, headers, json, **kw):
        assert (
            kw["allow_redirects"] is False
            and url == "http://127.0.0.1:8080/api/v1/ingest"
        )
        result = client.post("/api/v1/ingest", json=json, headers=headers)

        class Reply:
            status_code = result.status_code

            def json(self):
                return result.json

        return Reply()

    monkeypatch.setattr(sensor.requests, "post", local)
    sensor.main()
    assert Event.query.one().action == "heartbeat"


def test_demo_storage(monkeypatch, tmp_path):
    from flask import Flask
    import app as package
    import demo

    monkeypatch.setattr(
        package, "Flask", lambda name: Flask(name, instance_path=str(tmp_path))
    )
    flask_app = demo.demo_app()
    with flask_app.app_context():
        upgrade(directory=str(Path(__file__).parents[1] / "migrations"))
        assert Path(db.engine.url.database) == tmp_path / "demo.db"
        password = secrets.token_urlsafe(24)
        db.session.add(
            User(
                username="facilitator",
                role="Admin",
                email="lab@example.org",
                password_hash=bcrypt.generate_password_hash(password).decode(),
            )
        )
        db.session.commit()
    c = flask_app.test_client()
    if (demo.DIST / "index.html").exists():
        for path in ("/", "/demo-lab", "/theme.js", "/favicon.svg"):
            response = c.get(path)
            assert response.status_code == 200
            response.close()
    r = c.post(
        "/api/v1/auth/login", json=dict(username="facilitator", password=password)
    )
    auth = {"Authorization": "Bearer " + r.json["access_token"]}
    assert (
        c.post("/api/v1/demo-lab/A", headers=auth, json={"step": 0}).status_code == 200
    )
    assert (
        c.delete(
            "/api/v1/demo-lab", headers=auth, json={"confirm": "RESET DEMO"}
        ).status_code
        == 200
    )
    with flask_app.app_context():
        db.engine.dispose()
