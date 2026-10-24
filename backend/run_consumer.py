import os
import json
import time
from datetime import datetime
from kafka import KafkaConsumer
from app import create_app, db
from app.models.threat_event import ThreatEvent
from flask_socketio import SocketIO

def main():
    app = create_app(os.getenv('FLASK_CONFIG') or 'default')
    
    # Setup socketio for emitting via redis message queue
    redis_url = os.getenv('CELERY_BROKER_URL') or os.getenv('REDIS_URL', 'redis://redis:6379/0')
    socketio = SocketIO(message_queue=redis_url)
    
    broker_url = os.getenv("KAFKA_BROKER_URL", "localhost:9092")
    print(f"Consumer connecting to Kafka at {broker_url}...")
    
    consumer = None
    while consumer is None:
        try:
            consumer = KafkaConsumer(
                "heimdall-threat-logs",
                bootstrap_servers=[broker_url],
                auto_offset_reset='latest',
                enable_auto_commit=True,
                group_id='heimdall-consumer-group',
                value_deserializer=lambda x: json.loads(x.decode('utf-8'))
            )
            print("Consumer connected to Kafka!")
        except Exception as e:
            print(f"Kafka not ready yet: {e}. Retrying in 5s...")
            time.sleep(5)

    print("Listening for threat logs...")
    
    with app.app_context():
        for message in consumer:
            log_data = message.value
            print(f"Consumed log: {log_data}")
            
            # Save to database
            try:
                # Parse timestamp if it exists, else use current time
                dt = datetime.utcnow()
                if "timestamp" in log_data:
                    # Strip 'Z' if present for fromisoformat
                    ts_str = log_data["timestamp"].replace("Z", "+00:00")
                    try:
                        dt = datetime.fromisoformat(ts_str)
                    except ValueError:
                        pass

                event = ThreatEvent()
                event.timestamp = dt
                event.source_ip = log_data.get("source_ip", "0.0.0.0")
                event.country_code = log_data.get("country_code", "Unknown")
                event.destination_port = log_data.get("destination_port")
                event.protocol = log_data.get("protocol", "TCP")
                event.threat_type = log_data.get("threat_type", "Unknown")
                event.severity = log_data.get("severity", "Medium")
                event.source = log_data.get("source", "generator")
                db.session.add(event)
                db.session.commit()
            except Exception as e:
                print(f"Error saving to DB: {e}")
                db.session.rollback()
            
            # Broadcast the event to all connected WebSocket clients
            socketio.emit('new_threat_log', log_data)

if __name__ == "__main__":
    main()
