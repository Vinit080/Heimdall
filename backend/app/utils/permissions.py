ROLE_PERMISSIONS = {
    'Admin': [
        'users:read', 'users:write', 'users:delete',
        'cases:read', 'cases:write', 'cases:delete',
        'api_keys:manage', 'audit:read', 'system:read', 'system:write',
        'edr:read', 'edr:write', 'edr:isolate'
    ],
    'Security Analyst': [
        'users:read',
        'cases:read', 'cases:write',
        'audit:read',
        'edr:read', 'edr:isolate'
    ],
    'User': [
        'cases:read'
    ]
}

def get_role_permissions(role_name):
    return ROLE_PERMISSIONS.get(role_name, [])
