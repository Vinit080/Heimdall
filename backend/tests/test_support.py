def test_no_public_case_lookup(client):
    assert client.get("/api/support/tickets/1?email=a").status_code == 404
