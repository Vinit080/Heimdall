def test_no_unverified_scores(client):
    assert client.get("/api/dashboard/stats").status_code == 404
