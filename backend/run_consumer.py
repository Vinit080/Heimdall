import os
import json
import time
from kafka import KafkaConsumer
from app import create_app, db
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
            
            # Here we would typically save to the database
            # log = HoneypotLog(ip=..., port=...)
            # db.session.add(log)
            # db.session.commit()
            
            # Broadcast the event to all connected WebSocket clients
            socketio.emit('new_threat_log', log_data)
            print(f"Broadcasted to WebSockets!")

if __name__ == "__main__":
    main()
