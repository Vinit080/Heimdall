from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.api import bp
from app.models.case import Case
from app.models.user import User
from app import db

@bp.route('/cases', methods=['GET'])
@jwt_required()
def get_cases():
    cases = Case.query.order_by(Case.created_at.desc()).all()
    return jsonify([case.to_dict() for case in cases]), 200

@bp.route('/cases/<int:id>', methods=['GET'])
@jwt_required()
def get_case(id):
    case = db.session.get(Case, id)
    if not case:
        return jsonify({"message": "Case not found"}), 404
    return jsonify(case.to_dict()), 200

@bp.route('/cases', methods=['POST'])
@jwt_required()
def create_case():
    data = request.get_json()
    title = data.get('title')
    description = data.get('description', '')
    severity = data.get('severity', 'Low')
    
    if not title:
        return jsonify({"message": "Title is required"}), 400
        
    new_case = Case(title=title, description=description, severity=severity)
    db.session.add(new_case)
    db.session.commit()
    
    return jsonify(new_case.to_dict()), 201

@bp.route('/cases/<int:id>', methods=['PUT'])
@jwt_required()
def update_case(id):
    case = db.session.get(Case, id)
    if not case:
        return jsonify({"message": "Case not found"}), 404
        
    data = request.get_json()
    if 'title' in data:
        case.title = data['title']
    if 'description' in data:
        case.description = data['description']
    if 'severity' in data:
        case.severity = data['severity']
    if 'status' in data:
        case.status = data['status']
    if 'assignee_id' in data:
        # Validate assignee exists or is None
        assignee_id = data['assignee_id']
        if assignee_id is not None:
            user = db.session.get(User, assignee_id)
            if not user:
                return jsonify({"message": "Assignee not found"}), 400
        case.assignee_id = assignee_id
        
    db.session.commit()
    return jsonify(case.to_dict()), 200

@bp.route('/cases/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_case(id):
    claims = get_jwt()
    if claims.get('role') != 'Admin':
        return jsonify({"message": "Admins only!"}), 403
        
    case = db.session.get(Case, id)
    if not case:
        return jsonify({"message": "Case not found"}), 404
        
    db.session.delete(case)
    db.session.commit()
    return jsonify({"message": "Case deleted"}), 200
