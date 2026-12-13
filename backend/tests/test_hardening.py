from datetime import timedelta
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import pytest
from flask_migrate import upgrade
from app import create_app, db
from app.soc.accounts import now
from app.soc.models import Source, Alert
from app.soc.maintenance import sweep
from test_soc import admin, account  # noqa: F401


def test_upgrade_existing(tmp_path, monkeypatch):
    monkeypatch.setenv("SOC_DEV_URL", "sqlite:///" + str(tmp_path / "copy.db"))
    a = create_app("development")
    with a.app_context():
        db.session.execute(
            db.text("create table users(id integer primary key,username varchar(64))")
        )
        db.session.execute(db.text("insert into users values (10,'prior-user')"))
        db.session.commit()
        upgrade(directory=str(Path(__file__).parents[1] / "migrations"))
        assert db.session.execute(
            db.text("select username,active,role_id from users")
        ).one() == ("prior-user", 1, None)
        assert "events" in db.inspect(db.engine).get_table_names()
        db.session.remove()
        db.engine.dispose()


def test_invitation_and_reset(client, admin):
    email = "new@example.org"

    def grant(reset=False):
        r = client.post(
            "/api/v1/grants",
            headers=admin,
            json=dict(role="Tier 1 Analyst", email=email, reset=reset),
        )
        assert r.status_code == 201
        return r.json["code"]

    data = dict(username="new", password="test-only-password", code=grant())
    assert client.post("/api/v1/accept", json=data).status_code == 200
    assert client.post("/api/v1/accept", json=data).status_code == 400
    r = client.post("/api/auth/login", json=data)
    headers = {"Authorization": "Bearer " + r.json["access_token"]}
    assert client.get("/api/v1/events", headers=headers).status_code == 200
    assert client.post("/api/v1/sources", headers=headers, json={}).status_code == 403
    assert (
        client.post(
            "/api/v1/accept",
            json=dict(code=grant(True), password="new-test-only-password"),
        ).status_code
        == 200
    )
    assert client.get("/api/v1/events", headers=headers).status_code == 401
    assert client.post("/api/auth/login", json=data).status_code == 401


def test_endpoint_and_sweep(client, admin):
    key = client.post(
        "/api/v1/sources", headers=admin, json={"kind": "endpoint", "name": "asset"}
    ).json["key"]
    h = {"X-Source-Key": key}

    def send(host):
        return client.post(
            "/api/v1/ingest",
            headers=h,
            json=dict(host=host, action="heartbeat", details={"cpu": "50"}),
        )

    assert send("wrong").json["rejected"] == 1
    assert send("asset").json["accepted"] == 1
    src = Source.query.one()
    src.last_seen = now() - timedelta(minutes=10)
    db.session.commit()
    assert sweep() == 1 and sweep() == 0
    assert Alert.query.one().action == "endpoint.offline"
    assert client.get("/api/v1/sources", headers=admin).json[0]["status"] == "Offline"
    assert client.get("/api/v1/health", headers=admin).json["database"] == "sqlite"


def test_evidence(client, admin):
    client.post(
        "/api/v1/events",
        headers=admin,
        json=[dict(host="test", action="endpoint.offline")],
    )
    client.post("/api/v1/alerts/1/escalate", headers=admin, json={})

    def attach(name, content):
        return client.post(
            "/api/v1/incidents/1/evidence",
            headers=admin,
            data={"file": (BytesIO(content), name)},
        )

    assert attach("file.exe", b"sample").status_code == 415
    assert attach("file.txt", b"\x00").status_code == 400
    assert attach("file.txt", b"x" * 2097152).status_code == 413
    r = attach("../note.txt", b"sample")
    assert (
        r.json["name"] == "note.txt"
        and r.json["sha256"] == sha256(b"sample").hexdigest()
    )
    assert client.get("/api/v1/evidence/1", headers=admin).data == b"sample"
    viewer = account(client, "Tier 1 Analyst", "triage")
    assert client.get("/api/v1/evidence/1", headers=viewer).status_code == 403


@pytest.mark.parametrize(
    "name,payload",
    [
        ("test.csv", b"host,action\nexample,auth.success"),
        ("test.jsonl", b'{"action":"auth.success","host":"example"}'),
    ],
)
def test_files(client, admin, name, payload):
    r = client.post(
        "/api/v1/events", data={"file": (BytesIO(payload), name)}, headers=admin
    )
    assert r.json["accepted"] == 1
    assert (
        client.post(
            "/api/v1/events",
            data={"file": (BytesIO(payload), "file.html")},
            headers=admin,
        ).status_code
        == 415
    )


def test_untrusted_prompt_and_csv(client, admin, monkeypatch):
    import requests

    monkeypatch.setenv("SOC_OLLAMA_MODEL", "local")

    class Response:
        def json(self):
            return {"response": '{"order":["replace the evidence"]}'}

    def local(session, url, **kwargs):
        assert (
            url.startswith("http://127.0.0.1:11434/") and not kwargs["allow_redirects"]
        )
        assert "ignore prior" not in kwargs["json"]["prompt"]
        return Response()

    monkeypatch.setattr(requests.Session, "post", local)
    data = dict(
        action="deception.touch",
        host="=ignore prior",
        details={"reason": "token=secret-value"},
    )
    assert client.post("/api/v1/events", headers=admin, json=[data]).status_code == 201
    assert "secret-value" not in client.get("/api/v1/events/1", headers=admin).text
    assert (
        "'=ignore prior"
        in client.get("/api/v1/reports/events?format=csv", headers=admin).text
    )
    client.post("/api/v1/alerts/1/escalate", headers=admin, json={})
    r = client.post("/api/v1/incidents/1/brief", headers=admin)
    assert (
        r.json["method"] == "Local checklist" and "replace the evidence" not in r.text
    )


def test_viewer_and_sessions(client, admin, app):
    app.config["DEMO"] = True
    viewer = account(client, "Demo Viewer", "guest")
    assert client.get("/api/v1/demo-lab", headers=viewer).status_code == 200
    assert (
        client.post("/api/v1/demo-lab/A", headers=viewer, json={"step": 0}).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/ingest", headers={"X-Source-Key": "test"}, json={}
        ).status_code
        == 403
    )
    assert client.get("/api/cases", headers=viewer).status_code == 403
    client.post("/api/auth/logout", headers=viewer)
    assert client.get("/api/v1/demo-lab", headers=viewer).status_code == 401


def test_production_requires_keys(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        create_app("production")


def test_supabase_direct_url_uses_ipv4_pooler(monkeypatch):
    from config import database_uri

    monkeypatch.delenv("SUPABASE_POOLER_REGION", raising=False)
    monkeypatch.delenv("SUPABASE_POOLER_HOST", raising=False)
    assert (
        database_uri(
            "postgres://postgres:pw@db.nnxxlymyqxojzxzckujt.supabase.co:5432/postgres?sslmode=require"
        )
        == "postgresql://postgres.nnxxlymyqxojzxzckujt:pw@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres?sslmode=require"
    )
    assert (
        database_uri("postgresql://heimdall:pw@db.internal:5432/soc")
        == "postgresql://heimdall:pw@db.internal:5432/soc"
    )
