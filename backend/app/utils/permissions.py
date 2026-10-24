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
    'Support': [
        'users:read',
        'cases:read', 'cases:write',
        'audit:read',
        'system:read',
        'edr:read'
    ],
    'User': [
        'cases:read'
    ]
}


def get_role_permissions(role_name):
    """Retrieve permissions dynamically from database, falling back to static map."""
    try:
        from app.models.role import Role
        role = Role.query.filter_by(name=role_name).first()
        if role and role.permissions:
            return [p.slug for p in role.permissions]
    except Exception:
        pass
    return ROLE_PERMISSIONS.get(role_name, [])
