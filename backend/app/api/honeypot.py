from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
import random
import uuid
from datetime import datetime, timedelta, timezone

# Mock data pools for generation
COUNTRIES = ['RU', 'CN', 'KP', 'IR', 'US', 'BR', 'IN', 'DE', 'NL', 'VN']
PORTS = [22, 23, 80, 443, 3389, 445, 1433, 3306, 6379, 8080]
PROTOCOLS = ['TCP', 'TCP', 'TCP', 'UDP']

def generate_random_ip():
    return f"{random.randint(1, 255)}.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"

@bp.route('/honeypot/events', methods=['GET'])
@jwt_required()
def get_honeypot_events():
    """Generates a randomized list of live honeypot attack events."""
    events = []
    # Generate 10-20 recent events
    num_events = random.randint(10, 20)
    now = datetime.now(timezone.utc)
    
    for i in range(num_events):
        # Time distribution over the last 60 seconds
        event_time = now - timedelta(seconds=random.randint(1, 60))
        
        events.append({
            "id": str(uuid.uuid4()),
            "source_ip": generate_random_ip(),
            "country": random.choice(COUNTRIES),
            "target_port": random.choice(PORTS),
            "protocol": random.choice(PROTOCOLS),
            "timestamp": event_time.isoformat()
        })
    
    # Sort descending by time
    events.sort(key=lambda x: x['timestamp'], reverse=True)
    return jsonify(events), 200

@bp.route('/honeypot/stats', methods=['GET'])
@jwt_required()
def get_honeypot_stats():
    """Returns aggregated honeypot statistics for charting."""
    # Static realistic mock data for the charts
    stats = {
        "top_ports": [
            {"port": "22 (SSH)", "attacks": 4520},
            {"port": "3389 (RDP)", "attacks": 3105},
            {"port": "445 (SMB)", "attacks": 2840},
            {"port": "23 (Telnet)", "attacks": 1500},
            {"port": "1433 (SQL)", "attacks": 950}
        ],
        "top_countries": [
            {"country": "CN", "attacks": 5600},
            {"country": "RU", "attacks": 4200},
            {"country": "US", "attacks": 2100},
            {"country": "BR", "attacks": 1800},
            {"country": "IN", "attacks": 1200}
        ]
    }
    return jsonify(stats), 200
