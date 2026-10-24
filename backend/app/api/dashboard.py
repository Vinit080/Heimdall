from flask import jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
from app import db
from app.models.threat_event import ThreatEvent
from app.models.agent import Agent
from sqlalchemy import func, desc
from datetime import datetime, timedelta, timezone

@bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    import time
    t0 = time.time()
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Today's incidents (or 24h count if early morning)
    todays_incidents = db.session.query(func.count(ThreatEvent.id)).filter(ThreatEvent.timestamp >= today).scalar() or 0
    if todays_incidents == 0:
        one_day_ago = datetime.now(timezone.utc) - timedelta(days=1)
        todays_incidents = db.session.query(func.count(ThreatEvent.id)).filter(ThreatEvent.timestamp >= one_day_ago).scalar() or 0
    
    # Yesterday's incidents comparison
    yesterday_start = today - timedelta(days=1)
    yesterdays_incidents = db.session.query(func.count(ThreatEvent.id)).filter(
        ThreatEvent.timestamp >= yesterday_start,
        ThreatEvent.timestamp < today
    ).scalar() or 0

    if yesterdays_incidents > 0:
        pct_change = int(((todays_incidents - yesterdays_incidents) / yesterdays_incidents) * 100)
        incident_delta = f"{'+' if pct_change >= 0 else ''}{pct_change}% vs yesterday"
    else:
        incident_delta = "24-Hour Telemetry Active"

    # Total unique malicious IPs
    malicious_ips = db.session.query(func.count(func.distinct(ThreatEvent.source_ip))).scalar() or 0

    # Dynamic active EDR fleet sensors
    try:
        online_sensors = Agent.query.filter_by(status='Online').count()
    except Exception:
        db.session.rollback()
        online_sensors = Agent.query.count() or 0
    
    # Calculate calibrated threat score
    threat_score = min(98, max(25, int((todays_incidents / 50.0) * 100))) if todays_incidents > 0 else 35
    
    latency_ms = max(2, int((time.time() - t0) * 1000))
    stats = {
        "threatScore": int(threat_score),
        "todaysIncidents": todays_incidents,
        "incidentDelta": incident_delta,
        "maliciousIps": malicious_ips,
        "onlineSensors": online_sensors,
        "apiStatus": "Online",
        "responseTime": f"{latency_ms}ms"
    }
    return jsonify(stats), 200

@bp.route('/dashboard/activity', methods=['GET'])
@jwt_required()
def get_dashboard_activity():
    now = datetime.now(timezone.utc)
    
    # Get top 10 recent activities
    recent_events = ThreatEvent.query.order_by(ThreatEvent.timestamp.desc()).limit(10).all()
    activities = [
        {
            "id": evt.id,
            "type": evt.threat_type or "Unknown",
            "source": evt.source_ip,
            "severity": evt.severity or "Medium",
            "timestamp": evt.timestamp.isoformat() + "Z"
        }
        for evt in recent_events
    ]
    
    # Get chart data for the last 7 days
    chart_data = []
    for i in range(6, -1, -1):
        target_date = now - timedelta(days=i)
        start_of_day = target_date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = start_of_day + timedelta(days=1)
        
        count = db.session.query(func.count(ThreatEvent.id)).filter(
            ThreatEvent.timestamp >= start_of_day,
            ThreatEvent.timestamp < end_of_day
        ).scalar() or 0
        
        chart_data.append({
            "day": target_date.strftime("%a"),
            "incidents": count
        })
    
    # Get top 4 countries
    country_counts = db.session.query(
        ThreatEvent.country_code, 
        func.count(ThreatEvent.id).label('total')
    ).group_by(ThreatEvent.country_code).order_by(desc('total')).limit(4).all()
    
    countries_data = [
        {"name": c[0] or "Unknown", "value": c[1]}
        for c in country_counts
    ]
    
    return jsonify({
        "activities": activities,
        "chartData": chart_data,
        "countriesData": countries_data
    }), 200
