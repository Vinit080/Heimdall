from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app.api import bp
from app import limiter
from app.tasks.ai_tasks import analyze_phishing_task

@bp.route('/ai/analyze-phishing', methods=['POST'])
@jwt_required()
@limiter.limit("5 per minute")
def analyze_phishing():
    """Triggers an AI/LLM analysis of a phishing email via Celery."""
    data = request.get_json()
    email_text = data.get('email_text', '')
    
    if not email_text:
        return jsonify({"message": "Email text is required"}), 400
        
    # Queue the task in Celery
    task = analyze_phishing_task.delay(email_text)
    
    return jsonify({
        "message": "Analysis started",
        "task_id": task.id
    }), 202

@bp.route('/ai/analyze-phishing/status/<task_id>', methods=['GET'])
@jwt_required()
def get_analysis_status(task_id):
    """Checks the status of an ongoing AI analysis task."""
    task = analyze_phishing_task.AsyncResult(task_id)
    
    if task.state == 'PENDING':
        response = {
            "state": task.state,
            "status": "Pending..."
        }
    elif task.state != 'FAILURE':
        response = {
            "state": task.state,
            "result": task.info if task.state == 'SUCCESS' else None
        }
    else:
        response = {
            "state": task.state,
            "status": str(task.info) # Exception info
        }
        
    return jsonify(response)
