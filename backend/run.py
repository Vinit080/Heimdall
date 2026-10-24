import os
from app import create_app, db, socketio

app = create_app(os.getenv('FLASK_CONFIG') or 'default')

with app.app_context():
    try:
        db.create_all()
        db.session.execute(db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES roles(id)"))
        db.session.commit()
    except Exception as e:
        app.logger.warning(f"Startup db.create_all notice: {e}")

if __name__ == '__main__':
    is_debug = os.getenv('FLASK_DEBUG', 'false').lower() in ('true', '1')
    use_reloader = os.getenv('FLASK_USE_RELOADER', 'false').lower() in ('true', '1')
    host = os.getenv('FLASK_HOST', '0.0.0.0')
    port = int(os.getenv('FLASK_PORT', 8080))
    print(f"Backend server is starting on http://localhost:{port} (host={host}) ...", flush=True)
    socketio.run(app, host=host, port=port, debug=is_debug, use_reloader=use_reloader, allow_unsafe_werkzeug=True)
