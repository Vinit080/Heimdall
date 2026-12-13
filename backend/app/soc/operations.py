import json
import os
import re
import secrets
import time
from flask import abort, request, g, current_app, Response, stream_with_context
from sqlalchemy import func
from app import db, limiter
from app.models.session import UserSession
from app.models.user import User
from flask_jwt_extended import get_jwt
from . import soc, require, body, string
from .accounts import digest, now
from .telemetry import page, commit
from .models import Alert, Incident, Activity, Change, pk, created, row
from .investigation import log, case_view
from .engine import DEFAULTS

PROCEDURES = {
    "auth.failure": "Verify the sign-in source and contact the account owner",
    "mail.suspicious": "Check sender alignment and request mail gateway review",
    "deception.touch": "Validate sensor context and compare source history",
    "file.encrypted": "Review file changes and verify backup integrity",
    "exposure.reported": "Verify installed version and assign remediation review",
    "endpoint.offline": "Confirm maintenance and request a connectivity check",
}


class Execution(db.Model):
    __tablename__ = "executions"
    id = pk()
    incident_id = db.Column(db.ForeignKey("incidents.id"), nullable=False, index=True)
    requested_by = db.Column(db.ForeignKey("users.id"), nullable=False)
    reviewed_by = db.Column(db.ForeignKey("users.id"))
    target = db.Column(db.String(200), nullable=False)
    action = db.Column(db.String(200))
    state = db.Column(db.String(32), default="Pending")
    created = created()
    reviewed = db.Column(db.DateTime)


class Ticket(db.Model):
    __tablename__ = "tickets"
    id = pk()
    secret = db.Column(db.String(64), nullable=False, unique=True)
    subject = db.Column(db.String(160))
    category = db.Column(db.String(64))
    description = db.Column(db.Text)
    email = db.Column(db.String(120))
    status = db.Column(db.String(32), default="Submitted")
    incident_id = db.Column(db.ForeignKey("incidents.id"))
    created = created()


class Receipt(db.Model):
    __tablename__ = "receipts"
    user_id = db.Column(db.ForeignKey("users.id"), primary_key=True)
    last_id = db.Column(db.Integer, default=0)


@soc.get("/playbooks")
def playbooks():
    q = Execution.query
    if request.args.get("incident_id"):
        if not request.args["incident_id"].isdigit():
            abort(400)
        q = q.filter_by(incident_id=int(request.args["incident_id"]))
    return {"procedures": PROCEDURES, **page(q.order_by(Execution.id.desc()))}


@soc.post("/playbooks")
def plan():
    require("SOC Manager", "Tier 2 Analyst")
    data = body()
    if type(data.get("incident_id")) != int or data.get("confirm") is not True:
        abort(400)
    incident = db.get_or_404(Incident, data["incident_id"], with_for_update=True)
    target = string(data, "target", 200)
    if (
        incident.status in ("Closed", "Merged")
        or not Alert.query.filter_by(incident_id=incident.id, entity=target).first()
    ):
        abort(409, "Choose an observed entity on an open incident")
    existing = (
        Execution.query.filter_by(incident_id=incident.id, target=target)
        .filter(Execution.state != "Rejected")
        .first()
    )
    if existing:
        return row(existing)
    action = PROCEDURES.get(
        incident.category, "Review evidence and assign analyst follow-up"
    )
    run = Execution(
        incident_id=incident.id, requested_by=g.uid, target=target, action=action
    )
    db.session.add(run)
    log(incident, "Approval requested", f"Dry run for {target} · {action}")
    commit("playbooks")
    return row(run), 201


@soc.patch("/playbooks/<int:pid>")
def approve(pid):
    require("SOC Manager")
    data = body()
    run = db.get_or_404(Execution, pid, with_for_update=True)
    if (
        data.get("confirm") is not True
        or data.get("target") != run.target
        or type(data.get("approve")) != bool
    ):
        abort(400)
    if run.state != "Pending":
        return row(run)
    if run.requested_by == g.uid and not current_app.config["DEMO"]:
        abort(403, "A different manager must review this request")
    incident = db.get_or_404(Incident, run.incident_id, with_for_update=True)
    if incident.status in ("Closed", "Merged"):
        abort(409, "Incident no longer open")
    state = "Simulated" if data["approve"] else "Rejected"
    if (
        Execution.query.filter_by(id=pid, state="Pending").update(
            dict(state=state, reviewed_by=g.uid, reviewed=now())
        )
        != 1
    ):
        abort(409)
    log(
        incident,
        "Response " + state.lower(),
        f"{run.target} · {run.action}. No infrastructure changed.",
    )
    if state == "Simulated":
        log(incident, "Checklist recommendation", run.action)
    commit("playbooks")
    return row(run)


@soc.post("/support/tickets")
@limiter.limit("5 per minute")
def intake():
    if current_app.config["DEMO"]:
        abort(403)
    data = body()
    email = string(data, "email", 120)
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        abort(400, "Invalid email")
    code = secrets.token_urlsafe(32)
    ticket = Ticket(
        secret=digest(code),
        subject=string(data, "subject"),
        email=email,
        category=string(data, "category", 64),
        description=string(data, "description", 4000),
    )
    db.session.add(ticket)
    commit("support")
    return {"reference": "HD-" + str(ticket.id), "code": code}, 201


@soc.post("/support/track")
@limiter.limit("10 per minute")
def track():
    data = body()
    t = Ticket.query.filter_by(secret=digest(string(data, "code"))).first()
    if not t or data.get("reference") != "HD-" + str(t.id):
        abort(404)
    if t.incident_id:
        linked = db.session.get(Incident, t.incident_id)
        if linked and linked.status == "Closed":
            return {"status": "Resolved"}
    return {"status": t.status}


@soc.get("/tickets")
def tickets():
    return page(Ticket.query.order_by(Ticket.id.desc()))


@soc.patch("/tickets/<int:tid>")
def convert(tid):
    t = db.get_or_404(Ticket, tid, with_for_update=True)
    if t.incident_id:
        return row(t)
    i = Incident(
        category="Support",
        title=t.subject,
        description=t.description,
        severity="Medium",
        priority="P3",
    )
    db.session.add(i)
    db.session.flush()
    t.incident_id = i.id
    t.status = "Escalated"
    log(i, "Intake", f"Analyst escalated HD-{t.id} · {t.category}")
    commit("incidents")
    return row(t)


@soc.route("/notifications", methods=["GET", "POST"])
def notifications():
    r = db.session.get(Receipt, g.uid)
    if request.method == "POST":
        value = body().get("last")
        if (
            type(value) != int
            or value < 0
            or value > (db.session.query(func.max(Activity.id)).scalar() or 0)
        ):
            abort(400)
        db.session.merge(Receipt(user_id=g.uid, last_id=value))
        db.session.commit()
        return {}
    q = Activity.query.filter(
        Activity.kind.in_(
            [
                "Detection",
                "Approval requested",
                "Assignment",
                "Escalation",
                "Response simulated",
                "Intake",
            ]
        )
    )
    last = r.last_id if r else 0
    return {
        "unread": q.filter(Activity.id > last).count(),
        "last": last,
        **page(q.order_by(Activity.id.desc())),
    }


@soc.get("/updates")
@limiter.limit("30 per minute")
def updates():
    """Short-lived cursor stream. No telemetry, identifiers or user data on the wire."""
    token = get_jwt()
    cursor = request.args.get("cursor", "0")
    if not cursor.isdigit() or len(cursor) > 16:
        abort(400)

    @stream_with_context
    def generate():
        previous = int(cursor)
        for _ in range(12):
            db.session.remove()
            if (
                time.time() >= token["exp"]
                or not UserSession.query.join(User)
                .filter(
                    UserSession.jti == token["jti"],
                    UserSession.is_active.is_(True),
                    User.active.is_(True),
                )
                .first()
            ):
                break
            current = db.session.query(func.max(Change.id)).scalar() or 0
            db.session.remove()
            if current != previous:
                yield f"data: {current}\n\n"
                previous = current
            else:
                yield ": connected\n\n"
            time.sleep(1)

    return Response(
        generate(), mimetype="text/event-stream", headers={"X-Accel-Buffering": "no"}
    )


@soc.post("/incidents/<int:iid>/brief")
@limiter.limit("10 per minute")
def brief(iid):
    require("SOC Manager", "Tier 2 Analyst")
    view = case_view(db.get_or_404(Incident, iid))
    # Model may only rank allowlisted steps. No raw telemetry or analyst text is forwarded.
    facts = [f"INC-{iid} · {view['status']} · {view['severity']}"]
    facts.extend(
        f"AL-{a['id']} · {a['action']} v{a['rule']['version']} · {a['count']} supporting event(s)"
        for a in view["alerts"]
    )
    facts.extend(
        f"EV-{e['id']} · {e['observed']} · {e['action']}" for e in view["events"][:20]
    )
    actions = [a["action"] for a in view["alerts"] if a["action"] in DEFAULTS]
    steps = list(
        dict.fromkeys(
            [PROCEDURES[a] for a in actions if a in PROCEDURES]
            + [
                "Review event provenance",
                "Document findings and remaining uncertainty",
                "Verify recovery with asset owner",
            ]
        )
    )
    source = "Local checklist"
    if os.getenv("SOC_OLLAMA_MODEL") and not current_app.config["DEMO"]:
        import requests

        try:
            with requests.Session() as session:
                session.trust_env = False
                response = session.post(
                    "http://127.0.0.1:11434/api/generate",
                    timeout=(1, 8),
                    allow_redirects=False,
                    json={
                        "model": os.environ["SOC_OLLAMA_MODEL"],
                        "format": "json",
                        "stream": False,
                        "prompt": "Rank these defensive review steps by zero-based index. Return JSON with order array. "
                        + json.dumps(dict(rule_ids=actions, steps=steps)),
                    },
                )
                order = json.loads(response.json()["response"])["order"]
                if (
                    isinstance(order, list)
                    and all(type(n) == int for n in order)
                    and sorted(order) == list(range(len(steps)))
                ):
                    steps = [steps[n] for n in order]
                    source = "Ollama-ranked checklist"
        except (requests.RequestException, TypeError, KeyError, ValueError):
            source = "Local checklist · model unavailable"
    return {
        "observed": facts,
        "unknown": "Intent and impact need independent confirmation.",
        "gaps": [
            name
            for name, missing in [
                ("No attachment", not view["evidence"]),
                (
                    "No analyst notes",
                    not any(h["kind"] == "Note" for h in view["history"]),
                ),
            ]
            if missing
        ],
        "recommendations": steps,
        "method": source,
    }
