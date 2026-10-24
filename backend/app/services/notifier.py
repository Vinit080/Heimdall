import os
import requests
import logging

def send_discord_alert(threat_data):
    """
    Sends an alert to Discord via Webhooks.
    """
    webhook_url = os.getenv('DISCORD_WEBHOOK_URL')
    if not webhook_url:
        return

    # Build Discord Embed Payload
    embed = {
        "title": "🚨 Heimdall Critical Threat Alert 🚨",
        "description": "A new High/Critical threat was caught by the Honeypot.",
        "color": 15158332, # Red
        "fields": [
            {
                "name": "Threat Hash (SHA256)",
                "value": f"`{threat_data.get('sha256', 'Unknown')}`"
            },
            {
                "name": "Threat Score",
                "value": str(threat_data.get('threat_score', 0)),
                "inline": True
            },
            {
                "name": "Entropy (Obfuscation)",
                "value": str(threat_data.get('entropy', 0)),
                "inline": True
            },
            {
                "name": "Found Indicators",
                "value": ", ".join(threat_data.get('indicators_found', [])) or "None"
            }
        ],
        "footer": {
            "text": "Heimdall Advanced Security Platform"
        }
    }

    payload = {
        "embeds": [embed]
    }

    try:
        requests.post(webhook_url, json=payload, timeout=3)
    except Exception as e:
        logging.error(f"Failed to send Discord alert: {e}")
