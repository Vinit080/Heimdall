import os
import sys
import asyncio
import random
from datetime import datetime

# Add the backend directory to sys.path so we can import 'app'
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models.threat_event import ThreatEvent

app = create_app(os.getenv('FLASK_CONFIG') or 'default')

async def handle_client(_reader, writer):
    addr = writer.get_extra_info('peername')
    print(f"[TARPIT] Caught connection from {addr!r}")
    
    # 1. Log the attack to the database instantly
    with app.app_context():
        event = ThreatEvent()
        event.timestamp = datetime.utcnow()
        event.source_ip = addr[0]
        event.country_code = "UNKNOWN" 
        event.destination_port = 8080
        event.protocol = "TCP"
        event.threat_type = "Tarpit Trap / Recon"
        event.severity = "Medium"
        event.source = "Active Defense Engine"
        db.session.add(event)
        try:
            db.session.commit()
            print(f"[TARPIT] Logged threat from {addr[0]} to dashboard.")
        except Exception as e:
            print(f"[TARPIT] DB Error: {e}")
            db.session.rollback()
            
    # Trigger Real-Time SocketIO Webhook
    try:
        import requests
        requests.post('http://127.0.0.1:5000/api/internal/emit', json={
            "event": "new_threat",
            "payload": {
                "ip": addr[0],
                "type": "Tarpit Trap / Recon",
                "port": 8080
            }
        }, timeout=1)
    except Exception as e:
        print(f"[TARPIT] Failed to emit real-time event: {e}")

    # 2. Active Defense: The Infinite HTTP Labyrinth
    # We pretend to be a normal HTTP server but respond excruciatingly slowly.
    # This exhausts the attacker's sockets, memory, and crawler threads.
    try:
        writer.write(b"HTTP/1.1 200 OK\r\n")
        writer.write(b"Server: Heimdall Tarpit v1.0\r\n")
        await writer.drain()
        
        while True:
            # Send a fake random header
            header_name = f"X-Data-{random.randint(1000, 9999)}"
            writer.write(f"{header_name}: ".encode('utf-8'))
            await writer.drain()
            
            # Send 1 byte every 10 seconds! 
            for _ in range(5):
                writer.write(b"0")
                await writer.drain()
                await asyncio.sleep(10)
            
            writer.write(b"\r\n")
            await writer.drain()
            
    except ConnectionResetError:
        print(f"[TARPIT] Attacker {addr[0]} got frustrated and dropped connection.")
    except Exception:
        print(f"[TARPIT] Connection closed for {addr[0]}")
    finally:
        writer.close()
        await writer.wait_closed()

async def start_tarpit(host='0.0.0.0', port=8080):
    server = await asyncio.start_server(handle_client, host, port)
    addrs = ', '.join(str(sock.getsockname()) for sock in server.sockets)
    print(f"[*] ===========================================")
    print(f"[*] Heimdall Active Defense Tarpit Online ")
    print(f"[*] ===========================================")
    print(f"[*] Listening on {addrs}")
    print(f"[*] Any scanner or bot connecting will be trapped infinitely.")
    
    async with server:
        await server.serve_forever()

if __name__ == '__main__':
    try:
        asyncio.run(start_tarpit())
    except KeyboardInterrupt:
        print("\n[TARPIT] Shutting down.")
