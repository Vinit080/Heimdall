def get_token(client, username='threatuser', role='User'):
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

def test_generate_and_get_threats(client):
    token = get_token(client)
    headers = {'Authorization': f'Bearer {token}'}
    
    # Generate threats
    res = client.post('/api/threats/generate?count=10', headers=headers)
    assert res.status_code == 201
    assert res.get_json()['count'] == 10
    
    # Get threats
    res = client.get('/api/threats', headers=headers)
    assert res.status_code == 200
    assert len(res.get_json()) == 10

def test_create_and_update_threat(client):
    token = get_token(client, 'threatuser2')
    headers = {'Authorization': f'Bearer {token}'}
    
    # Create Threat
    res = client.post('/api/threats', json={
        'indicator': '1.1.1.1',
        'type': 'IP',
        'source': 'Manual'
    }, headers=headers)
    assert res.status_code == 201
    threat_id = res.get_json()['id']
    
    # Update Threat
    res = client.put(f'/api/threats/{threat_id}', json={
        'status': 'Blocked',
        'severity': 'Critical'
    }, headers=headers)
    assert res.status_code == 200
    json_data = res.get_json()
    assert json_data['status'] == 'Blocked'
    assert json_data['severity'] == 'Critical'
