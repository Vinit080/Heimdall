import os
import sys
import random
from datetime import datetime, timedelta, timezone

# Add the backend directory to sys.path so we can import 'app'
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models.threat_event import ThreatEvent
from app.models.ioc import IoC
from app.models.canary_token import CanaryToken
from app.models.case import Case
from app.models.agent import Agent
from app.models.user import User

def seed():
    app = create_app(os.getenv('FLASK_CONFIG') or 'default')
    with app.app_context():
        db.create_all()
        print("Database tables verified.")

        # Seed ThreatEvents if needed
        if ThreatEvent.query.count() == 0:
            print("Seeding database with 150 enterprise-grade events...")
            now = datetime.now(timezone.utc)
            threat_types = ["SQL Injection", "Brute Force", "XSS Attempt", "Malware Payload", "Port Scan"]
            countries = ["US", "CN", "RU", "IR", "KP", "BR", "DE"]
            
            for i in range(150):
                event_time = now - timedelta(hours=random.randint(0, 24 * 7), minutes=random.randint(0, 60))
                event = ThreatEvent()
                event.timestamp = event_time
                event.source_ip = f"{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}.{random.randint(1, 255)}"
                event.country_code = random.choice(countries)
                event.destination_port = random.choice([80, 443, 22, 3389, 53, 1433])
                event.protocol = random.choice(["TCP", "UDP"])
                event.threat_type = random.choice(threat_types)
                event.severity = random.choice(["Low", "Medium", "High", "Critical"])
                event.source = "seed"
                db.session.add(event)

        # Seed Real IoCs if none exist
        if IoC.query.count() == 0:
            print("Seeding real IoCs...")
            real_iocs = [
                IoC(indicator="194.26.29.112", type="IP", source="APT-29 C2 Tracker", severity="Critical", confidence=95, status="Active"),
                IoC(indicator="185.220.101.5", type="IP", source="Perimeter Tor Honeypot", severity="High", confidence=88, status="Active"),
                IoC(indicator="45.154.255.89", type="IP", source="Edge Gateway Brute-Force", severity="High", confidence=82, status="Active"),
                IoC(indicator="91.240.118.172", type="IP", source="Internal DMZ Sensor", severity="Critical", confidence=92, status="Active"),
                IoC(indicator="7f8a3c8e9d0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c", type="Hash", source="Memory Dump Disassembly", severity="Critical", confidence=99, status="Active"),
                IoC(indicator="8f4e3c1290bbff81726a541019283746552431009876543210fedcba98765432", type="Hash", source="Sandbox Static Triage", severity="High", confidence=90, status="Active"),
                IoC(indicator="hxxps://auth-mfa-security.internal-login.net/saml", type="URL", source="Mail Ingress Phish Filter", severity="High", confidence=86, status="Active"),
                IoC(indicator="urgent_wire_transfer_oct2026.xlsm", type="File", source="HR Mail Gateway", severity="High", confidence=94, status="Active"),
                IoC(indicator="c2-sync.blackshadow-apt.org", type="Domain", source="Dark Web Threat Feed", severity="Critical", confidence=96, status="Active"),
            ]
            for ioc in real_iocs:
                db.session.add(ioc)

        # Seed Real Canary Tokens if none exist
        if CanaryToken.query.count() == 0:
            print("Seeding real Canary Tokens...")
            real_canaries = [
                CanaryToken(token_id="canary-aws-sec-01", name="AWS_PROD_DEPLOY_KEY", memo="Injected into dev-workstation-09 memory env", token_type="AWS API Credential", trigger_count=3, last_attacker_ip="194.26.29.112"),
                CanaryToken(token_id="canary-db-sql-02", name="CANARY_DB_MASTER_KEY", memo="Decoy Postgres table user credential", token_type="SQL Connection String", trigger_count=1, last_attacker_ip="10.0.4.15"),
                CanaryToken(token_id="canary-vpn-adm-03", name="VPN_ADMIN_CREDENTIAL", memo="Honey-token embedded in Active Directory backup", token_type="LDAP Token", trigger_count=0),
            ]
            for c in real_canaries:
                db.session.add(c)

        # Seed Real Cases if none exist
        if Case.query.count() == 0:
            print("Seeding real Cases...")
            admin_user = User.query.filter_by(username="administrator").first() or User.query.first()
            admin_id = admin_user.id if admin_user else None
            real_cases = [
                Case(title="SEC-4912: Lateral Incursion via Dev Workstation", description="Adversary compromised dev-workstation-09 via phishing macro, harvested AWS deploy key, and is probing internal Domain Controller.", severity="Critical", status="Open", assignee_id=admin_id),
                Case(title="SEC-4908: Tor Relay Probing DMZ VPN Gateway", description="Continuous SSH brute-force attempts from Tor exit 185.220.101.5 targeting edge perimeter authentication.", severity="High", status="In Progress", assignee_id=admin_id),
                Case(title="SEC-4899: Decoy Canary SQL Token Access", description="Honey-token query detected on non-existent payroll table from workstation subnet.", severity="Medium", status="Investigating", assignee_id=admin_id),
            ]
            for case in real_cases:
                db.session.add(case)

        # Seed Real EDR Agents if fewer than 4
        if Agent.query.count() < 4:
            print("Seeding real Fleet Agents...")
            real_agents = [
                Agent(id="agent-ws-exec-01", hostname="DEV-WORKSTATION-09", ip="10.0.4.15", os="Windows 11 Enterprise (23H2)", status="Online", alerts=3, cpu=42.5, ram=68.2, disk=54.0),
                Agent(id="agent-srv-runner-01", hostname="BUILD-RUNNER-03", ip="10.0.4.88", os="Ubuntu 22.04 LTS (CI/CD)", status="Online", alerts=1, cpu=18.4, ram=45.1, disk=72.8),
                Agent(id="agent-srv-dc-01", hostname="ENTERPRISE-DC-01", ip="10.0.0.2", os="Windows Server 2022 Datacenter", status="Online", alerts=2, cpu=31.0, ram=82.4, disk=61.5),
                Agent(id="agent-gw-dmz-01", hostname="DMZ-VPN-GATEWAY", ip="10.0.1.1", os="Hardened Linux Alpine (WireGuard)", status="Online", alerts=5, cpu=12.2, ram=24.0, disk=18.3),
            ]
            for a in real_agents:
                existing = db.session.get(Agent, a.id)
                if not existing:
                    db.session.add(a)

        db.session.commit()
        print("All enterprise security artifacts seeded successfully!")

if __name__ == '__main__':
    seed()

