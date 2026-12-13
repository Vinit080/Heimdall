from conftest import provision


def get_admin_auth_header(client):
    register_data = {
        "username": "rbac_admin",
        "email": "rbac_admin@threatnexus.com",
        "password": "Password123!",
    }
    provision(client, json=register_data)
    login_resp = client.post(
        "/api/auth/login", json={"username": "rbac_admin", "password": "Password123!"}
    )
    token = login_resp.get_json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_get_roles_and_permissions(client):
    headers = get_admin_auth_header(client)

    # 1. Get permissions
    resp = client.get("/api/admin/permissions", headers=headers)
    assert resp.status_code == 200
    perms = resp.get_json()
    assert isinstance(perms, list)

    # 2. Get roles
    resp = client.get("/api/admin/roles", headers=headers)
    assert resp.status_code == 200
    roles = resp.get_json()
    assert isinstance(roles, list)


def test_crud_custom_role(client):
    headers = get_admin_auth_header(client)

    # 1. Create custom role
    create_payload = {
        "name": "SOC Lead Investigator",
        "description": "Custom role for escalated lead investigator",
        "permissions": ["cases:read", "cases:write", "edr:isolate"],
    }
    create_resp = client.post("/api/admin/roles", json=create_payload, headers=headers)
    assert create_resp.status_code == 201
    created_role = create_resp.get_json()
    assert created_role["name"] == "SOC Lead Investigator"
    assert "edr:isolate" in created_role["permissions"]
    role_id = created_role["id"]

    # 2. Update custom role
    update_payload = {
        "description": "Updated lead description",
        "permissions": ["cases:read", "cases:write", "cases:delete", "edr:isolate"],
    }
    update_resp = client.put(
        f"/api/admin/roles/{role_id}", json=update_payload, headers=headers
    )
    assert update_resp.status_code == 200
    updated_role = update_resp.get_json()
    assert "cases:delete" in updated_role["permissions"]

    # 3. Delete custom role
    del_resp = client.delete(f"/api/admin/roles/{role_id}", headers=headers)
    assert del_resp.status_code == 200
