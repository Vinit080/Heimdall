def test_get_support_status(client):
    response = client.get('/api/support/status')
    assert response.status_code == 200
    data = response.get_json()
    assert data['status'] == 'Operational'
    assert 'online_sensors' in data
    assert 'average_response_time' in data


def test_submit_support_ticket_success(client):
    payload = {
        "name": "Jane Defender",
        "email": "jane@enterprise.corp",
        "subject": "EDR agent unreachable on workstation 14",
        "category": "EDR Deployment",
        "severity": "High",
        "description": "Agent service stopped after kernel patch 6.1.0 update.",
        "system_info": "Linux Ubuntu 22.04 LTS"
    }
    response = client.post('/api/support/tickets', json=payload)
    assert response.status_code == 201
    data = response.get_json()
    assert data['success'] is True
    assert 'ticket_id' in data
    assert 'reference_code' in data
    assert data['status'] == 'Open'

    ticket_id = data['ticket_id']

    # Track ticket
    track_resp = client.get(f'/api/support/tickets/{ticket_id}?email=jane@enterprise.corp')
    assert track_resp.status_code == 200
    track_data = track_resp.get_json()
    assert track_data['ticket_id'] == ticket_id
    assert track_data['status'] == 'Open'
    assert track_data['verified'] is True
    assert 'Linux Ubuntu' in track_data['details']


def test_submit_support_ticket_validation_failures(client):
    # Missing email
    bad_payload = {
        "name": "John",
        "email": "not-an-email",
        "subject": "Hi",
        "description": "Too short"
    }
    response = client.post('/api/support/tickets', json=bad_payload)
    assert response.status_code == 400
    assert 'email' in response.get_json()['error'].lower()


def test_track_nonexistent_ticket(client):
    response = client.get('/api/support/tickets/999999')
    assert response.status_code == 404
