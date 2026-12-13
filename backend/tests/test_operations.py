from test_soc import account, admin  # noqa: F401


def test_approval_and_reports(client, admin):
    c = client
    manager = account(c, "SOC Manager", "manager")
    c.post(
        "/api/v1/events",
        headers=admin,
        json=[dict(action="deception.touch", src="192.0.2.10")],
    )
    c.post("/api/v1/alerts/1/escalate", headers=admin, json={})
    data = dict(incident_id=1, target="192.0.2.10", confirm=True, approve=True)
    assert c.post("/api/v1/playbooks", headers=admin, json=data).status_code == 201
    assert c.patch("/api/v1/playbooks/1", headers=admin, json=data).status_code == 403
    for _ in range(2):
        assert (
            c.patch("/api/v1/playbooks/1", headers=manager, json=data).json["state"]
            == "Simulated"
        )
    assert c.get(
        "/api/v1/reports/incidents/1?format=pdf", headers=admin
    ).data.startswith(b"%PDF")
    assert (
        c.get("/api/v1/reports/incidents/1", headers=admin).text.count(
            "Response simulated"
        )
        == 1
    )
    assert c.get("/api/v1/reports/events?format=csv", headers=admin).status_code == 200
    assert c.get("/api/v1/notifications", headers=admin).json["unread"] >= 2


def test_ticket(client, admin):
    r = client.post(
        "/api/v1/support/tickets",
        json=dict(
            subject="Support",
            email="test@example.org",
            category="Email",
            description="Confidential",
        ),
    )
    assert r.status_code == 201
    assert (
        client.post(
            "/api/v1/support/track", json={**r.json, "code": "incorrect"}
        ).status_code
        == 404
    )
    assert client.patch("/api/v1/tickets/1", headers=admin).status_code == 200
    assert client.post("/api/v1/support/track", json=r.json).json == {
        "status": "Escalated"
    }
    assert client.get("/api/v1/updates").status_code == 401
