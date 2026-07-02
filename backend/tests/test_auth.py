def test_register(client):
    response = client.post('/api/auth/register', json={
        'username': 'admin',
        'email': 'admin@heimdall.local',
        'password': 'Password123!'
    })
    assert response.status_code == 201
    assert response.get_json()['role'] == 'Admin'

def test_login(client):
    # Register first
    client.post('/api/auth/register', json={
        'username': 'analyst',
        'email': 'analyst@heimdall.local',
        'password': 'Password123!'
    })
    
    # Login
    response = client.post('/api/auth/login', json={
        'username': 'analyst',
        'password': 'Password123!'
    })
    
    assert response.status_code == 200
    json_data = response.get_json()
    assert 'access_token' in json_data
    assert json_data['user']['username'] == 'analyst'

def test_protected_route(client):
    # Try accessing without token
    response = client.get('/api/auth/me')
    assert response.status_code == 401
    
    # Register and login to get token
    client.post('/api/auth/register', json={
        'username': 'user',
        'email': 'user@heimdall.local',
        'password': 'Password123!'
    })
    login_res = client.post('/api/auth/login', json={
        'username': 'user',
        'password': 'Password123!'
    })
    token = login_res.get_json()['access_token']
    
    # Access with token
    response = client.get('/api/auth/me', headers={'Authorization': f'Bearer {token}'})
    assert response.status_code == 200
    assert response.get_json()['username'] == 'user'
