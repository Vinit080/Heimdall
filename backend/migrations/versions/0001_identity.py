"""identity

Revision ID: 0001
Revises:
Create Date: 2026-12-13 14:20:01.084087

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    existing = set(sa.inspect(op.get_bind()).get_table_names())
    if "agents" not in existing:
        op.create_table(
            "agents",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("hostname", sa.String(length=255), nullable=False),
            sa.Column("ip", sa.String(length=64), nullable=False),
            sa.Column("os", sa.String(length=128), nullable=True),
            sa.Column("status", sa.String(length=32), nullable=True),
            sa.Column("last_seen", sa.DateTime(), nullable=True),
            sa.Column("alerts", sa.Integer(), nullable=True),
            sa.Column("cpu", sa.Float(), nullable=True),
            sa.Column("ram", sa.Float(), nullable=True),
            sa.Column("disk", sa.Float(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
    if "audit_log" not in existing:
        op.create_table(
            "audit_log",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=True),
            sa.Column("method", sa.String(length=10), nullable=False),
            sa.Column("endpoint", sa.String(length=255), nullable=False),
            sa.Column("status_code", sa.Integer(), nullable=False),
            sa.Column("ip_address", sa.String(length=45), nullable=True),
            sa.Column("timestamp", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
    if "canary_tokens" not in existing:
        op.create_table(
            "canary_tokens",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("token_id", sa.String(length=64), nullable=False),
            sa.Column("name", sa.String(length=100), nullable=False),
            sa.Column("memo", sa.String(length=255), nullable=True),
            sa.Column("token_type", sa.String(length=50), nullable=True),
            sa.Column("trigger_count", sa.Integer(), nullable=True),
            sa.Column("last_triggered_at", sa.DateTime(), nullable=True),
            sa.Column("last_attacker_ip", sa.String(length=45), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("canary_tokens", schema=None) as batch_op:
            batch_op.create_index(
                batch_op.f("ix_canary_tokens_token_id"), ["token_id"], unique=True
            )

    if "error_logs" not in existing:
        op.create_table(
            "error_logs",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=True),
            sa.Column("endpoint", sa.String(length=255), nullable=True),
            sa.Column("method", sa.String(length=10), nullable=True),
            sa.Column("error_message", sa.Text(), nullable=False),
            sa.Column("traceback_data", sa.Text(), nullable=True),
            sa.Column("ip_address", sa.String(length=45), nullable=True),
            sa.Column("timestamp", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
    if "iocs" not in existing:
        op.create_table(
            "iocs",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("indicator", sa.String(length=255), nullable=False),
            sa.Column("type", sa.String(length=50), nullable=False),
            sa.Column("source", sa.String(length=100), nullable=False),
            sa.Column("confidence", sa.Integer(), nullable=False),
            sa.Column("severity", sa.String(length=50), nullable=False),
            sa.Column("status", sa.String(length=50), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
    if "permissions" not in existing:
        op.create_table(
            "permissions",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("slug", sa.String(length=64), nullable=False),
            sa.Column("name", sa.String(length=100), nullable=False),
            sa.Column("category", sa.String(length=50), nullable=False),
            sa.Column("description", sa.String(length=255), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("permissions", schema=None) as batch_op:
            batch_op.create_index(
                batch_op.f("ix_permissions_slug"), ["slug"], unique=True
            )

    if "roles" not in existing:
        op.create_table(
            "roles",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("name", sa.String(length=64), nullable=False),
            sa.Column("description", sa.String(length=255), nullable=True),
            sa.Column("is_system", sa.Boolean(), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("roles", schema=None) as batch_op:
            batch_op.create_index(batch_op.f("ix_roles_name"), ["name"], unique=True)

    if "threat_events" not in existing:
        op.create_table(
            "threat_events",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("timestamp", sa.DateTime(), nullable=True),
            sa.Column("source_ip", sa.String(length=45), nullable=False),
            sa.Column("country_code", sa.String(length=5), nullable=True),
            sa.Column("destination_port", sa.Integer(), nullable=True),
            sa.Column("protocol", sa.String(length=10), nullable=True),
            sa.Column("threat_type", sa.String(length=100), nullable=True),
            sa.Column("severity", sa.String(length=20), nullable=True),
            sa.Column("source", sa.String(length=50), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("threat_events", schema=None) as batch_op:
            batch_op.create_index(
                batch_op.f("ix_threat_events_timestamp"), ["timestamp"], unique=False
            )

    if "role_permissions" not in existing:
        op.create_table(
            "role_permissions",
            sa.Column("role_id", sa.Integer(), nullable=False),
            sa.Column("permission_id", sa.Integer(), nullable=False),
            sa.ForeignKeyConstraint(
                ["permission_id"], ["permissions.id"], ondelete="CASCADE"
            ),
            sa.ForeignKeyConstraint(["role_id"], ["roles.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("role_id", "permission_id"),
        )
    if "users" not in existing:
        op.create_table(
            "users",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("username", sa.String(length=64), nullable=False),
            sa.Column("email", sa.String(length=120), nullable=False),
            sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
            sa.Column("password_hash", sa.String(length=128), nullable=False),
            sa.Column("role", sa.String(length=20), nullable=False),
            sa.Column("role_id", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("last_login", sa.DateTime(), nullable=True),
            sa.Column("totp_secret", sa.String(length=32), nullable=True),
            sa.Column("totp_enabled", sa.Boolean(), nullable=True),
            sa.Column("allowed_ips", sa.String(length=255), nullable=True),
            sa.ForeignKeyConstraint(
                ["role_id"],
                ["roles.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("users", schema=None) as batch_op:
            batch_op.create_index(batch_op.f("ix_users_email"), ["email"], unique=True)
            batch_op.create_index(
                batch_op.f("ix_users_username"), ["username"], unique=True
            )

    if "access_grants" not in existing:
        op.create_table(
            "access_grants",
            sa.Column("digest", sa.String(length=64), nullable=False),
            sa.Column("email", sa.String(length=120), nullable=False),
            sa.Column("role", sa.String(length=20), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=True),
            sa.Column("expires", sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(
                ["user_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("digest"),
        )
    if "api_keys" not in existing:
        op.create_table(
            "api_keys",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("key_hash", sa.String(length=128), nullable=False),
            sa.Column("prefix", sa.String(length=8), nullable=False),
            sa.Column("name", sa.String(length=64), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=True),
            sa.Column("usage_count", sa.Integer(), nullable=False),
            sa.Column("last_used_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["user_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("key_hash"),
        )
    if "cases" not in existing:
        op.create_table(
            "cases",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("severity", sa.String(length=50), nullable=False),
            sa.Column("status", sa.String(length=50), nullable=False),
            sa.Column("assignee_id", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("updated_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["assignee_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
        )
    if "mail_integrations" not in existing:
        op.create_table(
            "mail_integrations",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("imap_server", sa.String(length=255), nullable=False),
            sa.Column("imap_user", sa.String(length=255), nullable=False),
            sa.Column("imap_password", sa.String(length=255), nullable=False),
            sa.Column("is_active", sa.Boolean(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["user_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
        )
    if "security_configs" not in existing:
        op.create_table(
            "security_configs",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("provider", sa.String(length=50), nullable=False),
            sa.Column("config_data", sa.Text(), nullable=False),
            sa.Column("updated_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["user_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("security_configs", schema=None) as batch_op:
            batch_op.create_index(
                batch_op.f("ix_security_configs_provider"), ["provider"], unique=False
            )

    if "user_sessions" not in existing:
        op.create_table(
            "user_sessions",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("jti", sa.String(length=36), nullable=False),
            sa.Column("ip_address", sa.String(length=45), nullable=True),
            sa.Column("user_agent", sa.String(length=255), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("last_active", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["user_id"],
                ["users.id"],
            ),
            sa.PrimaryKeyConstraint("id"),
        )
        with op.batch_alter_table("user_sessions", schema=None) as batch_op:
            batch_op.create_index(
                batch_op.f("ix_user_sessions_jti"), ["jti"], unique=True
            )

        # ### end Alembic commands ###

    if "users" in existing:
        fields = {c["name"] for c in sa.inspect(op.get_bind()).get_columns("users")}
        with op.batch_alter_table("users") as batch:
            if "role_id" not in fields:
                batch.add_column(sa.Column("role_id", sa.Integer()))
                batch.create_foreign_key("fk_users_roles", "roles", ["role_id"], ["id"])
            if "active" not in fields:
                batch.add_column(
                    sa.Column(
                        "active", sa.Boolean(), nullable=False, server_default=sa.true()
                    )
                )


def downgrade():
    raise RuntimeError("Restore a matching backup to preserve historical records")
