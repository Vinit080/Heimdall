"""Legacy inventory remains available to administrators. Collection uses /v1/ingest."""

from flask import abort
from app.api import bp
from app.models.agent import Agent
from app.utils.decorators import require_permission


@bp.post("/edr/telemetry")
def retired_telemetry():
    abort(410, "Enroll via /api/v1/sources and send to /api/v1/ingest")


@bp.get("/edr/agents")
@require_permission("edr:read")
def get_agents():
    return [a.to_dict() for a in Agent.query.limit(200)]


@bp.post("/edr/agents/<agent_id>/isolate")
@require_permission("edr:isolate")
def isolate_agent(agent_id):
    abort(410, "Remote actions retired")
