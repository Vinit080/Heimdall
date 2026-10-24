"""
Migration script to encrypt existing plaintext IMAP passwords in the database.
"""
import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(
    0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
)

from app import create_app, db  # noqa: E402
from app.models.integration import MailIntegration, get_fernet  # noqa: E402


def migrate_passwords():
    env = os.getenv('FLASK_ENV', 'development')
    app = create_app(env)
    with app.app_context():
        fernet = get_fernet()
        integrations = MailIntegration.query.all()
        migrated_count = 0
        for item in integrations:
            if not item.imap_password:
                continue
            try:
                # Test if already encrypted
                fernet.decrypt(item.imap_password.encode())
            except Exception:
                # Stored as plaintext; encrypt and update
                item.imap_password = (
                    fernet.encrypt(item.imap_password.encode()).decode()
                )
                migrated_count += 1

        db.session.commit()
        print(
            f"Successfully migrated {migrated_count} MailIntegration password(s) "
            "to Fernet encrypted format."
        )


if __name__ == '__main__':
    migrate_passwords()
