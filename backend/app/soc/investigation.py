import hashlib
import json
from flask import request, abort, g, Response
from sqlalchemy import select, or_
from werkzeug.utils import secure_filename
from app import db
from app.models.user import User
from . import soc, require, body, string
from .accounts import now
from .telemetry import commit, filtered, page
from .models import Activity, Incident, Alert, Event, links, Evidence, row
from .engine import SEVERITIES

STAGES = [
    "New",
    "Triaged",
    "Investigating",
    "Containment",
    "Remediation",
    "Recovery",
    "Closed",
]
TRIAGE = [
    "New",
    "Acknowledged",
    "Investigating",
    "Escalated",
    "Resolved",
    "False positive",
]


def log(target, kind, text):
    item = Activity(actor=g.actor.username, kind=kind, text=text)
    if isinstance(target, Alert):
        item.alert_id = target.id
    else:
        item.incident_id = target.id
    db.session.add(item)


def assignee(data):
    require("SOC Manager")
    name = string(data, "assignee", 64, True)
    if (
        name
        and not User.query.filter(
            User.active.is_(True),
            User.username == name,
            User.role.in_(["Admin", "SOC Manager", "Tier 1 Analyst", "Tier 2 Analyst"]),
        ).first()
    ):
        abort(400, "Unknown analyst")
    return name or None


def related(ids):
    return Event.query.filter(
        Event.id.in_(select(links.c.event_id).where(links.c.alert_id.in_(ids)))
    ).order_by(Event.observed)


@soc.get("/alerts")
def alerts():
    return page(filtered(Alert))


@soc.get("/alerts/<int:aid>")
def alert(aid):
    a = db.get_or_404(Alert, aid)
    return dict(
        **row(a),
        events=[row(e, "raw") for e in related([aid]).limit(200)],
        history=[
            row(x) for x in Activity.query.filter_by(alert_id=aid).order_by(Activity.id)
        ],
        related=[
            row(x)
            for x in Alert.query.filter(Alert.entity == a.entity, Alert.id != aid)
            .order_by(Alert.id.desc())
            .limit(10)
        ],
    )


@soc.patch("/alerts")
def triage():
    data = body()
    ids = data.get("ids")
    if (
        not isinstance(ids, list)
        or not 1 <= len(ids) <= 100
        or not all(type(i) == int for i in ids)
    ):
        abort(400)
    for aid in sorted(set(ids)):
        a = db.get_or_404(Alert, aid, with_for_update=True)
        if "assignee" in data:
            a.assignee = assignee(data)
            log(a, "Assignment", a.assignee or "Unassigned")
        if "status" in data:
            status = data["status"]
            if status not in TRIAGE or status == "Escalated" or a.incident_id:
                abort(409, "Manage escalated alerts from the incident")
            if status != "New":
                a.acknowledged = a.acknowledged or now()
            a.status = status
            log(a, "Triage", status)
        if "note" in data:
            log(a, "Note", string(data, "note", 4000))
    commit("alerts")
    return {"updated": len(set(ids))}


@soc.post("/alerts/<int:aid>/escalate")
def escalate(aid):
    a = db.get_or_404(Alert, aid, with_for_update=True)
    if a.incident_id:
        return {"id": a.incident_id}
    data = body()
    i = Incident(
        title=string(data, "title", 180, True) or a.title,
        category=a.action,
        description=string(data, "description", 4000, True)
        or f"Investigate {a.action} on {a.entity}",
        priority="P" + str(SEVERITIES.index(a.severity) + 1),
        assignee=a.assignee,
        severity=a.severity,
    )
    db.session.add(i)
    db.session.flush()
    a.incident_id = i.id
    a.status = "Escalated"
    a.acknowledged = a.acknowledged or now()
    log(i, "Escalation", f"Opened from alert #{aid}")
    commit("incidents")
    return {"id": i.id}, 201


@soc.get("/incidents")
def incidents():
    return page(filtered(Incident))


def case_view(i):
    related_alerts = Alert.query.filter_by(incident_id=i.id).all()
    ids = [a.id for a in related_alerts]
    history = Activity.query.filter(
        or_(Activity.incident_id == i.id, Activity.alert_id.in_(ids))
    ).order_by(Activity.created)
    mapping = {}
    for aid, eid in db.session.execute(select(links).where(links.c.alert_id.in_(ids))):
        mapping.setdefault(eid, []).append(aid)
    return dict(
        **row(i),
        alerts=[row(a) for a in related_alerts],
        events=[dict(**row(e, "raw"), alerts=mapping[e.id]) for e in related(ids)],
        evidence=[row(e) for e in Evidence.query.filter_by(incident_id=i.id)],
        history=[row(h) for h in history],
    )


@soc.get("/incidents/<int:iid>")
def incident(iid):
    return case_view(db.get_or_404(Incident, iid))


@soc.patch("/incidents/<int:iid>")
def investigate(iid):
    require("SOC Manager", "Tier 2 Analyst")
    i = db.get_or_404(Incident, iid, with_for_update=True)
    data = body()
    if i.merged_into:
        abort(409)
    if i.status == "Closed" and data.get("status") != "Investigating":
        abort(409, "Reopen with justification first")
    if "note" in data:
        log(i, "Note", string(data, "note", 4000))
    if "assignee" in data:
        i.assignee = assignee(data)
        log(i, "Assignment", i.assignee or "Unassigned")
    if "severity" in data:
        if data["severity"] not in SEVERITIES:
            abort(400)
        i.severity = data["severity"]
        i.priority = "P" + str(SEVERITIES.index(i.severity) + 1)
        log(i, "Severity", i.severity)
    if "checklist" in data:
        checks = data["checklist"]
        if (
            not isinstance(checks, list)
            or len(checks) > 10
            or any(
                x not in ["Evidence reviewed", "Scope confirmed", "Recovery verified"]
                for x in checks
            )
        ):
            abort(400)
        i.checklist = checks
        log(i, "Checklist", ", ".join(checks) or "Cleared")
    if data.get("status") == "Closed" or "merge" in data:
        from .operations import Execution

        if Execution.query.filter(
            Execution.incident_id.in_(
                [iid, data.get("merge") if type(data.get("merge")) == int else iid]
            ),
            Execution.state == "Pending",
        ).first():
            abort(409, "Review pending response requests before closure or merge")
    if "status" in data:
        status = data["status"]
        if i.status == "Closed":
            log(i, "Reopened", string(data, "reason", 2000))
            i.closed = i.resolution = None
            i.checklist = []
            Alert.query.filter_by(incident_id=i.id).update({"status": "Escalated"})
        elif status != STAGES[STAGES.index(i.status) + 1]:
            abort(409, "Advance one stage at a time")
        if status == "Closed":
            if "Evidence reviewed" not in i.checklist:
                abort(409, "Review the evidence first")
            i.resolution = string(data, "resolution", 4000)
            i.closed = now()
            Alert.query.filter_by(incident_id=i.id).update({"status": "Resolved"})
            log(i, "Resolution", i.resolution)
        i.status = status
        log(i, "Stage", status)
    if "merge" in data:
        require("SOC Manager")
        if type(data["merge"]) != int or len(data) != 1 or i.status == "Closed":
            abort(400)
        other = db.get_or_404(Incident, data["merge"], with_for_update=True)
        if other.id == i.id or other.status in ("Closed", "Merged"):
            abort(409)
        other.status = "Merged"
        other.merged_into = i.id
        Alert.query.filter_by(incident_id=other.id).update({"incident_id": i.id})
        log(other, "Merged", f"Into incident #{i.id}")
        log(
            i,
            "Merged",
            f"Alerts from #{other.id}. Original notes and evidence retained there.",
        )
    commit("incidents")
    return row(i)


@soc.post("/incidents/<int:iid>/evidence")
def attach(iid):
    require("SOC Manager", "Tier 2 Analyst")
    i = db.get_or_404(Incident, iid)
    file = request.files.get("file")
    if not file or i.status in ("Closed", "Merged"):
        abort(400)
    name = secure_filename(file.filename)[:160]
    if not name.lower().endswith((".txt", ".csv", ".json", ".log")):
        abort(415, "UTF-8 text, CSV, JSON or log files only")
    content = file.read()
    if not content or b"\0" in content:
        abort(400)
    try:
        content.decode()
        if name.lower().endswith(".json"):
            json.loads(content)
    except (ValueError, RecursionError):
        abort(400)
    e = Evidence(
        incident_id=iid,
        name=name,
        content=content,
        actor=g.actor.username,
        sha256=hashlib.sha256(content).hexdigest(),
    )
    db.session.add(e)
    log(i, "Evidence", name + " · " + e.sha256)
    commit("incidents")
    return row(e), 201


@soc.get("/evidence/<int:eid>")
def download(eid):
    require("SOC Manager", "Tier 2 Analyst")
    e = db.get_or_404(Evidence, eid)
    return Response(
        e.content,
        mimetype="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{e.name}.txt"'},
    )
