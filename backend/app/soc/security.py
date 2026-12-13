"""Local-only enrichment. No submitted URL, message or file leaves this process."""

from email import policy
from email.parser import BytesParser
from email.utils import parseaddr
from hashlib import sha256
import ipaddress
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from flask import abort, request
from sqlalchemy import func
from app import db
from . import soc, body, string, require
from .accounts import now
from .models import pk, created, row, Alert
from .telemetry import commit, internal_source, local_batch, page
from .engine import rules, parse_time
from .investigation import assignee

MATRIX = json.loads(Path(__file__).with_name("attack17.json").read_bytes())


class Indicator(db.Model):
    __tablename__ = "indicators"
    id = pk()
    value = db.Column(db.String(255), unique=True, nullable=False)
    kind = db.Column(db.String(20))
    source = db.Column(db.String(160))
    classification = db.Column(db.String(32))
    confidence = db.Column(db.Integer)
    created = created()
    expires = db.Column(db.DateTime)
    last_seen = db.Column(db.DateTime)


class Exposure(db.Model):
    __tablename__ = "exposures"
    id = pk()
    event_id = db.Column(db.ForeignKey("events.id"), unique=True, nullable=False)
    host = db.Column(db.String(160), index=True)
    cve = db.Column(db.String(64), index=True)
    software = db.Column(db.String(160))
    version = db.Column(db.String(64))
    source = db.Column(db.String(160))
    status = db.Column(db.String(32), default="Potential")
    assignee = db.Column(db.String(64))
    reason = db.Column(db.String(500))
    due = db.Column(db.DateTime)
    created = created()
    checked = db.Column(db.DateTime, default=now, onupdate=now)


def enrich(events):
    values = {v for e in events for v in (e.src, e.dst, e.indicator) if v}
    entries = (
        {i.value: i for i in Indicator.query.filter(Indicator.value.in_(values))}
        if values
        else {}
    )
    for e in events:
        if e.action == "exposure.reported" and e.host:
            m = e.details
            cve = m.get("cve", "")
            if re.fullmatch(r"(?:CVE-[0-9]{4}-[0-9]{4,}|LAB-[0-9]+)", cve):
                db.session.add(
                    Exposure(
                        event_id=e.id,
                        host=e.host,
                        cve=cve,
                        source=m.get("sensor", str(e.source_id))[:160],
                        software=m.get("software", "")[:160],
                        version=m.get("version", "")[:64],
                    )
                )
        for key in (e.src, e.dst, e.indicator):
            match = entries.get(key)
            if not match or (match.expires and match.expires <= now()):
                continue
            match.last_seen = max(match.last_seen or e.observed, e.observed)
            if match.classification == "Malicious":
                e.details = {**e.details, "match": row(match)}
                yield e
                break


@soc.get("/intelligence")
def intel():
    q = request.args.get("q", "").strip()[:255]
    return page(
        Indicator.query.filter(Indicator.value.icontains(q, autoescape=True)).order_by(
            Indicator.id.desc()
        )
    )


@soc.post("/intelligence")
def add_ioc():
    require("SOC Manager", "Tier 2 Analyst")
    data = body()
    value = string(data, "value", 255)
    kind = string(data, "kind")
    try:
        valid = False
        if kind == "IP":
            value = str(ipaddress.ip_address(value))
            valid = True
        elif kind == "URL":
            parsed = urlsplit(value)
            valid = (
                parsed.scheme in ("https", "http")
                and parsed.hostname
                and not parsed.username
            )
        elif kind == "Domain":
            valid = re.fullmatch(r"[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", value)
            value = value.lower()
        elif kind == "SHA-256":
            valid = re.fullmatch(r"[0-9a-fA-F]{64}", value)
            value = value.lower()
        elif kind == "Email":
            valid = re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value)
        expires = parse_time(data["expires"]) if data.get("expires") else None
    except (ValueError, OverflowError):
        abort(400)
    if (
        not valid
        or data.get("classification") not in ("Malicious", "Suspicious", "Unknown")
        or type(data.get("confidence")) != int
        or not 0 <= data["confidence"] <= 100
    ):
        abort(400, "Invalid indicator, classification or confidence")
    item = Indicator(
        value=value,
        kind=kind,
        source=string(data, "source"),
        classification=data["classification"],
        confidence=data["confidence"],
        expires=expires,
    )
    db.session.add(item)
    commit("intelligence")
    return row(item), 201


@soc.get("/attack-matrix")
def matrix():
    technique = Alert.rule["technique"].as_string()
    counts = dict(db.session.query(technique, func.count()).group_by(technique).all())
    mapped = {
        r["technique"]: r for r in rules().values() if r["technique"] and r["enabled"]
    }
    return [
        dict(**meta, id=key, observed=counts.get(key, 0), rule=mapped.get(key))
        for key, meta in MATRIX.items()
    ]


@soc.get("/vulnerabilities")
def vulnerabilities():
    q = Exposure.query
    if request.args.get("host"):
        q = q.filter_by(host=request.args["host"])
    return page(q.order_by(Exposure.id.desc()))


@soc.post("/vulnerabilities")
def record_exposure():
    require("SOC Manager", "Tier 2 Analyst")
    data = body()
    cve = string(data, "cve", 64).upper()
    if not re.fullmatch(r"CVE-[0-9]{4}-[0-9]{4,}", cve):
        abort(400, "Invalid CVE reference")
    result = local_batch(
        internal_source("scan-import"),
        [
            dict(
                action="exposure.reported",
                host=string(data, "host"),
                severity="Medium",
                details=dict(
                    cve=cve,
                    software=string(data, "software"),
                    version=string(data, "version", 64),
                    sensor=string(data, "source"),
                ),
            )
        ],
    )
    commit("events")
    return result


@soc.patch("/vulnerabilities/<int:vid>")
def disposition(vid):
    require("SOC Manager", "Tier 2 Analyst")
    data = body()
    v = db.get_or_404(Exposure, vid)
    if "assignee" in data:
        v.assignee = assignee(data)
    if "status" in data:
        if data["status"] not in (
            "Potential",
            "Confirmed",
            "Remediated",
            "Risk accepted",
            "False positive",
        ):
            abort(400)
        if data["status"] == "Risk accepted":
            require("SOC Manager")
        v.status = data["status"]
        v.reason = string(data, "reason", 500)
    if data.get("due"):
        try:
            v.due = parse_time(data["due"])
        except (ValueError, OverflowError):
            abort(400)
    commit("vulnerabilities")
    return row(v)


def inspect_mail(content):
    message = BytesParser(policy=policy.default).parsebytes(content)
    sender = parseaddr(str(message.get("From", "")))[1]
    reply = parseaddr(str(message.get("Reply-To", "")))[1]
    auth = " ".join(str(x) for x in message.get_all("Authentication-Results", []))
    verdicts = {}
    for method in ("spf", "dkim", "dmarc"):
        match = re.search(
            r"\b" + method + r"=(pass|fail|softfail|neutral|none)\b", auth, re.I
        )
        verdicts[method] = match[1].lower() if match else "unknown"
    files = []
    texts = []
    for n, part in enumerate(message.walk()):
        if n > 80:
            abort(400, "Too many MIME parts")
        raw = part.get_payload(decode=True) or b""
        if part.get_filename() or part.get_content_disposition() == "attachment":
            files.append(
                {
                    "name": str(part.get_filename())[:100],
                    "size": len(raw),
                    "sha256": sha256(raw).hexdigest(),
                }
            )
        elif part.get_content_type() in ("text/plain", "text/html"):
            texts.append(raw.decode("utf8", "replace"))
    text = " ".join(texts)
    links = re.findall(r'https?://[^\s<>"]+', text, re.I)[:15]
    hosts = sorted(
        {urlsplit(link).hostname for link in links if urlsplit(link).hostname}
    )
    reasons = []
    if sender and reply and sender.lower() != reply.lower():
        reasons.append("Reply-To differs from From")
    if "fail" in verdicts.values():
        reasons.append("Reported authentication failure")
    if links and re.search(
        r"\b(urgent|password|login|verify|payment)\b",
        text + " " + str(message.get("Subject", "")),
        re.I,
    ):
        reasons.append("Link with urgency, payment or credential language")
    safe_links = []
    for link in links:
        parts = urlsplit(link)
        if parts.hostname:
            safe_links.append(
                parts.scheme.replace("http", "hxxp")
                + "://"
                + parts.hostname.replace(".", "[.]")
                + ("/…" if parts.path else "")
            )
    return dict(
        action=("mail.suspicious" if links else "mail.review")
        if reasons
        else "mail.inspected",
        host="mail-review",
        event_id=sha256(content).hexdigest(),
        severity="High" if reasons else "Info",
        indicator=(hosts[0] if hosts else sender)[:255],
        details={
            "sender": sender[:255],
            "reply": reply[:255],
            "authentication": json.dumps(verdicts),
            "attachments": json.dumps(files[:8])[:2000],
            "urls": ", ".join(safe_links)[:2000],
            "sha256": sha256(content).hexdigest(),
            "reason": "; ".join(reasons) or "No configured signal. Safety unknown.",
        },
    )


@soc.post("/phishing")
def phishing():
    if request.is_json:
        raw = string(body(), "message", 250000).encode()
    else:
        file = request.files.get("file")
        if not file or not file.filename.lower().endswith(".eml"):
            abort(415)
        raw = file.read()
    if not raw or b"\0" in raw:
        abort(400)
    try:
        record = inspect_mail(raw)
    except (ValueError, IndexError, RecursionError, UnicodeError):
        abort(400, "Invalid message")
    src = internal_source("mail", "mail")
    result = local_batch(src, [record])
    if result["rejected"]:
        abort(400)
    commit("events")
    return dict(**result, analysis=record)
