"""Replay synthetic observations through the normal event pipeline."""

from datetime import timedelta
from pathlib import Path
from flask import current_app, abort
from sqlalchemy import delete
from app import db
from . import soc, require, body
from .accounts import now
from .models import (
    Activity,
    Source,
    Event,
    Alert,
    Incident,
    Evidence,
    Revision,
    Reject,
    links,
    stamp,
)
from .security import Exposure, Indicator, inspect_mail
from .engine import DEFAULTS, process
from .operations import Execution, Receipt, Ticket
from .telemetry import commit, internal_source

SCENARIOS = {
    "A": (
        "Suspicious authentication",
        "auth.failure",
        "idp-01",
        "Compare repeated failures with the successful sign-in. Verify the source with the account owner.",
    ),
    "B": (
        "Phishing investigation",
        "mail.suspicious",
        "mail-review",
        "Compare From and Reply-To. Inspect the defanged domain and authentication findings.",
    ),
    "C": (
        "Possible ransomware behavior",
        "file.encrypted",
        "finance-04",
        "Review the burst of synthetic file encryption records. Confirm scope before inferring impact.",
    ),
    "D": (
        "Honeypot interaction",
        "deception.touch",
        "decoy-02",
        "Trace the recorded interaction to its sensor and check the local indicator source.",
    ),
    "E": (
        "Endpoint connectivity failure",
        "endpoint.offline",
        "branch-07",
        "Compare the last heartbeat and the recorded loss of connectivity. Check scheduled maintenance.",
    ),
    "F": (
        "Vulnerability remediation",
        "exposure.reported",
        "billing-03",
        "Review the scanner finding under Vulnerabilities. Document remediation in the training record.",
    ),
}


def fixtures(key):
    _, action, host, _ = SCENARIOS[key]
    ip = "192.0.2." + str(ord(key) - 54)
    baseline = dict(
        host=host,
        src=ip,
        user="analyst.lab",
        action="auth.success",
        outcome="success",
        severity="Info",
    )
    if key == "E":
        baseline.update(
            action="heartbeat",
            details=dict(os="Windows lab", agent="2.0", cpu="18", ram="40", disk="53"),
        )
    records = [
        baseline,
        dict(host=host, src=ip, action="service.ready", severity="Info"),
    ]
    for i in range(DEFAULTS[action]["threshold"]):
        e = dict(
            host=host, action=action, src=ip, severity=DEFAULTS[action]["severity"]
        )
        if key == "A":
            e.update(user="analyst.lab", outcome="failure")
        if key == "B":
            e = inspect_mail(
                b"From: accounts@example.org\nReply-To: verify@example.net\nAuthentication-Results: lab; dmarc=fail\nSubject: Account review\n\nUrgent: verify https://review.example.net/account"
            )
        if key == "C":
            e.update(process="synthetic-record", details=dict(file=f"ledger_{i}.txt"))
        if key == "D":
            e.update(details={"sensor": "training honeypot"})
        if key == "F":
            e.update(
                details=dict(
                    cve="LAB-006",
                    software="Training ledger",
                    version="1.0",
                    sensor="Lab inventory fixture",
                )
            )
        records.append(e)
    return records


def check_lab():
    if not current_app.config["DEMO"]:
        abort(403)
    path = Path(current_app.instance_path) / "demo.db"
    if not current_app.testing and (
        path.is_symlink() or db.engine.url.database != str(path)
    ):
        abort(403)


@soc.get("/demo-lab")
def scenarios():
    check_lab()
    result = []
    for key, (title, action, host, explanation) in SCENARIOS.items():
        src = Source.query.filter_by(name="@scenario-" + key).first()
        alerts = (
            Alert.query.filter_by(source_id=src.id, action=action).all() if src else []
        )
        result.append(
            dict(
                key=key,
                title=title,
                action=action,
                host=host,
                explanation=explanation,
                expected=DEFAULTS[action],
                total=len(fixtures(key)),
                progress=src.accepted if src else 0,
                alerts=[a.id for a in alerts],
                incident=alerts[0].incident_id if alerts else None,
            )
        )
    return result


@soc.post("/demo-lab/<key>")
def step(key):
    check_lab()
    require("SOC Manager", "Tier 2 Analyst")
    if key not in SCENARIOS:
        abort(404)
    src = internal_source(
        "scenario-" + key,
        {"D": "deception", "E": "endpoint", "B": "mail"}.get(key, "replay"),
    )
    records = fixtures(key)
    idx = body().get("step")
    if type(idx) != int or not 0 <= idx < len(records):
        abort(400)
    if idx != src.accepted:
        abort(409, "Replay advanced elsewhere. Refresh the lab.")
    anchor = Event.query.filter_by(source_id=src.id).order_by(Event.id).first()
    base = (
        anchor.observed
        if anchor
        else now()
        - timedelta(
            minutes={"A": 1170, "B": 962, "C": 645, "D": 314, "E": 145, "F": 2}[key]
        )
    )
    record = records[idx]
    record.update(
        event_id=f"{key}-{idx}", timestamp=stamp(base + timedelta(seconds=idx * 5))
    )
    if (
        key == "D"
        and idx == 2
        and not Indicator.query.filter_by(value=record["src"]).first()
    ):
        db.session.add(
            Indicator(
                value=record["src"],
                kind="IP",
                source="Scenario D · synthetic watchlist",
                classification="Malicious",
                confidence=100,
            )
        )
    result = process(src, [record], "demo")
    if result["accepted"] != 1:
        abort(409, "Fixture was not accepted")
    if key == "E":
        src.last_seen = base
    commit("events")
    return result


@soc.delete("/demo-lab")
def reset():
    check_lab()
    require()
    if body().get("confirm") != "RESET DEMO":
        abort(400)
    if (
        Event.query.filter(Event.provenance != "demo").first()
        or Source.query.filter(~Source.name.startswith("@")).first()
        or Ticket.query.first()
    ):
        abort(409, "Storage contains non-lab records")
    for table in (
        Receipt,
        Execution,
        Evidence,
        Activity,
        links,
        Exposure,
        Alert,
        Incident,
        Reject,
        Event,
        Source,
        Indicator,
        Revision,
    ):
        db.session.execute(delete(table))
    commit("reset")
    return {"reset": True}
