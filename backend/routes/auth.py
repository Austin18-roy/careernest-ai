from functools import wraps
from flask import Blueprint, request, jsonify, current_app, g
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from database import db
from models import User, JobSeekerProfile

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _get_serializer():
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="careernest-auth")


def generate_token(user_id: int) -> str:
    return _get_serializer().dumps({"user_id": user_id})


def verify_token(token: str, max_age: int = 86400 * 7):
    try:
        data = _get_serializer().loads(token, max_age=max_age)
        return data.get("user_id")
    except (BadSignature, SignatureExpired):
        return None


def login_required(role=None):
    """Decorator to require a valid Bearer token and optionally a specific user role."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "")
            if not auth_header.startswith("Bearer "):
                return jsonify({"error": "Authentication required."}), 401
            token = auth_header.split(" ", 1)[1].strip()
            user_id = verify_token(token)
            if not user_id:
                return jsonify({"error": "Invalid or expired session. Please log in again."}), 401
            user = db.session.get(User, user_id)
            if not user:
                return jsonify({"error": "User not found."}), 401
            if role and user.role != role:
                return jsonify({"error": "Access denied for your account role."}), 403
            g.current_user = user
            return fn(*args, **kwargs)
        return wrapper
    return decorator


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "job_seeker").strip()
    company_name = (data.get("company_name") or "").strip()
    headline = (data.get("headline") or "").strip()

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role not in ("job_seeker", "employer"):
        return jsonify({"error": "Role must be job_seeker or employer."}), 400
    if role == "employer" and not company_name:
        return jsonify({"error": "Company name is required for employer accounts."}), 400

    existing = User.query.filter_by(email=email).first()
    if existing:
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        name=name,
        email=email,
        role=role,
        company_name=company_name if role == "employer" else "",
        headline=headline or (f"{company_name} HR" if role == "employer" else "Student / Job Seeker"),
    )
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    if role == "job_seeker":
        profile = JobSeekerProfile(user_id=user.id)
        db.session.add(profile)

    db.session.commit()
    token = generate_token(user.id)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = generate_token(user.id)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@login_required()
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200
