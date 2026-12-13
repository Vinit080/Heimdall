def test_canary_trap_flow(client):
    # 1. Trigger canary trap with unknown token
    res = client.get("/api/canary/auth/non-existent-token")
    assert res.status_code == 401

    # 2. Generate a token via database directly for test
    from app import db
    from app.models.canary_token import CanaryToken

    token = CanaryToken(
        token_id="test-trap-token-12345",
        name="Test Credentials Bait",
        memo="Decoy test",
        token_type="HTTP Decoy URL",
    )
    db.session.add(token)
    db.session.commit()

    # 3. Trigger the real trap
    res = client.get(f"/api/canary/auth/{token.token_id}")
    assert res.status_code == 401

    # 4. Verify telemetry recorded
    refreshed = CanaryToken.query.filter_by(token_id=token.token_id).first()
    assert refreshed.trigger_count == 1
    assert refreshed.last_triggered_at is not None
