# Installation, migration and recovery

## Local targets

Follow the [README](../README.md) for the offline launcher. Use a fresh development database for operational testing. The old root, backend and frontend .env files are deliberately left alone. The new backend reads exported configuration. Disable Flask's CLI dotenv loader. Run these commands from backend after the README installation steps.

```powershell
$env:FLASK_SKIP_DOTENV = '1'
$env:FLASK_CONFIG = 'development'
.\.venv\Scripts\python.exe -m flask --app run db upgrade
.\.venv\Scripts\python.exe -m flask --app run bootstrap analyst analyst@example.org
.\.venv\Scripts\python.exe run.py
```

Bootstrap is interactive and restricted to an empty user table. If `frontend/dist` has been built (`pnpm --dir frontend build`), `run.py` serves the web bundle alongside `/api` on `http://127.0.0.1:8080/` (set `SERVE_FRONTEND=0` to run API-only). For hot-reloading UI work, run `pnpm --dir frontend dev` in another terminal at the repository root; Vite proxies `/api` to loopback port 8080. For a different port set `FLASK_PORT` for the API and `SOC_API` for Vite. Development defaults to `backend/instance/development.db`. `SOC_DEV_URL` may point to a dedicated test database. Development signing keys change on restart and invalidate sessions. Configure an encryption key if testing legacy encrypted integrations.

Admin is the API name for Administrator. Create invitation codes in Settings. Convey codes over a private channel. Existing legacy user role labels must be reviewed and explicitly mapped to supported roles from an administrator account before they have v1 access. Rotate old credentials before accepting traffic.

## Optional Celery worker & scheduler

When running with Redis and PostgreSQL outside the demo launcher, start one Celery worker and one beat scheduler from `backend` with `FLASK_CONFIG`, `REDIS_URL`, `DATABASE_URL`, `SECRET_KEY`, `JWT_SECRET_KEY`, and `ENCRYPTION_KEY` exported:

```powershell
.\.venv\Scripts\celery.exe -A app.celery_worker:celery worker --concurrency=1 --loglevel=INFO
.\.venv\Scripts\celery.exe -A app.celery_worker:celery beat --schedule=instance/beat
```

Development without a worker can run `python -m flask --app run check-endpoints` from the backend environment. System Health shows broker connection and queue depth where configured.

## Migrations and history

|Revision|Effect|
|---|---|
|0001|Creates absent legacy tables, roles and invitation storage. Adds users.active and missing role_id to the inspected baseline. Does not infer old privileges.|
|0002|Sources, quarantine, events, archived rule versions, alert links, incidents, activities, evidence and change cursors.|
|0003|Attributed indicators and asset exposure observations.|
|0004|Approval executions, support tickets and notification receipts.|

Preserve original cases, agents, IOCs and threat_events separately. A historical case ID does not imply a new incident ID. Do not stamp over an unknown Alembic head. Compare schemas on a restored staging copy first. If the original system used a custom migration lineage, reconcile it before upgrading. Use `python -m flask --app run db current`, `db upgrade` and `db check` with the intended environment. Test backups, account access, event counts and links. Initial downgrade deliberately refuses destructive reversal.

### Backup and restore

Stop writers or take a consistent online backup. Protect databases, evidence and keys separately, record checksums and restrict access. SQLite example from backend for a development copy, with a new destination name.

```powershell
python -c "import sqlite3; src=sqlite3.connect('file:instance/development.db?mode=ro',uri=True); dst=sqlite3.connect('preupgrade.db'); src.backup(dst); print(dst.execute('pragma integrity_check').fetchone())"
```

Use the same SQLite backup API to restore into a new empty path and verify integrity and foreign keys before switching SOC_DEV_URL. For PostgreSQL, configure standard libpq service credentials outside source control. Run client utilities matching your database major version against the intended environment.

```sh
pg_dump -Fc -d soc -f soc-preupgrade.dump
pg_restore --list soc-preupgrade.dump
createdb soc_restore
pg_restore --exit-on-error --no-owner -d soc_restore soc-preupgrade.dump
```

Restore under a role able to own recreated objects. Confirm row counts, migration version and selected file hashes against the source. Roll back by routing the matching previous application version to the verified pre-upgrade restore. Preserve post-upgrade writes separately for reconciliation. Never point the baseline at the demo file.

### Render Blueprint

The Blueprint connects `heimdall-backend` (`region: oregon`, `plan: free`, `TRUST_PROXY=1`) to a free Oregon Key Value instance (`maxmemoryPolicy: allkeys-lru`) through its internal connection string. Public inbound Redis access is disabled, and `Production` enables `RATELIMIT_SWALLOW_ERRORS` with in-memory fallback so transient Redis outages never break requests. The web service still requires a valid managed `DATABASE_URL`, distinct signing keys and the existing Fernet encryption key. Keep secrets outside version control. Sync the Blueprint when changing service definitions. A manual web-service deploy by itself does not provision dependencies.

Before Gunicorn (`-w 1 --threads 12`) starts, the service runs the Alembic upgrade once per launch. A failed migration stops startup. The readiness path checks `users.active` and `executions`. Verify `/api/v1/environment` and `/api/health/db` through the intended web proxy as well as directly. Do not run concurrent schema upgrades. The free Key Value plan has no persistent storage. Use it for transient rate counters on this academic installation. No Celery worker or scheduler is provisioned by this Blueprint. See [Render Blueprint reference](https://render.com/docs/blueprint-spec) and [free instance limits](https://render.com/docs/free).

### Public release gate

The Render manifest enables Git-triggered web deploys (`autoDeploy: true`), and Blueprint configuration syncs trigger on `render.yaml` updates. Review Vercel project settings independently before any remote push. Terminate HTTPS with managed certificates, force redirects at the trusted edge and enable HSTS only after HTTPS validation. Use HTTPS between hosts, authenticated Redis and verified database TLS for cross-host services. Keep the API private behind a proxy that overwrites forwarding headers. TRUST_PROXY=1 is only for the known single-proxy layout. Validate effective client IP behavior under additional proxies. Configure the support host to serve the same bundle and route /api to this backend. Exercise CSP, streaming, session revocation, role separation, restore and rotation in staging before approval. The Terraform files are reference host provisioning only. Never apply them as a release procedure.
