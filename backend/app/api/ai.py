import re
import logging
from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app.api import bp

logger = logging.getLogger(__name__)

URL_REGEX = re.compile(r'https?://[^\s<>"]+|www\.[^\s<>"]+')
IP_REGEX = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
EMAIL_REGEX = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")

PHISHING_KEYWORDS = [
    "wire transfer",
    "urgent",
    "verify your account",
    "password reset",
    "suspended",
    "immediate action required",
    "invoice attached",
    "gift card",
    "bank details",
    "crypto",
    "unauthorized access",
    "click here",
    "confirm identity",
    "payroll",
    "update payment",
    "security alert",
    "confidential",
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
    has_urgency = any(
        w in text_lower for w in ["urgent", "immediate", "suspended", "24 hours"]
    )
    has_credential_harvesting = any(
        w in text_lower for w in ["password", "login", "verify account", "credentials"]
    )
    has_financial = any(
        w in text_lower
        for w in ["wire transfer", "invoice", "payment", "bank", "payroll"]
    )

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
        threat_level = "Unknown"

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
        summary = (
            "No anomalous spear-phishing or credential solicitation indicators found."
        )
    else:
        summary = (
            f"Identified {threat_level.lower()} indicators: " + "; ".join(reasons) + "."
        )

    return {
        "threat_level": threat_level,
        "heuristic_points": score,
        "analysis_summary": summary,
        "extracted_iocs": extracted_iocs,
    }


@bp.route("/ai/analyze-phishing", methods=["POST"])
@jwt_required()
def analyze_phishing():
    """
    Analyzes email body or raw message headers for social engineering,
    credential harvesting, and malicious payload distribution.
    """
    data = request.get_json() or {}
    email_text = data.get("email_text", "").strip()

    if not email_text:
        return jsonify({"message": "email_text is required"}), 400

    return jsonify(heuristic_phishing_analysis(email_text))
