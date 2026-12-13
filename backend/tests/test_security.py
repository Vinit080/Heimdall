from test_soc import admin  # noqa: F401


def test_inspection(client, admin, monkeypatch):
    import requests

    def no_network(*args, **kwargs):
        raise AssertionError("External call")

    monkeypatch.setattr(requests.Session, "request", no_network)
    data = dict(
        message="From: accounts@example.org\nReply-To: test@example.net\nAuthentication-Results: lab; spf=fail\n\nUrgent login https://review.example.org/a?token=hidden"
    )
    r = client.post("/api/v1/phishing", headers=admin, json=data)
    assert r.status_code == 200 and r.json["alerts"] == [1]
    assert "hidden" not in r.text and "review[.]example" in r.text
    assert (
        client.post("/api/v1/phishing", headers=admin, json=data).json["duplicates"]
        == 1
    )
    matrix = client.get("/api/v1/attack-matrix", headers=admin).json
    assert next(m for m in matrix if m["id"] == "T1566.002")["observed"] == 1


def test_ioc_exposure(client, admin):
    def post(path, data):
        return client.post("/api/v1/" + path, headers=admin, json=data)

    assert (
        post(
            "intelligence",
            dict(
                kind="IP",
                value="192.0.2.2",
                source="local test",
                confidence=80,
                classification="Malicious",
            ),
        ).status_code
        == 201
    )
    assert post("events", [dict(action="connection", src="192.0.2.2")]).json[
        "alerts"
    ] == [1]
    assert (
        post(
            "vulnerabilities",
            dict(
                host="asset",
                version="1",
                cve="CVE-2021-44228",
                software="example",
                source="import",
            ),
        ).status_code
        == 200
    )
    assert (
        client.get("/api/v1/vulnerabilities", headers=admin).json["items"][0]["status"]
        == "Potential"
    )
