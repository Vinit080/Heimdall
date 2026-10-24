import os
import time
import socket
import psutil
import threading
import subprocess
import socketio
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

# --- CONFIGURATION ---
HEIMDALL_SERVER = os.environ.get("HEIMDALL_SERVER", "http://127.0.0.1:8080")
AGENT_KEY = os.environ.get("EDR_AGENT_KEY", "dev-edr-agent-key")
HOSTNAME = socket.gethostname()
MONITOR_DIR = os.path.expanduser("~\\Documents")
POLL_INTERVAL = 5 # seconds

SUSPICIOUS_PROCESSES = ['mimikatz.exe', 'nc.exe', 'ncat.exe', 'psexec.exe', 'procdump.exe']

print(f"[*] Starting Heimdall Endpoint Agent on {HOSTNAME}...")
print(f"[*] Connecting to SOC at: {HEIMDALL_SERVER}/edr")

sio = socketio.Client()

def get_telemetry():
    return {
        "cpu": psutil.cpu_percent(interval=None),
        "ram": psutil.virtual_memory().percent,
        "disk": psutil.disk_usage('/').percent if hasattr(psutil, 'disk_usage') else 0
    }

@sio.event(namespace='/edr')
def connect():
    print("[+] Connected to Heimdall SOC WebSocket.")
    # Register agent
    sio.emit('register', {
        "hostname": HOSTNAME,
        "ip": socket.gethostbyname(HOSTNAME),
        "os": "Windows 10" if os.name == 'nt' else "Linux"
    }, namespace='/edr')

@sio.event(namespace='/edr')
def disconnect():
    print("[-] Disconnected from SOC.")

@sio.on('isolate_command', namespace='/edr')
def handle_isolation(data):
    if not getattr(handle_isolation, 'is_isolated', False):
        print("\n[!!!] CRITICAL: ISOLATION COMMAND RECEIVED FROM SOC [!!!]")
        print("[!!!] EXECUTING KERNEL FIREWALL BLOCK [!!!]\n")
        try:
            # Safe demonstration: block SMB
            subprocess.run(['netsh', 'advfirewall', 'firewall', 'add', 'rule', 'name="Heimdall_Isolation"', 'dir=in', 'action=block', 'protocol=TCP', 'localport=445'], check=False, stdout=subprocess.DEVNULL)
            print("[+] Firewall rule 'Heimdall_Isolation' injected successfully.")
            handle_isolation.is_isolated = True
        except Exception as e:
            print(f"[-] Failed to execute firewall isolation: {e}")

@sio.on('unisolate_command', namespace='/edr')
def handle_unisolation(data):
    if getattr(handle_isolation, 'is_isolated', False):
        print("\n[+] UNISOLATION COMMAND RECEIVED. RESTORING NETWORK.\n")
        subprocess.run(['netsh', 'advfirewall', 'firewall', 'delete', 'rule', 'name="Heimdall_Isolation"'], check=False, stdout=subprocess.DEVNULL)
        handle_isolation.is_isolated = False

def telemetry_loop():
    while True:
        if sio.connected:
            sio.emit('telemetry', {
                "hostname": HOSTNAME,
                "telemetry": get_telemetry()
            }, namespace='/edr')
        time.sleep(POLL_INTERVAL)

def send_alert(event_type, severity, details):
    if sio.connected:
        sio.emit('alert', {
            "hostname": HOSTNAME,
            "event_type": event_type,
            "severity": severity,
            "details": details
        }, namespace='/edr')
        print(f"[+] Alert transmitted to SOC: {event_type}")

class FIMEventHandler(FileSystemEventHandler):
    def __init__(self):
        self.modification_count = 0
        self.last_reset = time.time()
        
    def on_modified(self, event):
        if event.is_directory:
            return
            
        now = time.time()
        if now - self.last_reset > 10:
            self.modification_count = 0
            self.last_reset = now
            
        self.modification_count += 1
        
        if self.modification_count == 10:
            send_alert(
                event_type="Ransomware Behavior Detected (Mass File Modification)",
                severity="Critical",
                details={
                    "directory": MONITOR_DIR,
                    "trigger_file": event.src_path,
                    "mitre_tactic": "Impact",
                    "mitre_technique": "Data Encrypted for Impact (T1486)"
                }
            )

def process_monitor():
    print("[*] Process Monitor thread started.")
    known_pids = set()
    while True:
        try:
            for proc in psutil.process_iter(['pid', 'name', 'exe', 'cmdline']):
                try:
                    pid = proc.info['pid']
                    if pid in known_pids:
                        continue
                    name = str(proc.info['name']).lower()
                    if name in SUSPICIOUS_PROCESSES:
                        send_alert(
                            event_type="Suspicious Process Execution",
                            severity="High",
                            details={
                                "process_name": name,
                                "pid": pid,
                                "executable": proc.info['exe'],
                                "command_line": " ".join(proc.info['cmdline'] or []),
                                "mitre_tactic": "Execution",
                                "mitre_technique": "Command and Scripting Interpreter (T1059)"
                            }
                        )
                    known_pids.add(pid)
                except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                    pass
        except Exception as e:
            pass
        time.sleep(POLL_INTERVAL)

def start_fim():
    print("[*] File Integrity Monitor (FIM) started.")
    event_handler = FIMEventHandler()
    observer = Observer()
    
    if not os.path.exists(MONITOR_DIR):
        try: os.makedirs(MONITOR_DIR)
        except Exception: pass
            
    if os.path.exists(MONITOR_DIR):
        observer.schedule(event_handler, MONITOR_DIR, recursive=True)
        observer.start()
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            observer.stop()
        observer.join()

if __name__ == "__main__":
    try:
        sio.connect(HEIMDALL_SERVER, namespaces=['/edr'], auth={'token': AGENT_KEY})
    except Exception as e:
        print(f"[-] Failed to connect to SOC: {e}")
        
    threading.Thread(target=telemetry_loop, daemon=True).start()
    threading.Thread(target=process_monitor, daemon=True).start()
    
    start_fim()
