from app import celery
import re
import time
import os
import json
from openai import OpenAI

@celery.task(bind=True)
def analyze_phishing_task(self, email_text):
    """Celery background task for AI/LLM analysis of a phishing email."""
    
    api_key = os.getenv("OPENAI_API_KEY")
    
    # If the API key is valid, use the real LLM
    if api_key and api_key != "sk-proj-your-api-key-here" and not api_key.startswith("${"):
        try:
            client = OpenAI(api_key=api_key)
            
            prompt = f"""
            You are an expert Security Operations Center (SOC) Analyst and Threat Intelligence AI.
            Analyze the following email text for phishing indicators. 
            Return a JSON object strictly matching this schema:
            {{
                "threat_level": "Safe" | "Suspicious" | "Malicious",
                "confidence": <integer between 0 and 100>,
                "analysis_summary": "<detailed explanation of findings>",
                "extracted_iocs": [
                    {{"indicator": "<ip, url, or hash>", "type": "IP" | "URL" | "Domain" | "Hash"}}
                ]
            }}
            
            Email Text:
            {email_text}
            """
            
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                response_format={ "type": "json_object" },
                messages=[
                    {"role": "system", "content": "You are a cybersecurity JSON API."},
                    {"role": "user", "content": prompt}
                ]
            )
            
            result = json.loads(response.choices[0].message.content)
            return result
        except Exception as e:
            # Fallback to heuristics if OpenAI fails (e.g. quota limit)
            print(f"OpenAI API failed: {e}")
            pass

    # --- FALLBACK: Heuristic Engine (Mock AI) ---
    # Simulate processing delay
    time.sleep(2)
    
    threat_level = 'Safe'
    confidence = 90
    analysis_summary = "No obvious indicators of compromise or malicious intent were found in the provided text."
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
        analysis_summary = (
            f"The email exhibits strong indicators of a phishing attempt. "
            f"It uses psychological manipulation tactics (urgency/fear) via keywords like {', '.join(found_keywords)}. "
            f"Furthermore, it contains {len(extracted_iocs)} suspicious links/IPs which attempt to redirect the user to a potentially malicious endpoint."
        )
    elif is_suspicious:
        threat_level = 'Suspicious'
        confidence = 75
        analysis_summary = (
            f"The email contains suspicious elements. "
            f"{'It includes potentially harmful links. ' if extracted_iocs else ''}"
            f"{'It uses slightly concerning language. ' if found_keywords else ''}"
            f"Proceed with caution and verify the sender."
        )
        
    return {
        "threat_level": threat_level,
        "confidence": confidence,
        "analysis_summary": analysis_summary + " (Analysis generated via Heuristic Fallback Engine due to missing OpenAI API Key.)",
        "extracted_iocs": extracted_iocs
    }
