def get_token(client, username='aiuser'):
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

def test_analyze_safe_email(client):
    token = get_token(client)
    headers = {'Authorization': f'Bearer {token}'}
    
    res = client.post('/api/ai/analyze-phishing', json={
        'email_text': 'Hey team, just checking in on the project status. Let me know if you need anything. Thanks, Bob.'
    }, headers=headers)
    
    assert res.status_code == 200
    data = res.get_json()
    assert data['threat_level'] == 'Safe'
    assert len(data['extracted_iocs']) == 0

def test_analyze_malicious_email(client):
    token = get_token(client, 'aiuser2')
    headers = {'Authorization': f'Bearer {token}'}
    
    email_body = '''
    URGENT: Your account has been suspended!
    Immediate action required to verify your account.
    Please click the link below to unlock:
    http://evil-phishing-site.com/login
    
    Or contact our support at 192.168.1.50.
    '''
    
    res = client.post('/api/ai/analyze-phishing', json={
        'email_text': email_body
    }, headers=headers)
    
    assert res.status_code == 200
    data = res.get_json()
    assert data['threat_level'] == 'Malicious'
    assert len(data['extracted_iocs']) == 2
