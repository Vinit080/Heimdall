import pytest
from test_soc import admin  # noqa: F401
from app.soc.models import Event


@pytest.mark.parametrize("key", "ABCDEF")
def test_scenario(client, app, admin, key):
    app.config["DEMO"] = True

    def call(url, data=None, method="post"):
        r = getattr(client, method)("/api/v1/" + url, json=data, headers=admin)
        assert r.status_code in (200, 201), r.text[:180]
        return r.json

    def scenario():
        return next(s for s in call("demo-lab", method="get") if s["key"] == key)

    for step in range(scenario()["total"]):
        call("demo-lab/" + key, {"step": step})
    s = scenario()
    assert s["progress"] == s["total"] and len(s["alerts"]) == 1
    aid = s["alerts"][0]
    alert = call(f"alerts/{aid}", method="get")
    assert len(alert["events"]) == s["expected"]["threshold"]
    assert all(e["provenance"] == "demo" for e in alert["events"])
    iid = call(f"alerts/{aid}/escalate", {})["id"]
    path = f"incidents/{iid}"
    call(
        path,
        dict(note="Verified synthetic records", checklist=["Evidence reviewed"]),
        "patch",
    )
    data = dict(target=alert["entity"], confirm=True, incident_id=iid, approve=True)
    pid = call("playbooks", data)["id"]
    assert call(f"playbooks/{pid}", data, "patch")["state"] == "Simulated"
    if key == "F":
        call(
            "vulnerabilities/1",
            dict(status="Remediated", reason="Reviewed lab remediation"),
            "patch",
        )
    for status in [
        "Triaged",
        "Investigating",
        "Containment",
        "Remediation",
        "Recovery",
        "Closed",
    ]:
        call(path, dict(status=status, resolution="Lab reviewed"), "patch")
    assert call("reports/" + path, method="get")["records"][0]["status"] == "Closed"
    assert client.get(
        "/api/v1/reports/" + path + "?format=pdf", headers=admin
    ).data.startswith(b"%PDF")
    call("demo-lab", {"confirm": "RESET DEMO"}, "delete")
    assert Event.query.count() == 0


def test_reset_guard(client, app, admin):
    client.post(
        "/api/v1/events",
        headers=admin,
        json=[{"action": "auth.success", "host": "asset"}],
    )
    assert (
        client.delete(
            "/api/v1/demo-lab", headers=admin, json={"confirm": "RESET DEMO"}
        ).status_code
        == 403
    )
    app.config["DEMO"] = True
    assert (
        client.delete(
            "/api/v1/demo-lab", headers=admin, json={"confirm": "RESET DEMO"}
        ).status_code
        == 409
    )
    assert Event.query.count() == 1
