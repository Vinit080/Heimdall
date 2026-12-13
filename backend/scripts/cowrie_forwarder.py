"""Import a locally authorized Cowrie JSONL file. Do not forward credentials or commands."""
import argparse
import hashlib
import json
import os
from urllib.parse import urlsplit
import requests


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("file")
    parser.add_argument("--api", required=True)
    args=parser.parse_args()
    dest=urlsplit(args.api)
    if dest.scheme!="https" and not (dest.scheme=="http" and dest.hostname in ("localhost","127.0.0.1")):
        parser.error("Use HTTPS or loopback")
    def send(batch):
        r=requests.post(args.api.rstrip("/")+"/api/v1/ingest",json=batch,timeout=15,
            headers={"X-Source-Key":os.environ["HEIMDALL_SOURCE_KEY"]},allow_redirects=False)
        if r.status_code!=201:
            raise SystemExit("Intake failed. Check source and retry the file.")
        print(r.json())
    batch=[]
    with open(args.file,"rb") as records:
        for line in records:
            entry=json.loads(line)
            if entry.get("eventid")!="cowrie.session.connect":
                continue
            batch.append(dict(action="deception.touch",severity="High",host="cowrie",
                timestamp=entry["timestamp"],src=entry["src_ip"],event_id=hashlib.sha256(line).hexdigest()))
            if len(batch)==100:
                send(batch)
                batch=[]
    if batch:
        send(batch)


if __name__=="__main__":
    main()
