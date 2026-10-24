import os
import sys

# Add backend directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models.role import Role, Permission
from app.models.user import User


PERMISSIONS_DATA = [
    # Cases
    {"slug": "cases:read", "name": "View Incidents & Cases", "category": "Incident & Case Management", "description": "Read security cases, IoCs, and threat timelines"},
    {"slug": "cases:write", "name": "Create & Update Cases", "category": "Incident & Case Management", "description": "Update status, assign operators, and post resolution notes"},
    {"slug": "cases:delete", "name": "Delete Cases", "category": "Incident & Case Management", "description": "Permanently purge case records from the registry"},

    # Users
    {"slug": "users:read", "name": "View Operators Directory", "category": "User & Access Governance", "description": "List users, view roles, and inspect active sessions"},
    {"slug": "users:write", "name": "Manage User Clearances", "category": "User & Access Governance", "description": "Assign roles, modify CIDR restrictions, and reset MFA"},
    {"slug": "users:delete", "name": "Revoke & Delete Operators", "category": "User & Access Governance", "description": "Terminate accounts and remove operator credentials"},

    # EDR
    {"slug": "edr:read", "name": "View Fleet Telemetry", "category": "EDR & Sensor Fleet", "description": "Monitor agent heartbeats, CPU/RAM stats, and process alerts"},
    {"slug": "edr:write", "name": "Configure EDR Sensors", "category": "EDR & Sensor Fleet", "description": "Deploy policies, update keys, and manage agent registrations"},
    {"slug": "edr:isolate", "name": "Isolate Host / Kill Switch", "category": "EDR & Sensor Fleet", "description": "Execute network quarantine or host kill switch on compromised endpoints"},

    # System & Audit
    {"slug": "api_keys:manage", "name": "Manage API Keys", "category": "System & Security Operations", "description": "Generate, inspect, and revoke REST API keys and webhooks"},
    {"slug": "audit:read", "name": "Inspect Immutable Audit Logs", "category": "System & Security Operations", "description": "View forensic audit trails and platform error logs"},
    {"slug": "system:read", "name": "View System Telemetry", "category": "System & Security Operations", "description": "Inspect server health, worker queues, and connection metrics"},
    {"slug": "system:write", "name": "Update System Configurations", "category": "System & Security Operations", "description": "Modify honeypot ports, canary tokens, and email scanners"},
]


ROLES_DATA = [
    {
        "name": "Admin",
        "description": "Full root clearance across all defense subsystems, operator governance, and forensic controls.",
        "is_system": True,
        "permissions": [p["slug"] for p in PERMISSIONS_DATA]  # All permissions
    },
    {
        "name": "Security Analyst",
        "description": "SOC Tier-2 analyst with incident investigation, telemetry analysis, and host containment authority.",
        "is_system": True,
        "permissions": [
            "cases:read", "cases:write", "users:read", "audit:read",
            "edr:read", "edr:isolate", "system:read"
        ]
    },
    {
        "name": "Tier-1 Triage",
        "description": "First-response SOC operator for triage, helpdesk escalation, and routine alert verification.",
        "is_system": False,
        "permissions": [
            "cases:read", "cases:write", "edr:read"
        ]
    },
    {
        "name": "Auditor",
        "description": "Compliance & forensic reviewer with read-only visibility into cases, audit trails, and user access.",
        "is_system": False,
        "permissions": [
            "cases:read", "users:read", "audit:read", "system:read"
        ]
    },
    {
        "name": "User",
        "description": "Basic authenticated operator with read-only visibility into assigned incidents.",
        "is_system": True,
        "permissions": [
            "cases:read"
        ]
    }
]


def seed_rbac():
    app = create_app(os.getenv('FLASK_CONFIG') or 'default')
    with app.app_context():
        print("Creating tables in database (roles, permissions, role_permissions)...")
        db.create_all()

        # 1. Seed Permissions
        print("Seeding granular permissions...")
        perm_map = {}
        for pdata in PERMISSIONS_DATA:
            existing = Permission.query.filter_by(slug=pdata['slug']).first()
            if not existing:
                existing = Permission(
                    slug=pdata['slug'],
                    name=pdata['name'],
                    category=pdata['category'],
                    description=pdata['description']
                )
                db.session.add(existing)
            else:
                existing.name = pdata['name']
                existing.category = pdata['category']
                existing.description = pdata['description']
            perm_map[pdata['slug']] = existing

        db.session.commit()
        print(f"Verified {len(perm_map)} granular permissions.")

        # 2. Seed Roles and assign permissions
        print("Seeding enterprise roles...")
        role_map = {}
        for rdata in ROLES_DATA:
            role = Role.query.filter_by(name=rdata['name']).first()
            if not role:
                role = Role(
                    name=rdata['name'],
                    description=rdata['description'],
                    is_system=rdata['is_system']
                )
                db.session.add(role)
            else:
                role.description = rdata['description']
                role.is_system = rdata['is_system']

            # Assign permissions
            role.permissions = [perm_map[slug] for slug in rdata['permissions'] if slug in perm_map]
            role_map[rdata['name']] = role

        db.session.commit()
        print(f"Verified {len(role_map)} enterprise roles with permissions.")

        # 3. Ensure role_id column exists on users table and synchronize existing Users
        print("Ensuring role_id column exists on users table in Supabase...")
        db.session.execute(db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES roles(id)"))
        db.session.commit()

        print("Linking existing users to role_id...")
        users = User.query.all()
        updated_count = 0
        for user in users:
            target_role = role_map.get(user.role) or role_map.get('User')
            if target_role and user.role_id != target_role.id:
                user.role_id = target_role.id
                updated_count += 1

        db.session.commit()
        print(f"Linked {updated_count} user(s) to their corresponding role_id.")
        print("SUCCESS: Supabase RBAC migration and seed completed successfully!")


if __name__ == '__main__':
    seed_rbac()
