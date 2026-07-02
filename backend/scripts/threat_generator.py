import os
import json
import time
import random
from datetime import datetime
from kafka import KafkaProducer

def generate_threat_log():
    threat_types = ["SQL Injection", "Brute Force", "XSS Attempt", "Malware Payload", "Port Scan"]
    ips = [f"{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}" for _ in range(10)]
    countries = ["US", "CN", "RU", "IR", "KP", "BR", "DE"]
    
    return {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "source_ip": random.choice(ips),
        "destination_port": random.choice([80, 443, 22, 3389, 53]),
        "threat_type": random.choice(threat_types),
        "severity": random.choice(["Low", "Medium", "High", "Critical"]),
        "country_code": random.choice(countries)
    }

def main():
    broker_url = os.getenv("KAFKA_BROKER_URL", "localhost:9092")
    print(f"Connecting to Kafka at {broker_url}...")
    
    producer = None
    while producer is None:
        try:
            producer = KafkaProducer(
                bootstrap_servers=[broker_url],
                value_serializer=lambda v: json.dumps(v).encode('utf-8')
            )
            print("Connected to Kafka!")
        except Exception as e:
            print(f"Kafka not ready yet: {e}. Retrying in 5s...")
            time.sleep(5)

    topic = "heimdall-threat-logs"

    print(f"Starting threat generator... Publishing to topic: {topic}")
    while True:
        log = generate_threat_log()
        producer.send(topic, log)
        producer.flush()
        print(f"Published: {log['threat_type']} from {log['source_ip']}")
        
        # Simulate bursty traffic
        time.sleep(random.uniform(0.5, 3.0))

if __name__ == "__main__":
    main()
