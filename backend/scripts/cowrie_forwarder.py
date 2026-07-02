import os
import json
import time
import requests
from datetime import datetime
from kafka import KafkaProducer

def follow(thefile):
    """Generator function that yields new lines in a file as they are written."""
    thefile.seek(0, 2) # Go to the end of the file
    while True:
        line = thefile.readline()
        if not line:
            time.sleep(0.1) # Sleep briefly
            continue
        yield line

def get_country_code(ip_address):
    """Perform a simple GeoIP lookup using ip-api.com. Fallback to 'Unknown' on error/rate-limit."""
    # Fast-fail for private IPs usually seen in testing/docker
    if ip_address.startswith("127.") or ip_address.startswith("172.") or ip_address.startswith("192.168.") or ip_address.startswith("10."):
        return "LOCAL"

    try:
        # We request only the countryCode field to save bandwidth
        response = requests.get(f"http://ip-api.com/json/{ip_address}?fields=countryCode", timeout=2)
        if response.status_code == 200:
            data = response.json()
            return data.get("countryCode", "Unknown")
        return "Unknown"
    except Exception:
        return "Unknown"

def main():
    broker_url = os.getenv("KAFKA_BROKER_URL", "kafka:9092")
    print(f"[Cowrie Forwarder] Connecting to Kafka at {broker_url}...")
    
    producer = None
    while producer is None:
        try:
            producer = KafkaProducer(
                bootstrap_servers=[broker_url],
                value_serializer=lambda v: json.dumps(v).encode('utf-8')
            )
            print("[Cowrie Forwarder] Connected to Kafka!")
        except Exception as e:
            print(f"[Cowrie Forwarder] Kafka not ready yet: {e}. Retrying in 5s...")
            time.sleep(5)

    topic = "heimdall-threat-logs"
    log_path = "/cowrie_var/log/cowrie/cowrie.json"

    print(f"[Cowrie Forwarder] Waiting for Cowrie log file to be created at {log_path}...")
    while not os.path.exists(log_path):
        time.sleep(5)

    print(f"[Cowrie Forwarder] Found log file! Tailing {log_path} and forwarding to topic: {topic}")
    
    # In-memory GeoIP cache to avoid rate limiting for repetitive attacker IPs
    geoip_cache = {}

    with open(log_path, "r") as logfile:
        loglines = follow(logfile)
        for line in loglines:
            try:
                event = json.loads(line.strip())
                eventid = event.get("eventid")
                
                # We are primarily interested in actual attacker connections and failed logins
                if eventid in ["cowrie.login.failed", "cowrie.session.connect"]:
                    src_ip = event.get("src_ip")
                    if not src_ip:
                        continue
                        
                    # Fetch country with basic caching
                    if src_ip not in geoip_cache:
                        geoip_cache[src_ip] = get_country_code(src_ip)
                        # Keep cache small
                        if len(geoip_cache) > 1000:
                            geoip_cache.clear()
                            
                    country = geoip_cache[src_ip]
                    
                    threat_type = "SSH Brute Force" if eventid == "cowrie.login.failed" else "SSH Connection Attempt"
                    severity = "High" if eventid == "cowrie.login.failed" else "Medium"
                    
                    threat_log = {
                        "timestamp": event.get("timestamp", datetime.utcnow().isoformat() + "Z"),
                        "source_ip": src_ip,
                        "destination_port": 2222,  # The exposed honeypot port
                        "threat_type": threat_type,
                        "severity": severity,
                        "country_code": country
                    }
                    
                    producer.send(topic, threat_log)
                    producer.flush()
                    print(f"[Cowrie Forwarder] Forwarded: {threat_type} from {src_ip} ({country})")
                    
            except json.JSONDecodeError:
                continue
            except Exception as e:
                print(f"[Cowrie Forwarder] Error parsing line: {e}")

if __name__ == "__main__":
    main()
