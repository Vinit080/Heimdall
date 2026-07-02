from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
import random
from datetime import datetime, timedelta, timezone

@bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    # Mock data for Phase 3
    stats = {
        "threatScore": random.randint(60, 95),
        "todaysIncidents": random.randint(100, 500),
        "maliciousIps": random.randint(1000, 5000),
        "apiStatus": "Online",
        "responseTime": f"{random.randint(40, 150)}ms"
    }
    return jsonify(stats), 200

@bp.route('/dashboard/activity', methods=['GET'])
@jwt_required()
def get_dashboard_activity():
    # Mock data for Phase 3
    now = datetime.now(timezone.utc)
    activities = [
        {
            "id": i,
            "type": random.choice(["IP Blocked", "Malware Detected", "Login Attempt", "Port Scan"]),
            "source": f"{random.randint(1,255)}.{random.randint(1,255)}.{random.randint(1,255)}.{random.randint(1,255)}",
            "severity": random.choice(["Low", "Medium", "High", "Critical"]),
            "timestamp": (now - timedelta(minutes=random.randint(1, 60))).isoformat() + "Z"
        }
        for i in range(1, 11)
    ]
    
    # Sort by timestamp descending
    activities.sort(key=lambda x: x["timestamp"], reverse=True)
    
    chart_data = [
        {
            "day": (now - timedelta(days=i)).strftime("%a"),
            "incidents": random.randint(50, 300)
        }
        for i in range(6, -1, -1)
    ]
    
    countries_data = [
        {"name": "Russia", "value": random.randint(300, 600)},
        {"name": "China", "value": random.randint(200, 500)},
        {"name": "North Korea", "value": random.randint(100, 400)},
        {"name": "Unknown", "value": random.randint(50, 200)}
    ]
    
    return jsonify({
        "activities": activities,
        "chartData": chart_data,
        "countriesData": countries_data
    }), 200
