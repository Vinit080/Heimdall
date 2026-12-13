"""Repeatable in-process API measurements on disposable SQLite. No external services."""

import os
import json
import time
import math
import platform
import tempfile
import secrets
from pathlib import Path
import psutil
from flask_migrate import upgrade
from app import create_app, db, bcrypt
from app.models.user import User
from app.soc.security import Indicator
from app.soc.models import Event, Alert


def p95(values):
    return round(1000 * sorted(values)[math.ceil(len(values) * 0.95) - 1], 2)


def dataset():
    expected = {
        "auth.failure": 5,
        "mail.suspicious": 1,
        "file.encrypted": 4,
        "deception.touch": 1,
        "endpoint.offline": 1,
        "exposure.reported": 1,
        "privilege.changed": 1,
        "account.anomaly": 1,
        "process.flagged": 1,
        "file.modified": 10,
        "network.unusual": 1,
        "monitor.disabled": 1,
        "mail.review": 1,
        "ioc.match": 1,
    }
    for i, (action, threshold) in enumerate(expected.items()):
        for positive in [False, True]:
            n = threshold if positive else max(1, threshold - 1)
            rows = [
                dict(
                    event_id=f"{i}-{int(positive)}-{j}",
                    action=action if positive or threshold > 1 else "service.ready",
                    host=f"lab-{i}-{int(positive)}",
                    src=f"192.0.2.{1 + 2 * i + int(positive)}",
                    timestamp=f"2026-01-01T00:00:{j:02}Z",
                )
                for j in range(n)
            ]
            if action == "ioc.match":
                rows[0].update(
                    action="network.observed",
                    indicator="watch.example" if positive else "other.example",
                )
            yield positive, action, rows


def run(app):
    client = app.test_client()
    password = secrets.token_urlsafe(24)
    with app.app_context():
        upgrade()
        db.session.add(
            Indicator(
                value="watch.example",
                kind="Domain",
                classification="Malicious",
                source="evaluation",
                confidence=90,
            )
        )
        db.session.add(
            User(
                username="eval",
                email="eval@example.org",
                role="Admin",
                password_hash=bcrypt.generate_password_hash(password).decode(),
            )
        )
        db.session.commit()
    token = client.post(
        "/api/auth/login", json=dict(username="eval", password=password)
    ).json["access_token"]
    auth = {"Authorization": "Bearer " + token}
    key = client.post(
        "/api/v1/sources", headers=auth, json=dict(name="test", kind="webhook")
    ).json["key"]

    def send(batch):
        result = client.post(
            "/api/v1/ingest", headers={"X-Source-Key": key}, json=batch
        )
        if result.status_code == 429:
            time.sleep(61)
            return send(batch)
        assert result.status_code == 201 and result.json["accepted"] == len(batch), (
            result.json
        )
        return result.json["alerts"]

    tp = fp = tn = fn = 0
    detection = []
    for label, action, batch in dataset():
        start = time.perf_counter()
        ids = send(batch)
        duration = time.perf_counter() - start
        with app.app_context():
            predicted = any(db.session.get(Alert, i).action == action for i in ids)
        if label:
            detection.append(duration)
            tp += int(predicted)
            fn += int(not predicted)
        else:
            fp += int(predicted)
            tn += int(not predicted)
    proc = psutil.Process()
    rss = []
    cpu = time.process_time()
    start = time.perf_counter()
    for i in range(200):
        send(
            [
                {
                    "event_id": str(i * 500 + j),
                    "action": "service.ready",
                    "host": "node-" + str(j % 20),
                    "timestamp": "2026-01-01T00:00:00Z",
                }
                for j in range(500)
            ]
        )
        rss.append(proc.memory_info().rss)
    duration = time.perf_counter() - start
    cpu = time.process_time() - cpu
    with app.app_context():
        count = Event.query.count()
    paths = [
        "events",
        "events?host=node-3",
        "alerts",
        "incidents",
        "overview?hours=87600",
    ]
    stats = {}
    for path in paths:
        times = []
        for _ in range(20):
            start = time.perf_counter()
            response = client.get("/api/v1/" + path, headers=auth)
            assert response.status_code == 200
            times.append(time.perf_counter() - start)
        stats[path] = p95(times)
    print(
        json.dumps(
            dict(
                python=platform.python_version(),
                os=platform.system(),
                stored=count,
                TP=tp,
                TN=tn,
                FP=fp,
                FN=fn,
                precision=tp / (tp + fp),
                recall=tp / (tp + fn),
                fpr=fp / (fp + tn),
                batch_p95_ms=p95(detection),
                ingest_eps=round(100000 / duration, 2),
                wall_seconds=round(duration, 3),
                cpu_seconds=round(cpu, 3),
                sampled_peak_MiB=round(max(rss) / 2**20, 2),
                p95_ms=stats,
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        os.environ["SOC_DEV_URL"] = "sqlite:///" + str(Path(folder) / "eval.db")
        app = create_app("development")
        try:
            run(app)
        finally:
            with app.app_context():
                db.engine.dispose()
