def test_public_ioc_lookup_disabled(client):
    assert client.get("/api/intel/lookup?q=example.org").status_code == 404
