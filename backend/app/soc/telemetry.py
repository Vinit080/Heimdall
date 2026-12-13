import csv
import io
import json
import secrets
from datetime import timedelta, timezone
from flask import abort, current_app, g, request
from sqlalchemy import or_, func, select
from app import db, limiter
from app.models.audit import AuditLog
from . import soc, body, require, string
from .models import (
    Source,
    Event,
    Alert,
    Change,
    Reject,
    Incident,
    Activity,
    Revision,
    links,
    row,
    stamp,
)
from .accounts import digest, now
from .engine import rules, process, parse_time, SEVERITIES


def commit(resource):
    db.session.add(Change(resource=resource))
    db.session.commit()


def internal_source(name, kind="file"):
    name = "@" + name
    src = Source.query.filter_by(name=name).with_for_update().first()
    if not src:
        src = Source(name=name, kind=kind)
        db.session.add(src)
        db.session.flush()
    return src


def local_batch(src, records):
    return process(src, records, "demo" if current_app.config["DEMO"] else "import")


def submit(src, records, origin):
    if (
        not isinstance(records, list)
        or not 1 <= len(records) <= current_app.config["BATCH_SIZE"]
    ):
        abort(400, "Invalid batch size")
    result = process(src, records, origin)
    commit("events")
    return result, 201


@soc.post("/ingest")
@limiter.limit("120 per minute")
def ingest():
    key = request.headers.get("X-Source-Key", "")
    if current_app.config["DEMO"] or not key:
        abort(403)
    src = Source.query.filter_by(secret=digest(key)).with_for_update().first()
    if not src:
        abort(401)
    data = request.get_json()
    return submit(src, data if isinstance(data, list) else [data], "live")


@soc.post("/events")
def upload():
    require("SOC Manager", "Tier 2 Analyst")
    if current_app.config["DEMO"]:
        abort(403)
    src = internal_source("manual")
    if request.is_json:
        return submit(src, request.get_json(), "import")
    file = request.files.get("file")
    if not file or "." not in file.filename:
        abort(400)
    ext = file.filename.rsplit(".", 1)[1].lower()
    try:
        text = file.read().decode("utf-8-sig")
        if ext == "json":
            data = json.loads(text)
        elif ext == "jsonl":
            data = [json.loads(line) for line in text.splitlines() if line.strip()]
        elif ext == "csv":
            data = list(csv.DictReader(io.StringIO(text), strict=True))
        else:
            abort(415)
    except (ValueError, csv.Error, RecursionError):
        abort(400, "Malformed file")
    return submit(src, data if isinstance(data, list) else [data], "import")


def health(src):
    if not src.secret and not src.name.startswith("@"):
        return "Revoked"
    if not src.last_seen:
        return "Waiting"
    seconds = (now() - src.last_seen).total_seconds()
    if src.kind != "endpoint":
        return "Received" if seconds < 86400 else "Stale"
    return "Online" if seconds < 90 else "Stale" if seconds < 300 else "Offline"


@soc.get("/sources")
def sources():
    return [
        dict(**row(src), status=health(src)) for src in Source.query.order_by(Source.id)
    ]


@soc.post("/sources")
@soc.patch("/sources/<int:sid>")
def source_key(sid=None):
    require()
    if current_app.config["DEMO"]:
        abort(403)
    data = body()
    if sid:
        src = db.get_or_404(Source, sid)
        if src.name.startswith("@"):
            abort(403)
    else:
        src = Source(name=string(data, "name", 100), kind=string(data, "kind", 32))
        if src.name.startswith("@") or src.kind not in [
            "endpoint",
            "webhook",
            "deception",
            "syslog",
            "firewall",
        ]:
            abort(400)
        db.session.add(src)
    key = None if data.get("revoke") is True else secrets.token_urlsafe(32)
    src.secret = digest(key) if key else None
    commit("sources")
    return {"id": src.id, "key": key}


@soc.get("/rules")
def list_rules():
    counts = dict(
        db.session.query(Alert.action, func.count()).group_by(Alert.action).all()
    )
    return [dict(**r, alerts=counts.get(r["action"], 0)) for r in rules().values()]


@soc.get("/rules/<action>")
def preview_rule(action):
    rule = rules().get(action)
    if not rule:
        abort(404)
    events = (
        Event.query.filter_by(action=action)
        .order_by(Event.observed.desc())
        .limit(1000)
        .all()
    )
    groups = {}
    hits = []
    for e in reversed(events):
        key = (e.source_id, e.entity)
        window = [
            t
            for t in groups.get(key, [])
            if (e.observed - t[0]).total_seconds() <= rule["window"]
        ]
        window.append((e.observed, e.id))
        if len(window) >= rule["threshold"]:
            hits.append([t[1] for t in window])
            window = []
        groups[key] = window
    return {
        "sample": len(events),
        "threshold_windows": hits,
        "revisions": [row(r) for r in Revision.query.filter_by(action=action)],
    }


@soc.patch("/rules/<action>")
def edit_rule(action):
    require()
    r = rules().get(action)
    if not r:
        abort(404)
    data = body()
    if data.get("version") != r["version"]:
        abort(409)
    if action == "ioc.match" and data.get("threshold") != 1:
        abort(400, "Derived exact matches require threshold one")
    for k, limit in [("window", 86400), ("threshold", 100)]:
        if type(data.get(k)) != int or not 1 <= data[k] <= limit:
            abort(400)
    if type(data.get("enabled")) != bool or data.get("severity") not in SEVERITIES:
        abort(400)
    config = {
        **r,
        **{k: data[k] for k in ("window", "threshold", "severity", "enabled")},
        "version": r["version"] + 1,
    }
    db.session.add(
        Revision(action=action, version=config["version"], actor=g.uid, config=config)
    )
    commit("rules")
    return config


def number(name, default, maximum):
    value = request.args.get(name, str(default))
    if (
        not value.isascii()
        or not value.isdigit()
        or len(value) > 9
        or not 1 <= int(value) <= maximum
    ):
        abort(400, "Invalid " + name)
    return int(value)


def filtered(model):
    q = model.query
    dt = Event.observed if model is Event else model.created
    fields = {
        c.name: getattr(model, c.name)
        for c in model.__table__.columns
        if c.name
        in "id severity action user src dst category process outcome host source_id provenance indicator status assignee entity incident_id title priority".split()
    }
    for k, v in request.args.items():
        if not v or k in ("page", "size", "sort", "order", "format"):
            continue
        if k in fields:
            if k in ("id", "incident_id", "source_id"):
                v = number(k, 1, 2147483647)
            q = q.filter(fields[k] == v)
        elif k == "q":
            q = q.filter(
                or_(
                    *(
                        col.icontains(v[:160], autoescape=True)
                        for key, col in fields.items()
                        if key not in ("id", "source_id", "incident_id")
                    )
                )
            )
        elif k in ("start", "end"):
            try:
                t = parse_time(v)
            except (ValueError, OverflowError):
                abort(400, "Invalid UTC range")
            q = q.filter(dt >= t if k == "start" else dt < t)
        elif k == "hours":
            q = q.filter(dt >= now() - timedelta(hours=number(k, 24, 87600)))
        elif k == "active" and model in (Alert, Incident):
            q = q.filter(
                ~model.status.in_(["Closed", "Resolved", "False positive", "Merged"])
            )
        elif k == "unassigned" and model is Alert:
            q = q.filter(Alert.assignee.is_(None))
        elif k == "urgent" and model is Alert:
            q = q.filter(Alert.severity.in_(SEVERITIES[:2]))
        elif model is Incident and k in ("technique", "source_id"):
            match = (
                Alert.source_id == number(k, 1, 2147483647)
                if k == "source_id"
                else Alert.rule["technique"].as_string() == v
            )
            q = q.filter(Incident.id.in_(select(Alert.incident_id).where(match)))
        elif k == "technique" and model in (Alert, Event):
            ids = select(Alert.id).where(Alert.rule["technique"].as_string() == v)
            q = q.filter(
                Alert.id.in_(ids)
                if model is Alert
                else Event.id.in_(
                    select(links.c.event_id).where(links.c.alert_id.in_(ids))
                )
            )
        else:
            abort(400, "Unsupported filter")
    sort = request.args.get("sort")
    by = {**fields, dt.key: dt, "created": dt}.get(sort) if sort else dt
    if by is None or request.args.get("order", "desc") not in ("asc", "desc"):
        abort(400, "Unsupported sort")
    return q.order_by(
        by.asc() if request.args.get("order") == "asc" else by.desc(), model.id.desc()
    )


def page(query, *exclude):
    p = number("page", 1, 1000000)
    size = number("size", 25, 200)
    return {
        "page": p,
        "size": size,
        "total": query.order_by(None).count(),
        "items": [row(x, *exclude) for x in query.limit(size).offset((p - 1) * size)],
    }


@soc.get("/events")
def events():
    return page(filtered(Event), "raw")


@soc.get("/events/<int:eid>")
def event(eid):
    e = db.get_or_404(Event, eid)
    ids = list(
        db.session.scalars(select(links.c.alert_id).where(links.c.event_id == eid))
    )
    return dict(
        **row(
            e,
            *(
                ()
                if g.actor.role in ("Admin", "SOC Manager", "Tier 2 Analyst")
                else ("raw",)
            ),
        ),
        alerts=ids,
    )


@soc.get("/audit")
def audit():
    require("SOC Manager", "Auditor")
    return page(AuditLog.query.order_by(AuditLog.id.desc()))


@soc.get("/quarantine")
def quarantine():
    require("SOC Manager")
    return page(Reject.query.order_by(Reject.id.desc()))


@soc.get("/overview")
def overview():
    hours = number("hours", 24, 87600)
    end = now()
    start = end - timedelta(hours=hours)
    events = Event.query.filter(Event.observed >= start, Event.observed < end)
    alerts = Alert.query.filter(Alert.created >= start)
    incidents = Incident.query.filter(Incident.created >= start)
    active = alerts.filter(~Alert.status.in_(["Resolved", "False positive"]))
    cases = incidents.filter(~Incident.status.in_(["Closed", "Merged"]))
    slot = func.floor(
        (
            func.extract("epoch", Event.observed)
            - start.replace(tzinfo=timezone.utc).timestamp()
        )
        / (hours * 150)
    )
    buckets = events.with_entities(slot.label("bucket")).subquery()
    counts = dict(
        db.session.query(buckets.c.bucket, func.count())
        .group_by(buckets.c.bucket)
        .all()
    )
    timeline = [
        dict(
            start=stamp(start + timedelta(seconds=i * hours * 150)),
            end=stamp(start + timedelta(seconds=(i + 1) * hours * 150)),
            count=counts.get(i, 0),
        )
        for i in range(24)
    ]

    def mean(q, a, b):
        result = q.with_entities(
            func.avg(func.extract("epoch", b) - func.extract("epoch", a))
        ).scalar()
        return float(result) if result is not None else None

    endpoints = [health(s) for s in Source.query.filter_by(kind="endpoint")]
    from .security import Exposure

    exposures = Exposure.query.filter(
        Exposure.status.in_(["Confirmed", "Potential"])
    ).count()
    total = events.count()
    latest = (
        select(func.max(Activity.created))
        .where(Activity.incident_id == Incident.id)
        .correlate(Incident)
        .scalar_subquery()
    )
    updated = func.coalesce(latest, Incident.created)
    recent = incidents.add_columns(updated).order_by(updated.desc(), Incident.id.desc()).limit(5)
    return dict(
        rule_titles={key: rule["title"] for key, rule in rules().items()},
        events=total,
        open_exposures=exposures,
        eps=round(total / (hours * 3600), 4),
        incidents=cases.count(),
        alerts=active.count(),
        unassigned=active.filter(Alert.assignee.is_(None)).count(),
        urgent=active.filter(Alert.severity.in_(SEVERITIES[:2])).count(),
        online=endpoints.count("Online"),
        endpoints=len(endpoints),
        rejected=Reject.query.filter(Reject.created >= start).count(),
        acknowledge=mean(alerts, Alert.created, Alert.acknowledged),
        resolve=mean(incidents, Incident.created, Incident.closed),
        timeline=timeline,
        severity=dict(
            alerts.with_entities(Alert.severity, func.count())
            .group_by(Alert.severity)
            .all()
        ),
        rules=dict(
            alerts.with_entities(Alert.action, func.count())
            .group_by(Alert.action)
            .order_by(func.count().desc())
            .limit(6)
            .all()
        ),
        origins=dict(
            events.with_entities(Event.provenance, func.count())
            .group_by(Event.provenance)
            .all()
        ),
        queue=[
            row(a)
            for a in active.order_by(
                db.case({s: i for i, s in enumerate(SEVERITIES)}, value=Alert.severity),
                Alert.last.desc(),
            ).limit(7)
        ],
        recent=[dict(row(i), updated=stamp(t)) for i, t in recent],
    )
