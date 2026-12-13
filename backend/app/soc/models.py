"""Relational evidence links. All DateTime columns are normalized to naive UTC."""

from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB
from app import db
from .accounts import now

JSON = db.JSON().with_variant(JSONB(), "postgresql")


def stamp(value):
    return value.isoformat() + "Z" if isinstance(value, datetime) else value


def row(obj, *exclude):
    return {
        col.name: stamp(getattr(obj, col.name))
        for col in obj.__table__.columns
        if col.name not in ("secret", "content") and col.name not in exclude
    }


def pk():
    return db.Column(db.Integer, primary_key=True)


def created():
    return db.Column(db.DateTime, nullable=False, index=True, default=now)


class Source(db.Model):
    __tablename__ = "sources"
    id = pk()
    name = db.Column(db.String(100), unique=True, nullable=False)
    kind = db.Column(db.String(32), nullable=False)
    secret = db.Column(db.String(64), unique=True)
    last_seen = db.Column(db.DateTime)
    accepted = db.Column(db.Integer, default=0)
    rejected = db.Column(db.Integer, default=0)
    details = db.Column(JSON, default=dict)


class Event(db.Model):
    __tablename__ = "events"
    id = pk()
    source_id = db.Column(db.ForeignKey("sources.id"), nullable=False, index=True)
    fingerprint = db.Column(db.String(64), unique=True, nullable=False)
    observed = created()
    ingested = created()
    provenance = db.Column(db.String(20), nullable=False, index=True)
    category = db.Column(db.String(48), index=True)
    action = db.Column(db.String(100), nullable=False, index=True)
    severity = db.Column(db.String(12), index=True)
    host = db.Column(db.String(160), index=True)
    user = db.Column(db.String(160), index=True)
    src = db.Column(db.String(45), index=True)
    dst = db.Column(db.String(45))
    process = db.Column(db.String(160))
    outcome = db.Column(db.String(48))
    indicator = db.Column(db.String(255), index=True)
    entity = db.Column(db.String(200), nullable=False)
    details = db.Column(JSON)
    raw = db.Column(JSON)
    __table_args__ = (
        db.Index("ix_correlation", "source_id", "action", "entity", "observed"),
    )


class Reject(db.Model):
    __tablename__ = "quarantine"
    id = pk()
    source_id = db.Column(db.ForeignKey("sources.id"), nullable=False)
    created = created()
    reason = db.Column(db.String(160))
    fingerprint = db.Column(db.String(64))


class Revision(db.Model):
    __tablename__ = "rule_revisions"
    id = pk()
    action = db.Column(db.String(100), index=True, nullable=False)
    version = db.Column(db.Integer, nullable=False)
    config = db.Column(JSON, nullable=False)
    actor = db.Column(db.ForeignKey("users.id"))
    created = created()
    __table_args__ = (db.UniqueConstraint("action", "version"),)


class Incident(db.Model):
    __tablename__ = "incidents"
    id = pk()
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text)
    severity = db.Column(db.String(12), index=True)
    priority = db.Column(db.String(8))
    category = db.Column(db.String(100))
    assignee = db.Column(db.String(64), index=True)
    status = db.Column(db.String(32), default="New", index=True)
    created = created()
    closed = db.Column(db.DateTime)
    resolution = db.Column(db.Text)
    checklist = db.Column(JSON, default=list)
    merged_into = db.Column(db.ForeignKey("incidents.id"))


class Alert(db.Model):
    __tablename__ = "alerts"
    id = pk()
    title = db.Column(db.String(180), nullable=False)
    action = db.Column(db.String(100), index=True)
    rule = db.Column(JSON, nullable=False)
    source_id = db.Column(db.ForeignKey("sources.id"), nullable=False)
    entity = db.Column(db.String(200), index=True)
    host = db.Column(db.String(160), index=True)
    first = created()
    last = created()
    created = created()
    acknowledged = db.Column(db.DateTime)
    severity = db.Column(db.String(12), index=True)
    status = db.Column(db.String(32), default="New", index=True)
    assignee = db.Column(db.String(64), index=True)
    incident_id = db.Column(db.ForeignKey("incidents.id"), index=True)
    count = db.Column(db.Integer, default=0)


links = db.Table(
    "alert_events",
    db.Column("alert_id", db.ForeignKey("alerts.id"), primary_key=True),
    db.Column("event_id", db.ForeignKey("events.id"), primary_key=True, index=True),
)


class Activity(db.Model):
    __tablename__ = "activity"
    id = pk()
    incident_id = db.Column(db.ForeignKey("incidents.id"), index=True)
    alert_id = db.Column(db.ForeignKey("alerts.id"), index=True)
    actor = db.Column(db.String(64))
    kind = db.Column(db.String(64))
    text = db.Column(db.Text)
    created = created()


class Evidence(db.Model):
    __tablename__ = "evidence"
    id = pk()
    incident_id = db.Column(db.ForeignKey("incidents.id"), index=True, nullable=False)
    name = db.Column(db.String(160))
    actor = db.Column(db.String(64))
    sha256 = db.Column(db.String(64))
    content = db.Column(db.LargeBinary, nullable=False)
    created = created()


class Change(db.Model):
    __tablename__ = "change_log"
    id = pk()
    resource = db.Column(db.String(40))
    created = created()
