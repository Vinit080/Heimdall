"""Maintenance runs, usable inline or by a dedicated scheduler."""

from datetime import timedelta
from os import getenv
import click
from flask import current_app
from sqlalchemy import select, func
from app import db
from . import soc, require
from .accounts import now
from .models import Event, Source, Change, Reject, links, stamp
from .telemetry import commit
from .engine import process


def sweep():
    if current_app.config["DEMO"]:
        return 0
    sources = (
        Source.query.filter(
            Source.kind == "endpoint",
            Source.secret.isnot(None),
            Source.last_seen < now() - timedelta(minutes=5),
        )
        .with_for_update()
        .all()
    )
    total = 0
    for source in sources:
        seen = source.last_seen
        if source.details.get("offline_for") == stamp(seen):
            continue
        result = process(
            source,
            [
                dict(
                    host=source.name,
                    action="endpoint.offline",
                    severity="Medium",
                    event_id="offline-" + stamp(seen),
                    details={"reason": "No telemetry for five minutes"},
                )
            ],
            "live",
        )
        source.last_seen = seen
        source.details = {**source.details, "offline_for": stamp(seen)}
        total += result["accepted"]
    if total:
        commit("events")
    return total


def retention(app):
    @app.cli.command("retention")
    @click.option(
        "--apply", is_flag=True, help="Delete one batch of expired, unlinked events"
    )
    def expire(apply):
        days = int(getenv("SOC_RETENTION_DAYS", "90"))
        if days < 1 or current_app.config["DEMO"]:
            raise click.ClickException(
                "Retention requires an operational workspace and at least one day"
            )
        from .security import Exposure

        ids = list(
            db.session.scalars(
                select(Event.id)
                .where(
                    Event.ingested < now() - timedelta(days=days),
                    ~Event.id.in_(select(links.c.event_id)),
                    ~Event.id.in_(select(Exposure.event_id)),
                )
                .order_by(Event.id)
                .limit(500)
            )
        )
        if apply and ids:
            Event.query.filter(Event.id.in_(ids)).delete(synchronize_session=False)
            commit("retention")
        click.echo(f"{'Removed' if apply else 'Eligible'} in batch: {len(ids)}")

    @app.cli.command("check-endpoints")
    def check():
        click.echo(f"Offline events created: {sweep()}")


@soc.get("/health")
def health():
    require("SOC Manager")
    data = dict(
        database=db.engine.dialect.name,
        quarantined=Reject.query.count(),
        latest_change=stamp(db.session.query(func.max(Change.created)).scalar()),
        batch_limit=current_app.config["BATCH_SIZE"],
        broker="Not configured",
        queue_depth=None,
    )
    if current_app.config.get("REDIS_URL"):
        import redis

        try:
            conn = redis.Redis.from_url(
                current_app.config["REDIS_URL"],
                socket_connect_timeout=1,
                socket_timeout=1,
            )
            data.update(queue_depth=conn.llen("celery"), broker="Connected")
        except redis.RedisError:
            data.update(broker="Unavailable")
    return data
