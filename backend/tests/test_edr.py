from app.models.agent import Agent
from app.models.case import Case
from app import db


def get_token(client, username='edr_admin'):
    client.post('/api/auth/register', json={
        'username': username,
        'email': f'{username}@threatnexus.io',
        'password': 'Password123!'
    })
    res = client.post('/api/auth/login', json={
        'username': username,
        'password': 'Password123!'
    })
    return res.get_json()['access_token']


def test_edr_telemetry_unauthorized(client):
    res = client.post('/api/edr/telemetry', json={
        "hostname": "WORKSTATION-01",
        "event_type": "Process Creation",
        "severity": "Low"
    })
    assert res.status_code == 401
    assert "Unauthorized" in res.get_json()["error"]


def test_edr_telemetry_authorized_agent_key(client):
    headers = {"X-Agent-Key": "test-edr-agent-key"}
    payload = {
        "hostname": "WORKSTATION-01",
        "event_type": "Heartbeat",
        "severity": "Low",
        "telemetry": {
            "cpu": 15.5,
            "ram": 42.0,
            "disk": 50.0
        }
    }
    res = client.post('/api/edr/telemetry', json=payload, headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "received"
    assert data["command"] == "Online"

    agent = Agent.query.filter_by(hostname="WORKSTATION-01").first()
    assert agent is not None
    assert agent.cpu == 15.5
    assert agent.status == "Online"


def test_edr_telemetry_critical_escalates_to_case(client):
    headers = {"X-Agent-Key": "test-edr-agent-key"}
    payload = {
        "hostname": "FINANCE-PC",
        "event_type": "Ransomware Behavior",
        "severity": "Critical",
        "details": {
            "process": "crypt.exe",
            "modified_files": 120
        }
    }
    res = client.post('/api/edr/telemetry', json=payload, headers=headers)
    assert res.status_code == 200

    case = Case.query.filter(Case.title.like("%Ransomware Behavior%")).first()
    assert case is not None
    assert case.severity == "Critical"
    assert "FINANCE-PC" in case.description


def test_edr_agents_unauthorized(client):
    res = client.get('/api/edr/agents')
    assert res.status_code == 401


def test_edr_agents_authorized(client, app):
    admin_token = get_token(client, username='admin_first')
    with app.app_context():
        agent = Agent(id="agt-100", hostname="SRV-DC01", ip="10.0.0.5", os="Windows Server", status="Online")
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.get('/api/edr/agents', headers=headers)
    assert res.status_code == 200
    agents = res.get_json()
    assert any(a["hostname"] == "SRV-DC01" for a in agents)


def test_edr_isolate_permission_denied_for_regular_user(client, app):
    # First user is Admin, second user is User
    get_token(client, username='first_admin_user')
    user_token = get_token(client, username='second_regular_user')

    with app.app_context():
        agent = Agent(id="agt-200", hostname="WORKSTATION-99", ip="10.0.0.99", status="Online")
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {user_token}"}
    res = client.post('/api/edr/agents/agt-200/isolate', headers=headers)
    assert res.status_code == 403


def test_edr_isolate_and_unisolate_authorized(client, app):
    admin_token = get_token(client, username='admin_isolate_user')
    with app.app_context():
        agent = Agent(id="agt-300", hostname="TARGET-PC", ip="10.0.0.88", status="Online")
        db.session.add(agent)
        db.session.commit()

    headers = {"Authorization": f"Bearer {admin_token}"}

    # Isolate
    res = client.post('/api/edr/agents/agt-300/isolate', headers=headers)
    assert res.status_code == 200
    assert res.get_json()["status"] == "Isolated"

    # Unisolate (toggle)
    res2 = client.post('/api/edr/agents/agt-300/isolate', headers=headers)
    assert res2.status_code == 200
    assert res2.get_json()["status"] == "Online"
