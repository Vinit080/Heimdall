import pytest


@pytest.mark.parametrize("path", ["topology", "blast-radius", "contain"])
def test_retired_graph(path, client):
    send = client.get if path == "topology" else client.post
    assert send("/api/graph/" + path).status_code == 404
