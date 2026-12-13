from flask import abort, g
from app import db
from . import soc, require, string, body
from .models import Alert, Event, Incident, links
from .investigation import log
from .telemetry import commit
from .accounts import now


@soc.post("/events/<int:eid>/finding")
def finding(eid):
    """An analyst finding always references a stored event and recorded reasoning."""
    require("SOC Manager", "Tier 2 Analyst")
    event = db.get_or_404(Event, eid, with_for_update=True)
    data = body()
    reason = string(data, "reason", 1000)
    iid = data.get("incident_id")
    if iid is not None:
        if type(iid) != int:
            abort(400)
        i = db.get_or_404(Incident, iid, with_for_update=True)
        if i.status in ("Closed", "Merged"):
            abort(409)
    old = (
        Alert.query.join(links)
        .filter(
            links.c.event_id == eid,
            Alert.action == "analyst.finding",
            Alert.incident_id == iid,
        )
        .first()
    )
    if old:
        return {"id": old.id}
    rule = dict(
        action="analyst.finding", version=1, reason=reason, actor=g.actor.username
    )
    a = Alert(
        action="analyst.finding",
        title="Analyst finding on EV-" + str(eid),
        severity=event.severity,
        count=1,
        rule=rule,
        source_id=event.source_id,
        host=event.host,
        entity=event.entity,
        first=event.observed,
        last=event.observed,
        incident_id=iid,
        status="Escalated" if iid else "New",
        acknowledged=now() if iid else None,
    )
    db.session.add(a)
    db.session.flush()
    db.session.execute(links.insert().values(event_id=eid, alert_id=a.id))
    log(a, "Finding", reason)
    commit("alerts")
    return {"id": a.id}, 201
