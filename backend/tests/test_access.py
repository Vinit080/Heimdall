from app.models.user import User
from app.soc.accounts import Grant
from test_soc import account

REQUESTS = "/api/v1/access-requests"
EMAIL = "visitor@example.org"


def test_request_is_not_a_session_or_an_invitation(client):
    admin = account(client)
    manager = account(client, "SOC Manager", "manager")
    for data in ({"email": "invalid"}, {"email": EMAIL, "role": "Admin"}):
        assert client.post(REQUESTS, json=data).status_code == 400

    result = client.post(REQUESTS, json={"email": EMAIL.upper()})
    assert result.status_code == 202 and set(result.json) == {"message"}
    for email in (EMAIL, "manager@example.org"):
        assert client.post(REQUESTS, json={"email": email}).json == result.json
    assert not User.query.filter_by(email=EMAIL).first()
    assert not Grant.query.count()
    assert client.post("/api/v1/auth/register", json={}).status_code == 403
    assert client.get("/api/v1/overview").status_code == 401
    assert client.get("/api/v1/demo-lab").status_code == 401

    (pending,) = client.get(REQUESTS, headers=admin).json
    assert pending["email"] == EMAIL
    path = REQUESTS + "/" + pending["id"]
    for headers, status in (({}, 401), (manager, 403)):
        assert client.get(REQUESTS, headers=headers).status_code == status
        assert client.delete(path, headers=headers).status_code == status
        assert (
            client.post(
                path + "/approve", headers=headers, json={"role": "Admin"}
            ).status_code
            == status
        )
    assert (
        client.post(
            path + "/approve", headers=admin, json={"role": "Demo Viewer"}
        ).status_code
        == 400
    )
    assert client.delete(path, headers=admin).status_code == 200
    assert (
        client.post(
            path + "/approve", headers=admin, json={"role": "Admin"}
        ).status_code
        == 404
    )
    assert not Grant.query.count()


def test_approval_issues_single_use_invitation(client):
    admin = account(client)
    client.post(REQUESTS, json={"email": EMAIL})
    (pending,) = client.get(REQUESTS, headers=admin).json
    path = REQUESTS + "/" + pending["id"] + "/approve"
    data = {"role": "Tier 1 Analyst", "email": "other@example.org", "reset": True}
    approved = client.post(path, headers=admin, json=data)
    assert approved.status_code == 201
    assert client.post(path, headers=admin, json=data).status_code == 404
    client.post(REQUESTS, json={"email": EMAIL})
    assert client.get(REQUESTS, headers=admin).json == []
    assert Grant.query.one().email == EMAIL
    login = {"username": "visitor", "password": "testing-password"}
    assert client.post("/api/v1/auth/login", json=login).status_code == 401
    activate = dict(login, code=approved.json["code"], role="Admin")
    assert client.post("/api/v1/accept", json=activate).status_code == 200
    assert client.post("/api/v1/accept", json=activate).status_code == 400
    user = client.post("/api/v1/auth/login", json=login).json
    assert user["user"]["role"] == "Tier 1 Analyst"
    auth = {"Authorization": "Bearer " + user["access_token"]}
    assert client.get("/api/v1/overview", headers=auth).status_code == 200
    assert client.get(REQUESTS, headers=auth).status_code == 403


def test_training_lab_does_not_collect_requests(client, app):
    app.config["DEMO"] = True
    assert client.post(REQUESTS, json={"email": EMAIL}).status_code == 403
