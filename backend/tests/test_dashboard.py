def test_get_dashboard_stats(client):
    # Register and login to get token
    client.post('/api/auth/register', json={
        'username': 'dashuser',
        'email': 'dash@heimdall.local',
        'password': 'Password123!'
    })
    login_res = client.post('/api/auth/login', json={
        'username': 'dashuser',
        'password': 'Password123!'
    })
    token = login_res.get_json()['access_token']
    
    # Access with token
    response = client.get('/api/dashboard/stats', headers={'Authorization': f'Bearer {token}'})
    assert response.status_code == 200
    json_data = response.get_json()
    assert 'threatScore' in json_data
    assert 'todaysIncidents' in json_data

def test_get_dashboard_activity(client):
    client.post('/api/auth/register', json={
        'username': 'dashuser2',
        'email': 'dash2@heimdall.local',
        'password': 'Password123!'
    })
    login_res = client.post('/api/auth/login', json={
        'username': 'dashuser2',
        'password': 'Password123!'
    })
    token = login_res.get_json()['access_token']
    
    response = client.get('/api/dashboard/activity', headers={'Authorization': f'Bearer {token}'})
    assert response.status_code == 200
    json_data = response.get_json()
    assert 'activities' in json_data
    assert 'chartData' in json_data
    assert 'countriesData' in json_data
