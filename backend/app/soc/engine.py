"""Bounded, transactional event normalization and explainable correlation."""

from datetime import datetime, timedelta, timezone
import ipaddress
import json
import re
from flask import current_app
from sqlalchemy import select
from app import db
from .accounts import digest, now
from .models import Activity, Alert, Event, Reject, Revision, links

SEVERITIES = ("Critical", "High", "Medium", "Low", "Info")
# action, title, threshold, severity, mapping hypothesis, benign alternative
SPECS = [
    (
        "auth.failure",
        "Repeated sign-in failures",
        5,
        "High",
        "T1110.001",
        "Expired credentials or a stale service password",
    ),
    (
        "mail.suspicious",
        "Suspicious email link",
        1,
        "High",
        "T1566.002",
        "Legitimate marketing or delegated reply handling",
    ),
    (
        "file.encrypted",
        "Burst of file encryption",
        4,
        "Critical",
        "T1486",
        "Approved encryption or backup",
    ),
    (
        "deception.touch",
        "Deception sensor interaction",
        1,
        "High",
        None,
        "Authorized health check",
    ),
    (
        "endpoint.offline",
        "Endpoint stopped reporting",
        1,
        "Medium",
        None,
        "Planned shutdown or maintenance",
    ),
    (
        "exposure.reported",
        "Asset exposure reported",
        1,
        "Medium",
        None,
        "Verify installed version and scanner scope",
    ),
    (
        "privilege.changed",
        "Privilege change flagged",
        1,
        "High",
        "T1098",
        "Approved account change",
    ),
    (
        "account.anomaly",
        "Account activity flagged",
        1,
        "Medium",
        None,
        "Travel or shared workstation",
    ),
    (
        "process.flagged",
        "Process flagged by sensor",
        1,
        "Medium",
        None,
        "Approved maintenance utility",
    ),
    ("file.modified", "Rapid file changes", 10, "High", None, "Batch processing"),
    (
        "network.unusual",
        "Outbound connection flagged",
        1,
        "Medium",
        None,
        "New approved integration",
    ),
    (
        "monitor.disabled",
        "Security monitoring disabled",
        1,
        "High",
        None,
        "Planned upgrade",
    ),
    (
        "ioc.match",
        "Local indicator match",
        1,
        "High",
        None,
        "Stale or reassigned indicator",
    ),
    (
        "mail.review",
        "Email requires review",
        1,
        "Medium",
        None,
        "Legitimate urgent correspondence",
    ),
]
DEFAULTS = {
    action: dict(
        action=action,
        title=title,
        threshold=n,
        severity=level,
        technique=tech,
        caveat=caveat,
        window=300,
        version=1,
        enabled=True,
        confidence="Review required",
    )
    for action, title, n, level, tech, caveat in SPECS
}


def rules():
    result = DEFAULTS.copy()
    for rev in Revision.query.order_by(Revision.id):
        result[rev.action] = rev.config
    return result


def parse_time(value):
    if not isinstance(value, str) or len(value) > 40:
        raise ValueError("Expected ISO timestamp")
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        raise ValueError("Specify timezone")
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def field(data, key, size=160):
    value = data.get(key, "")
    if not isinstance(value, str) or len(value) > size or not value.isprintable():
        raise ValueError("Invalid " + key)
    if re.search(
        r"(?i)\b(?:password|secret|token|api[_-]?key|authorization)\s*[:=]|\bbearer\s+",
        value,
    ):
        return "[redacted]"
    return value.strip()


def normalize(data, source, provenance):
    if not isinstance(data, dict) or len(json.dumps(data)) > 32768:
        raise ValueError("Invalid record")
    action = field(data, "action", 100)
    if action == "ioc.match":
        raise ValueError("Reserved derived action")
    severity = field(data, "severity").title() or "Info"
    if not re.fullmatch(r"[a-z0-9_.-]+", action) or severity not in SEVERITIES:
        raise ValueError("Unknown severity or invalid action")
    ts = parse_time(data["timestamp"]) if "timestamp" in data else now()
    if ts.year < 1970 or ts > now() + timedelta(minutes=5):
        raise ValueError("Future timestamp")
    norm = {k: field(data, k) for k in ("host", "user", "process")}
    norm["indicator"] = field(data, "indicator", 255)
    for k in ("src", "dst"):
        value = field(data, k, 45)
        norm[k] = str(ipaddress.ip_address(value)) if value else ""
    if (
        provenance == "live"
        and source.kind == "endpoint"
        and norm["host"] != source.name
    ):
        raise ValueError("Endpoint mismatch")
    entity = (
        norm["src"] if action in ("auth.failure", "deception.touch") else norm["host"]
    )
    entity = entity or norm["host"] or norm["user"] or norm["indicator"] or norm["src"]
    if not entity:
        raise ValueError("An entity is required")
    category = field(data, "category", 48) or action.split(".")[0][:48]
    outcome = field(data, "outcome", 48)
    meta = data.get("details", {})
    if not isinstance(meta, dict):
        raise ValueError("Invalid metadata")
    allowed = (
        "file",
        "version",
        "os",
        "agent",
        "software",
        "sha256",
        "cve",
        "sensor",
        "reason",
        "subject",
        "domain",
        "sender",
        "reply",
        "authentication",
        "urls",
        "attachments",
        "cpu",
        "ram",
        "disk",
        "cvss",
    )
    details = {}
    for k in allowed:
        if k in meta:
            details[k] = field(meta, k, 2000)
    raw = {
        k: field(data, k, 255)
        for k in data.keys()
        & {*norm, "action", "severity", "category", "outcome", "timestamp", "event_id"}
    }
    raw["details"] = details
    upstream = field(data, "event_id")
    key = upstream or json.dumps(raw, sort_keys=True)
    return Event(
        **norm,
        source_id=source.id,
        observed=ts,
        provenance=provenance,
        category=category,
        action=action,
        severity=severity,
        entity=entity,
        outcome=outcome,
        raw=raw,
        details=details,
        fingerprint=digest(f"{source.id}|{provenance}|{key}"),
    )


def evaluate(event, rule):
    if not rule or not rule["enabled"]:
        return
    delta = timedelta(seconds=rule["window"])
    start = event.observed - delta
    group = dict(source_id=event.source_id, action=rule["action"], entity=event.entity)
    alert = (
        Alert.query.filter_by(**group)
        .filter(
            Alert.status.in_(["New", "Acknowledged", "Investigating"]),
            Alert.first >= start,
            Alert.first <= event.observed,
            Alert.incident_id.is_(None),
        )
        .order_by(Alert.id.desc())
        .first()
    )
    if alert and alert.rule["version"] != rule["version"]:
        alert = None
    supporting = [event]
    if not alert:
        if rule["threshold"] > 1:
            supporting = (
                Event.query.filter_by(**group, provenance=event.provenance)
                .filter(
                    Event.observed.between(start, event.observed),
                    Event.id <= event.id,
                    ~Event.id.in_(
                        select(links.c.event_id)
                        .join(Alert)
                        .where(Alert.action == rule["action"])
                    ),
                )
                .order_by(Event.observed.desc(), Event.id.desc())
                .limit(rule["threshold"])
                .all()
            )
            if len(supporting) < rule["threshold"]:
                return
        alert = Alert(
            **group,
            rule=rule,
            first=supporting[-1].observed,
            last=event.observed,
            severity=rule["severity"],
            title=rule["title"],
            host=event.host,
            count=0,
        )
        db.session.add(alert)
        db.session.flush()
        db.session.add(
            Activity(
                alert_id=alert.id,
                actor="Engine",
                kind="Detection",
                text=f"{alert.action} v{rule['version']} · {len(supporting)} observations for {event.entity}",
            )
        )
    alert.count += len(supporting)
    alert.last = max(alert.last, event.observed)
    db.session.execute(
        links.insert(), [dict(alert_id=alert.id, event_id=e.id) for e in supporting]
    )
    return alert


def process(source, records, provenance):
    if current_app.config["DEMO"] != (provenance == "demo"):
        raise RuntimeError("Workspace mismatch")
    config = rules()
    result = {"accepted": 0, "duplicates": 0, "rejected": 0, "alerts": []}
    batch = {}
    for record in records:
        try:
            event = normalize(record, source, provenance)
        except (ValueError, TypeError, OverflowError, RecursionError):
            db.session.add(
                Reject(
                    source_id=source.id,
                    reason="Schema or timestamp validation failed",
                    fingerprint=digest(str(record)[:32768]),
                )
            )
            result["rejected"] += 1
            continue
        if event.fingerprint in batch:
            result["duplicates"] += 1
        else:
            batch[event.fingerprint] = event
    if batch:
        existing = db.session.scalars(
            select(Event.fingerprint).where(Event.fingerprint.in_(batch.keys()))
        )
        for fingerprint in existing:
            del batch[fingerprint]
            result["duplicates"] += 1
    ordered = sorted(batch.values(), key=lambda e: e.observed)
    db.session.add_all(ordered)
    db.session.flush()
    from .security import enrich

    matches = set(enrich(ordered))
    for event in ordered:
        result["accepted"] += 1
        if event.action == "heartbeat":
            source.details = {**event.details, "host": event.host, "ip": event.src}
        if event in matches and event.action != "ioc.match":
            match = evaluate(event, config["ioc.match"])
            if match and match.id not in result["alerts"]:
                result["alerts"].append(match.id)
        alert = evaluate(event, config.get(event.action))
        if alert and alert.id not in result["alerts"]:
            result["alerts"].append(alert.id)
    source.accepted += result["accepted"]
    source.rejected += result["rejected"]
    if ordered:
        source.last_seen = now()
    return result
