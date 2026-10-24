def get_token(client, username='inteluser'):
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


def test_get_mitre(client):
    token = get_token(client, 'inteluser2')
    headers = {'Authorization': f'Bearer {token}'}

    res = client.get('/api/intel/mitre', headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert len(data) > 0
    assert 'tactics' not in data
    assert 'name' in data[0]
    assert 'techniques' in data[0]
    assert len(data[0]['techniques']) > 0


def test_public_ioc_lookup(client):
    res = client.get('/api/intel/lookup?q=194.26.29.112')
    assert res.status_code == 200
    data = res.get_json()
    assert data['query'] == '194.26.29.112'
    assert data['verdict'] == 'Malicious C2 Node'
    assert data['threat_score'] >= 90
    assert 'mitre_tactics' in data

    # Clean indicator
    clean_res = client.get('/api/intel/lookup?q=8.8.8.8')
    assert clean_res.status_code == 200
    clean_data = clean_res.get_json()
    assert clean_data['threat_score'] < 50

