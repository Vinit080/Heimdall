import csv
import io
import json
import textwrap
from flask import Response, current_app, request, g, abort
from reportlab.pdfgen.canvas import Canvas
from app import db
from . import soc
from .accounts import now
from .models import row, stamp, Event, Alert, Incident, Source
from .operations import Execution
from .security import Exposure, Indicator, matrix
from .investigation import case_view
from .telemetry import filtered, list_rules, overview, health


def cell(value):
    s = (
        json.dumps(value, ensure_ascii=False, default=str)
        if isinstance(value, (dict, list))
        else str(value if value is not None else "")
    )
    return (
        "'" + s
        if s.lstrip().startswith(("=", "+", "-", "@"))
        or s.startswith(("\r", "\t", "\n"))
        else s
    )


def export_pdf(meta, records):
    buffer = io.BytesIO()
    pdf = Canvas(buffer, pagesize=(595, 842))
    pdf.setTitle("HEIMDALL / " + meta["report"])

    def header():
        pdf.setFillColorRGB(0.04, 0.10, 0.16)
        pdf.rect(0, 762, 595, 80, stroke=0, fill=1)
        pdf.setFillColorRGB(0.30, 0.86, 0.77)
        pdf.setFont("Helvetica-Bold", 14)
        pdf.drawString(
            36,
            805,
            "HEIMDALL   /   "
            + meta["report"].upper()
            + "   /   "
            + meta["environment"],
        )
        pdf.setFillColorRGB(1, 1, 1)
        pdf.setFont("Helvetica", 9)
        pdf.drawString(
            36, 781, meta["generated"] + "    Analyst  " + meta["analyst"][:50]
        )
        pdf.drawRightString(559, 781, "Page " + str(pdf.getPageNumber()))
        return 738

    y = header()
    for idx, record in enumerate(records or [{"Result": "No matching records"}]):
        for key, val in record.items():
            lines = textwrap.wrap(cell(val), 82) or ["-"]
            for n, line in enumerate(lines):
                if y < 42:
                    pdf.showPage()
                    y = header()
                if not n:
                    pdf.setFillColorRGB(0.08, 0.38, 0.40)
                    pdf.setFont("Helvetica-Bold", 9)
                    pdf.drawString(36, y, key.replace("_", " ")[:22].title())
                pdf.setFillColorRGB(0.04, 0.10, 0.16)
                pdf.setFont("Courier", 8.3)
                pdf.drawString(150, y, line)
                y -= 12
        pdf.setStrokeColorRGB(0.75, 0.8, 0.85)
        pdf.line(36, y, 559, y)
        y -= 18
    pdf.save()
    return buffer.getvalue()


@soc.get("/reports/<kind>")
@soc.get("/reports/incidents/<int:iid>", defaults={"kind": "incidents"})
def report(kind, iid=None):
    fmt = request.args.get("format", "json")
    if fmt not in ("csv", "pdf", "json"):
        abort(400)
    if g.actor.role == "Auditor" and kind not in (
        "incidents",
        "summary",
        "rules",
        "attack-matrix",
        "playbooks",
    ):
        abort(403)
    if iid:
        detail = case_view(db.get_or_404(Incident, iid))
        records = [{k: v for k, v in detail.items() if not isinstance(v, list)}]
        for section in ("checklist", "alerts", "events", "history", "evidence"):
            for item in detail[section]:
                records.append(
                    {
                        "section": section,
                        **(item if isinstance(item, dict) else {"item": item}),
                    }
                )
        kind = f"incident-{iid}"
    elif kind in (
        "events",
        "alerts",
        "incidents",
        "vulnerabilities",
        "playbooks",
        "intelligence",
    ):
        model = {
            "events": Event,
            "alerts": Alert,
            "incidents": Incident,
            "vulnerabilities": Exposure,
            "playbooks": Execution,
            "intelligence": Indicator,
        }[kind]
        records = [row(r, "raw") for r in filtered(model).limit(2001)]
    elif kind == "summary":
        summary = overview()
        records = [
            {
                k: v
                for k, v in summary.items()
                if k not in ("queue", "recent", "timeline")
            }
        ]
    elif kind == "rules":
        records = list_rules()
    elif kind == "attack-matrix":
        records = matrix()
    elif kind == "endpoints":
        records = [
            dict(**row(s), status=health(s))
            for s in Source.query.filter_by(kind="endpoint")
        ]
    else:
        abort(404)
    if len(records) > 2000 or (fmt == "pdf" and len(records) > 750):
        abort(400, "Narrow report selection (750 rows for PDF, 2000 for data exports)")
    meta = dict(
        report=kind,
        environment="DEMO" if current_app.config["DEMO"] else "OPERATIONS",
        generated=stamp(now()),
        analyst=g.actor.username,
        filters=dict(request.args),
    )
    if fmt == "csv":
        buffer = io.StringIO()
        headers = list(dict.fromkeys(k for r in [meta, *records] for k in r))
        writer = csv.DictWriter(buffer, fieldnames=headers)
        writer.writeheader()
        for r in records or [{}]:
            writer.writerow({k: cell(v) for k, v in {**meta, **r}.items()})
        output = buffer.getvalue()
    elif fmt == "pdf":
        output = export_pdf(meta, records)
    else:
        output = json.dumps(
            {**meta, "records": records}, ensure_ascii=False, default=str
        )
    return Response(
        output,
        mimetype={
            "pdf": "application/pdf",
            "csv": "text/csv",
            "json": "application/json",
        }[fmt],
        headers={
            "Content-Disposition": f'attachment; filename="heimdall-{kind}.{fmt}"'
        },
    )
