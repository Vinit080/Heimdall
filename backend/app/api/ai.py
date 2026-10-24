import os
import re
import logging
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.api import bp
from app.models.audit import AuditLog
from app import db

logger = logging.getLogger(__name__)

URL_REGEX = re.compile(r'https?://[^\s<>"]+|www\.[^\s<>"]+')
IP_REGEX = re.compile(r'\b(?:\d{1,3}\.){3}\d{1,3}\b')
EMAIL_REGEX = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')

PHISHING_KEYWORDS = [
    'wire transfer', 'urgent', 'verify your account', 'password reset',
    'suspended', 'immediate action required', 'invoice attached', 'gift card',
    'bank details', 'crypto', 'unauthorized access', 'click here', 'confirm identity',
    'payroll', 'update payment', 'security alert', 'confidential'
]


def heuristic_phishing_analysis(text: str):
    """Fallback local security heuristic engine for zero-egress offline analysis."""
    text_lower = text.lower()
    
    extracted_urls = list(set(URL_REGEX.findall(text)))
    extracted_ips = list(set(IP_REGEX.findall(text)))
    extracted_emails = list(set(EMAIL_REGEX.findall(text)))
    
    extracted_iocs = []
    for u in extracted_urls:
        extracted_iocs.append({"indicator": u, "type": "URL"})
    for ip in extracted_ips:
        extracted_iocs.append({"indicator": ip, "type": "IP"})
    for em in extracted_emails:
        extracted_iocs.append({"indicator": em, "type": "Email"})

    # Evaluate risk triggers
    matched_keywords = [kw for kw in PHISHING_KEYWORDS if kw in text_lower]
    has_urgency = any(w in text_lower for w in ['urgent', 'immediate', 'suspended', '24 hours'])
    has_credential_harvesting = any(w in text_lower for w in ['password', 'login', 'verify account', 'credentials'])
    has_financial = any(w in text_lower for w in ['wire transfer', 'invoice', 'payment', 'bank', 'payroll'])

    score = 15
    score += len(matched_keywords) * 12
    if len(extracted_urls) > 0:
        score += 20
    if len(extracted_ips) > 0:
        score += 15
    if has_urgency:
        score += 15
    if has_credential_harvesting:
        score += 25
    if has_financial:
        score += 20

    score = min(98, score)

    if score >= 70:
        threat_level = "Malicious"
    elif score >= 40:
        threat_level = "Suspicious"
    else:
        threat_level = "Safe"

    reasons = []
    if matched_keywords:
        reasons.append(f"Trigger terms detected: {', '.join(matched_keywords[:4])}")
    if extracted_urls:
        reasons.append(f"Contains {len(extracted_urls)} external links")
    if has_credential_harvesting:
        reasons.append("Credential solicitation patterns present")
    if has_financial:
        reasons.append("Monetary/wire transfer coercion signals identified")

    if not reasons:
        summary = "No anomalous spear-phishing or credential solicitation indicators found."
    else:
        summary = f"Identified {threat_level.lower()} indicators: " + "; ".join(reasons) + "."

    return {
        "threat_level": threat_level,
        "confidence": score,
        "analysis_summary": summary,
        "extracted_iocs": extracted_iocs
    }


@bp.route('/ai/analyze-phishing', methods=['POST'])
@jwt_required()
def analyze_phishing():
    """
    Analyzes email body or raw message headers for social engineering,
    credential harvesting, and malicious payload distribution.
    """
    data = request.get_json() or {}
    email_text = data.get('email_text', '').strip()

    if not email_text:
        return jsonify({"message": "email_text is required"}), 400

    api_key = os.getenv('OPENAI_API_KEY')
    result = None

    # Check if a valid non-placeholder OpenAI key is configured
    if api_key and not api_key.startswith('sk-proj-your-api-key'):
        try:
            from openai import OpenAI
            client = OpenAI(api_key=api_key)
            prompt = (
                "You are an expert SOC Level-3 malware and phishing analyst. "
                "Analyze the following email text and output a JSON object with keys: "
                "'threat_level' ('Safe', 'Suspicious', or 'Malicious'), "
                "'confidence' (number 0-100), "
                "'analysis_summary' (concise string explaining the decision), "
                "and 'extracted_iocs' (list of objects with 'indicator' and 'type').\n\n"
                f"EMAIL CONTENT:\n{email_text[:3000]}"
            )
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                max_tokens=500
            )
            import json
            parsed = json.loads(response.choices[0].message.content)
            result = {
                "threat_level": parsed.get("threat_level", "Suspicious"),
                "confidence": int(parsed.get("confidence", 80)),
                "analysis_summary": parsed.get("analysis_summary", "AI model assessed email parameters."),
                "extracted_iocs": parsed.get("extracted_iocs", [])
            }
        except Exception as e:
            logger.warning(f"[AI Phishing] OpenAI API error: {e}. Falling back to local heuristic engine.")

    # Fallback to local heuristic engine
    if not result:
        result = heuristic_phishing_analysis(email_text)

    # Log audit event
    user_id = get_jwt_identity()
    try:
        audit = AuditLog(
            user_id=int(user_id) if str(user_id).isdigit() else None,
            method="POST",
            endpoint="/api/ai/analyze-phishing",
            status_code=200,
            ip_address=request.remote_addr
        )
        db.session.add(audit)
        db.session.commit()
    except Exception:
        db.session.rollback()

    return jsonify(result), 200
