import os
from pathlib import Path
from app import create_app, mount_frontend

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app = create_app(os.getenv("FLASK_CONFIG", "development"))
if os.getenv("SERVE_FRONTEND", "1") == "1" and (DIST / "index.html").is_file():
    mount_frontend(app, DIST)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("FLASK_PORT", "8080")), threaded=True)
