"""Generate separate deployment secrets without printing or overwriting them."""
from pathlib import Path
import secrets
import os

path=Path(__file__).resolve().parents[1]/".env.soc"
with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),"w",encoding="ascii") as out:
    for name in ("SOC_SECRET_KEY","SOC_JWT_KEY","SOC_DB_PASSWORD","SOC_DB_ADMIN_PASSWORD"):
        print(name+"="+secrets.token_hex(32),file=out)
    import base64
    print("SOC_ENCRYPTION_KEY="+base64.urlsafe_b64encode(secrets.token_bytes(32)).decode(),file=out)
