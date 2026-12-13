"""Generate the v1 route inventory and core request schemas directly from Flask."""

import json
from pathlib import Path
import re
from app import create_app

PUBLIC = {
    "environment",
    "api.login",
    "api.register",
    "accept",
    "intake",
    "track",
    "request_access",
}
FIELDS = {
    "api.login": "username password",
    "api.login_mfa": "code",
    "api.verify": "code",
    "accept": "code password",
    "invite": "email role",
    "request_access": "email",
    "approve_access": "role",
    "finding": "reason",
    "attach": "file",
    "source_key": "name kind",
    "plan": "target incident_id confirm",
    "approve": "target confirm approve",
    "triage": "ids",
    "record_exposure": "cve host version software source",
    "step": "step",
    "edit_rule": "window threshold severity enabled version",
    "intake": "subject email category description",
    "track": "reference code",
    "add_ioc": "value kind source classification confidence",
    "reset": "confirm",
}


def payload(name, verb):
    required = (
        FIELDS.get(name, "").split() if (name, verb) != ("source_key", "patch") else []
    )
    schema = {"type": "object"}
    if required:
        schema.update(required=required, properties={})
        for k in required:
            t = (
                "integer"
                if k in ("step", "threshold", "window", "confidence", "incident_id")
                or (k == "version" and name == "edit_rule")
                else "string"
            )
            if k in ("confirm", "approve", "enabled") and name != "reset":
                t = "boolean"
            schema["properties"][k] = {"type": t}
        if name == "triage":
            schema["properties"]["ids"] = {
                "type": "array",
                "items": {"type": "integer"},
            }
    if name in ("upload", "ingest"):
        event = {"$ref": "#/components/schemas/Event"}
        array = {"type": "array", "items": event, "minItems": 1}
        schema = array if name == "upload" else {"oneOf": [event, array]}
    content = {"application/json": {"schema": schema}}
    if name in ("upload", "phishing", "attach"):
        content["multipart/form-data"] = {
            "schema": {
                "type": "object",
                "required": ["file"],
                "properties": {"file": {"type": "string", "format": "binary"}},
            }
        }
    if name == "attach":
        del content["application/json"]
    return {
        "content": content,
        "required": bool(required) or name in ("ingest", "upload", "phishing"),
    }


def generate():
    paths = {}
    for rule in create_app("testing").url_map.iter_rules():
        if not rule.rule.startswith("/api/v1/"):
            continue
        path = re.sub(r"<(?:int:)?(\w+)>", r"{\1}", rule.rule)
        name = rule.endpoint.removeprefix("soc.")
        parameters = [
            {
                "in": "path",
                "name": key,
                "required": True,
                "schema": {"type": "integer" if prefix else "string"},
            }
            for prefix, key in re.findall(r"<(int:)?(\w+)>", rule.rule)
        ]
        for method in sorted(rule.methods - {"HEAD", "OPTIONS"}):
            verb = method.lower()
            success = (
                "201"
                if name
                in {
                    "invite",
                    "approve_access",
                    "ingest",
                    "upload",
                    "intake",
                    "attach",
                    "add_ioc",
                }
                else "200"
            )
            if name == "request_access":
                success = "202"
            op = {
                "summary": name.replace("_", " "),
                "parameters": parameters,
                "responses": {
                    success: {"description": "Success"},
                    "default": {
                        "description": "See API_REFERENCE.md for response fields and errors"
                    },
                },
            }
            if name in ("escalate", "plan", "finding"):
                op["responses"]["201"] = {"description": "Created"}
            if name == "api.register":
                op["responses"] = {
                    "403": {"description": "Public registration disabled"}
                }
            if name in PUBLIC:
                op["security"] = []
            if name == "ingest":
                op["security"] = [{"SourceKey": []}]
            if verb in ("post", "patch", "put") or name == "reset":
                op["requestBody"] = payload(name, verb)
            if name in (
                "events",
                "incidents",
                "alerts",
                "audit",
                "intel",
                "quarantine",
                "tickets",
                "vulnerabilities",
                "playbooks",
            ):
                parameters.extend(
                    {
                        "in": "query",
                        "name": k,
                        "schema": {"type": "integer", "minimum": 1},
                    }
                    for k in ["page", "size"]
                )
            paths.setdefault(path, {})[verb] = op
    return {
        "openapi": "3.0.3",
        "info": {"title": "HEIMDALL SOC", "version": "2.0.0"},
        "paths": paths,
        "security": [{"Bearer": []}],
        "components": {
            "securitySchemes": {
                "Bearer": {"type": "http", "scheme": "bearer"},
                "SourceKey": {"type": "apiKey", "in": "header", "name": "X-Source-Key"},
            },
            "schemas": {
                "Event": {
                    "type": "object",
                    "required": ["action"],
                    "properties": {
                        "action": {"type": "string", "pattern": "^[a-z0-9_.-]+$"},
                        "timestamp": {"type": "string", "format": "date-time"},
                        "details": {"type": "object"},
                        **{
                            k: {"type": "string"}
                            for k in "event_id src dst host user outcome category process indicator severity".split()
                        },
                    },
                }
            },
        },
    }


if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "docs" / "openapi.json"
    path.write_text(
        json.dumps(generate(), indent=2, sort_keys=True) + "\n", encoding="utf8"
    )
