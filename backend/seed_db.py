import os
import random
import uuid
from datetime import datetime, timedelta, timezone

from app import create_app, db
from app.models.user import User
from app.models.threat_event import ThreatEvent
from app.models.ioc import IoC

app = create_app()

def seed_db():
    with app.app_context():
        print("Seeding database...")
        
        # Add random threat events
        countries = ["US", "CN", "RU", "IR", "KP", "BR", "IN", "DE"]
        ports = [22, 23, 80, 443, 3389, 445, 8080]
        protocols = ["TCP", "UDP"]
        
        for i in range(150):
            event = ThreatEvent(
                source_ip=f"{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}",
                destination_port=random.choice(ports),
                protocol=random.choice(protocols),
                country_code=random.choice(countries),
                threat_type="honeypot",
                timestamp=datetime.now(timezone.utc) - timedelta(minutes=random.randint(0, 1440))
            )
            db.session.add(event)
            
        # Add some IoCs
        for i in range(20):
            ioc = IoC(
                indicator=f"{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}",
                type="IP",
                severity=random.choice(["Low", "Medium", "High", "Critical"]),
                source="Global P2P Mesh"
            )
            db.session.add(ioc)
            
        db.session.commit()
        print("Database seeded with 150 threat events and 20 IoCs!")

if __name__ == "__main__":
    seed_db()
