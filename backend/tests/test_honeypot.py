def get_token(client, username='honeypotuser'):
    client.post('/api/auth/register', json={
        'username': username,
        'email': f'{username}@heimdall.local',
        'password': 'Password123!'
    })
    res = client.post('/api/auth/login', json={
        'username': username,
        'password': 'Password123!'
    })
    return res.get_json()['access_token']

def test_get_honeypot_events(client):
    token = get_token(client)
    headers = {'Authorization': f'Bearer {token}'}
    
    res = client.get('/api/honeypot/events', headers=headers)
    
    assert res.status_code == 200
    data = res.get_json()
    assert len(data) >= 10
    assert 'source_ip' in data[0]
    assert 'target_port' in data[0]

def test_get_honeypot_stats(client):
    token = get_token(client, 'hpuser2')
    headers = {'Authorization': f'Bearer {token}'}
    
    res = client.get('/api/honeypot/stats', headers=headers)
    
    assert res.status_code == 200
    data = res.get_json()
    assert 'top_ports' in data
    assert 'top_countries' in data
    assert len(data['top_ports']) == 5
