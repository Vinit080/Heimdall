from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.api import bp
from app.models.integration import MailIntegration, SecurityConfig
from app import db


def _get_uid():
    identity = get_jwt_identity()
    if isinstance(identity, dict):
        return int(identity.get('id', 0))
    try:
        return int(identity)
    except (ValueError, TypeError):
        return 0


@bp.route('/integrations/mail', methods=['GET'])
@jwt_required()
def get_mail_integrations():
    user_id = _get_uid()
    integrations = MailIntegration.query.filter_by(user_id=user_id).all()
    return jsonify([i.to_dict() for i in integrations]), 200


@bp.route('/integrations/mail', methods=['POST'])
@jwt_required()
def add_mail_integration():
    user_id = _get_uid()
    data = request.get_json() or {}
    
    imap_server = data.get('imap_server')
    imap_user = data.get('imap_user')
    imap_password = data.get('imap_password')
    
    if not all([imap_server, imap_user, imap_password]):
        return jsonify({"message": "All fields are required"}), 400
        
    integration = MailIntegration(
        user_id=user_id,
        imap_server=imap_server,
        imap_user=imap_user,
        imap_password=imap_password
    )
    
    db.session.add(integration)
    db.session.commit()
    
    return jsonify(integration.to_dict()), 201


@bp.route('/integrations/mail/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_mail_integration(id):
    user_id = _get_uid()
    integration = db.session.get(MailIntegration, id)
    
    if not integration or int(integration.user_id) != user_id:
        return jsonify({"message": "Integration not found"}), 404
        
    db.session.delete(integration)
    db.session.commit()
    return jsonify({"message": "Integration deleted"}), 200


@bp.route('/integrations/configs', methods=['GET'])
@jwt_required()
def get_security_configs():
    user_id = _get_uid()
    configs = SecurityConfig.query.filter_by(user_id=user_id).all()
    result = {}
    for c in configs:
        result[c.provider] = c.get_config()
    return jsonify(result), 200


@bp.route('/integrations/configs', methods=['POST'])
@jwt_required()
def save_security_config():
    user_id = _get_uid()
    data = request.get_json() or {}
    provider = data.get('provider')
    config_dict = data.get('config', {})

    if not provider:
        return jsonify({"message": "Provider is required"}), 400

    sec_config = SecurityConfig.query.filter_by(user_id=user_id, provider=provider).first()
    if not sec_config:
        sec_config = SecurityConfig(user_id=user_id, provider=provider)
        db.session.add(sec_config)

    sec_config.set_config(config_dict)
    db.session.commit()

    return jsonify({"message": f"{provider.capitalize()} configuration saved to encrypted vault.", "provider": provider}), 200
