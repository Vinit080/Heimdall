"""Foreground, outbound-only sensor. Sends only explicitly selected metadata."""

import argparse
import os
import platform
import socket
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

import psutil
import requests


def collect(host, watch, processes, previous):
    metrics = dict(
        cpu=psutil.cpu_percent(),
        ram=psutil.virtual_memory().percent,
        disk=psutil.disk_usage(Path.home().anchor).percent,
        os=platform.system(),
        agent="2.0",
    )

    def event(action, **kwargs):
        return dict(
            event_id=uuid.uuid4().hex,
            action=action,
            host=host,
            timestamp=datetime.now(timezone.utc).isoformat(),
            **kwargs,
        )

    batch = [event("heartbeat", details={k: str(v) for k, v in metrics.items()})]
    if watch:
        for index, p in enumerate(watch.iterdir()):
            if index >= 500:
                break
            if p.is_file() and not p.is_symlink():
                modified = p.stat().st_mtime_ns
                if p in previous and previous[p] != modified:
                    batch.append(event("file.modified", details={"file": p.name}))
                previous[p] = modified
    if processes:
        for proc in psutil.process_iter(["name"]):
            if proc.info["name"] in processes:
                batch.append(event("process.observed", process=proc.info["name"]))
    return batch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", required=True)
    parser.add_argument("--hostname", default=socket.gethostname())
    parser.add_argument("--watch", type=Path)
    parser.add_argument("--process", action="append")
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    url = urlsplit(args.api)
    if (
        (
            url.scheme != "https"
            and not (
                url.scheme == "http" and url.hostname in ("127.0.0.1", "localhost")
            )
        )
        or url.username
        or url.query
        or url.fragment
    ):
        parser.error("Use an authorized HTTPS origin or loopback")
    headers = {"X-Source-Key": os.environ["HEIMDALL_SOURCE_KEY"]}
    previous = {}
    while True:
        records = collect(args.hostname, args.watch, args.process, previous)
        for start in range(0, len(records), 100):
            for attempt in range(4):
                try:
                    response = requests.post(
                        args.api.rstrip("/") + "/api/v1/ingest",
                        headers=headers,
                        json=records[start : start + 100],
                        timeout=10,
                        allow_redirects=False,
                    )
                    if response.status_code == 201 and not response.json()["rejected"]:
                        break
                    if response.status_code < 500 and response.status_code != 429:
                        raise SystemExit(
                            "Enrollment or event rejected. Check source configuration."
                        )
                except requests.RequestException:
                    pass
                if attempt == 3:
                    raise SystemExit("Delivery failed after retries")
                time.sleep(2**attempt)
        if args.once:
            break
        time.sleep(30)


if __name__ == "__main__":
    main()
