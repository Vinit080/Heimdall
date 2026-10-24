import os
import sys
import time
import imaplib
import email
from email.header import decode_header
import json
import logging

# Add the backend directory to sys.path so we can import 'app'
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app, db
from app.models.case import Case
from app.models.ioc import IoC
import re

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = create_app(os.getenv('FLASK_CONFIG') or 'default')

def clean_text(text):
    return "".join([c if ord(c) < 128 else "" for c in text]).strip()

def static_triage(email_text):
    """Fallback static regex triage replacing AI analysis."""
    threat_level = 'Safe'
    confidence = 90
    extracted_iocs = []
    
    email_lower = email_text.lower()
    
    ips = re.findall(r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b', email_text)
    urls = re.findall(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\(\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', email_text)
    
    for ip in ips:
        extracted_iocs.append({"indicator": ip, "type": "IP"})
    for url in urls:
        extracted_iocs.append({"indicator": url, "type": "URL"})
        
    phishing_keywords = ['urgent', 'immediate action required', 'account suspended', 'verify your account', 'password reset', 'invoice', 'payment']
    found_keywords = [kw for kw in phishing_keywords if kw in email_lower]
    
    is_suspicious = len(found_keywords) > 0 or len(extracted_iocs) > 0
    is_malicious = len(found_keywords) >= 2 and len(extracted_iocs) > 0
    
    if is_malicious:
        threat_level = 'Malicious'
        confidence = 95
        summary = f"Static analysis found multiple phishing keywords ({', '.join(found_keywords)}) and {len(extracted_iocs)} suspicious URLs/IPs."
    elif is_suspicious:
        threat_level = 'Suspicious'
        confidence = 75
        summary = f"Static analysis found {len(extracted_iocs)} potentially harmful links and concerning language."
    else:
        summary = "No obvious indicators of compromise found."
        
    return {
        "threat_level": threat_level,
        "confidence": confidence,
        "analysis_summary": summary,
        "extracted_iocs": extracted_iocs
    }

def process_email(msg, mail_id, mail, user_id):
    subject, encoding = decode_header(msg["Subject"])[0]
    if isinstance(subject, bytes):
        subject = subject.decode(encoding if encoding else "utf-8", errors="ignore")
        
    sender = msg.get("From")
    logger.info(f"Processing email from {sender}: {subject}")
    
    body = ""
    if msg.is_multipart():
        for part in msg.walk():
            content_type = part.get_content_type()
            content_disposition = str(part.get("Content-Disposition"))
            if content_type == "text/plain" and "attachment" not in content_disposition:
                try:
                    body = part.get_payload(decode=True).decode()
                except Exception:
                    pass
    else:
        try:
            body = msg.get_payload(decode=True).decode()
        except Exception:
            pass

    email_text = f"Subject: {subject}\nFrom: {sender}\n\n{body}"
    
    try:
        result = static_triage(email_text)
    except Exception as e:
        logger.error(f"Static Analysis failed: {e}")
        return

    threat_level = result.get("threat_level", "Safe")
    confidence = result.get("confidence", 0)
    summary = result.get("analysis_summary", "")
    iocs = result.get("extracted_iocs", [])
    
    logger.info(f"Verdict: {threat_level} (Confidence: {confidence}%)")
    
    if threat_level in ["Suspicious", "Malicious"]:
        with app.app_context():
            new_case = Case(
                title=f"[Automated Phishing Alert] {subject}",
                description=f"Automated Static Triage Result: {threat_level} ({confidence}% confidence).\n\nSummary: {summary}\n\nOriginal Email Text:\n{email_text}",
                severity="High" if threat_level == "Malicious" else "Medium",
                status="Open",
                assignee_id=user_id  # Assign to the owner of the mailbox
            )
            db.session.add(new_case)
            
            for ioc in iocs:
                new_ioc = IoC(
                    indicator=ioc['indicator'],
                    type=ioc['type'],
                    severity="High" if threat_level == "Malicious" else "Medium",
                    source="IMAP Automated Triage"
                )
                db.session.add(new_ioc)
                
            db.session.commit()
            logger.info(f"Escalated to SOC Dashboard and assigned to User ID {user_id}.")

def check_mailbox(integration):
    logger.info(f"Checking IMAP Server: {integration.imap_server} for user {integration.imap_user}")
    try:
        mail = imaplib.IMAP4_SSL(integration.imap_server)
        mail.login(integration.imap_user, integration.decrypted_password)
        mail.select("inbox")
        
        status, messages = mail.search(None, "UNSEEN")
        if status == "OK":
            mail_ids = messages[0].split()
            if mail_ids:
                logger.info(f"Found {len(mail_ids)} new emails to process for {integration.imap_user}.")
                for mail_id in mail_ids:
                    status, msg_data = mail.fetch(mail_id, "(RFC822)")
                    for response_part in msg_data:
                        if isinstance(response_part, tuple):
                            msg = email.message_from_bytes(response_part[1])
                            process_email(msg, mail_id, mail, integration.user_id)
            else:
                logger.debug(f"No new emails for {integration.imap_user}.")
        
        mail.logout()
    except Exception as e:
        logger.error(f"IMAP Error for {integration.imap_user}: {e}")

def start_imap_monitor():
    from app.models.integration import MailIntegration
    logger.info("[*] Starting Heimdall Multi-Tenant IMAP Monitor Daemon")
    
    while True:
        with app.app_context():
            integrations = MailIntegration.query.filter_by(is_active=True).all()
            if not integrations:
                logger.debug("No active mail integrations found in DB.")
            
            for integration in integrations:
                check_mailbox(integration)
                
        time.sleep(60)

if __name__ == "__main__":
    start_imap_monitor()
