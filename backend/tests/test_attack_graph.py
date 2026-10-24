import json

def test_get_attack_graph_topology(client):
    response = client.get('/api/graph/topology')
    assert response.status_code == 200
    data = json.loads(response.data)
    assert 'nodes' in data
    assert 'links' in data
    assert 'metrics' in data
    assert len(data['nodes']) > 0
    assert len(data['links']) > 0
    assert data['metrics']['compromised_nodes'] >= 1

def test_calculate_blast_radius(client):
    response = client.post('/api/graph/blast-radius', json={
        'node_id': 'node-host-01',
        'max_depth': 2
    })
    assert response.status_code == 200
    data = json.loads(response.data)
    assert data['root_node_id'] == 'node-host-01'
    assert 'blast_radius_nodes' in data
    assert 'blast_radius_node_ids' in data
    assert len(data['blast_radius_nodes']) > 1
    assert 'chokepoints' in data
    assert 'containment_playbook' in data
    assert data['metrics']['compound_risk_score'] > 0

def test_execute_graph_containment(client):
    response = client.post('/api/graph/contain', json={
        'node_id': 'node-host-01',
        'action': 'quarantine_host',
        'ip': '10.0.4.15'
    })
    assert response.status_code == 200
    data = json.loads(response.data)
    assert data['status'] == 'success'
    assert data['node_id'] == 'node-host-01'

def test_calculate_blast_radius_dynamic_agent(client):
    from app.models.agent import Agent
    from app import db
    agent = Agent(id="test-agent-99", hostname="TEST-SRV", ip="10.0.99.1", os="Linux", alerts=1)
    db.session.add(agent)
    db.session.commit()

    # Dynamic node should exist and be able to calculate blast radius
    response = client.post('/api/graph/blast-radius', json={
        'node_id': 'host-test-agent-99',
        'max_depth': 2
    })
    assert response.status_code == 200
    data = json.loads(response.data)
    assert data['root_node_id'] == 'host-test-agent-99'
    assert 'node-host-01' in data['blast_radius_node_ids']
    assert data['metrics']['total_assets_impacted'] >= 2


