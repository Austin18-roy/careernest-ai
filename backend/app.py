import os
import sys

base_dir = os.path.abspath(os.path.dirname(__file__))
if base_dir not in sys.path:
    sys.path.insert(0, base_dir)

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from database import db, migrate_database
from routes.auth import auth_bp
from routes.profile import profile_bp
from routes.jobs import jobs_bp
from routes.employer import employer_bp
from seed import seed_database


def create_app():
    frontend_dist = os.path.abspath(os.path.join(base_dir, "..", "frontend", "dist"))

    app = Flask(__name__)

    is_vercel = bool(os.environ.get("VERCEL"))
    db_path = "/tmp/careernest.db" if is_vercel else os.path.join(base_dir, "careernest.db")
    upload_dir = "/tmp/uploads" if is_vercel else os.path.join(base_dir, "uploads")

    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "careernest-college-project-secret-key")
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_path}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["UPLOAD_FOLDER"] = upload_dir
    app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB limit

    CORS(app, resources={r"/api/*": {"origins": "*"}})
    db.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(jobs_bp)
    app.register_blueprint(employer_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "app": "CareerNest"}), 200

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path.startswith("api/"):
            return jsonify({"error": "Endpoint not found."}), 404
        full_path = os.path.join(frontend_dist, path)
        if path and os.path.isfile(full_path):
            return send_from_directory(frontend_dist, path)
        index_path = os.path.join(frontend_dist, "index.html")
        if os.path.isfile(index_path):
            return send_from_directory(frontend_dist, "index.html")
        return jsonify({"message": "Frontend not built yet. Run 'cd frontend && npm run build'."}), 200

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"error": "File is too large. Maximum allowed size is 5 MB."}), 413

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        if isinstance(err, HTTPException):
            return jsonify({"error": err.description}), err.code
        app.logger.exception("Unhandled server error: %s", err)
        return jsonify({"error": "An internal server error occurred."}), 500

    with app.app_context():
        os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
        db.create_all()
        migrate_database(db.engine)
        seed_database()

    return app


app = create_app()

if __name__ == "__main__":
    debug_mode = os.environ.get("FLASK_DEBUG", "0") == "1"
    port = int(os.environ.get("PORT", 5001))
    app.run(host="127.0.0.1", port=port, debug=debug_mode)
