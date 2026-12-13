"""Pending requests for operational console invitations."""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "access_requests",
        sa.Column("id", sa.String(24), primary_key=True),
        sa.Column("email", sa.String(120), unique=True, nullable=False),
        sa.Column("created", sa.DateTime(), nullable=False),
    )


def downgrade():
    op.drop_table("access_requests")
