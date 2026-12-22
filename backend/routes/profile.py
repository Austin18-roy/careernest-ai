import os
import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g, current_app, send_file
from werkzeug.utils import secure_filename
from database import db
from models import JobSeekerProfile, Skill, Education, Experience
from routes.auth import login_required
from resume_parser import extract_text_from_pdf, extract_skills_from_text

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


def compute_profile_completion(user) -> dict:
    """Calculate profile completion percentage and next suggested action."""
    profile = user.profile
    checks = [
        ("name", bool(user.name and user.email), "Add your name and email"),
        ("phone_location", bool(profile and profile.phone and profile.location), "Add phone and preferred location"),
        ("github", bool(profile and profile.github_url), "Add GitHub profile URL"),
        ("education", len(user.education) > 0, "Add your education details"),
        ("experience", len(user.experience) > 0, "Add an internship or academic project"),
        ("skills", len(user.skills) >= 3, "Add at least 3 technical skills"),
        ("resume", bool(profile and profile.resume_filename), "Upload your PDF resume"),
    ]
    completed = sum(1 for _, ok, _ in checks if ok)
    percentage = round((completed / len(checks)) * 100)
    next_tip = next((tip for _, ok, tip in checks if not ok), "Your profile is complete!")
    return {
        "percentage": percentage,
        "completed_items": completed,
        "total_items": len(checks),
        "next_tip": next_tip,
    }


@profile_bp.route("", methods=["GET"])
@login_required(role="job_seeker")
def get_profile():
    user = g.current_user
    if not user.profile:
        user.profile = JobSeekerProfile(user_id=user.id)
        db.session.add(user.profile)
        db.session.commit()

    return jsonify({
        "user": user.to_dict(),
        "profile": user.profile.to_dict(),
        "skills": [s.to_dict() for s in user.skills],
        "education": [e.to_dict() for e in user.education],
        "experience": [ex.to_dict() for ex in user.experience],
        "completion": compute_profile_completion(user),
    }), 200


@profile_bp.route("", methods=["PUT"])
@login_required(role="job_seeker")
def update_personal_info():
    user = g.current_user
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    headline = (data.get("headline") or "").strip()
    phone = (data.get("phone") or "").strip()
    location = (data.get("location") or "").strip()
    github_url = (data.get("github_url") or "").strip()
    summary = (data.get("summary") or "").strip()

    if not name:
        return jsonify({"error": "Full name is required."}), 400

    user.name = name
    if "headline" in data:
        user.headline = headline

    if not user.profile:
        user.profile = JobSeekerProfile(user_id=user.id)
        db.session.add(user.profile)

    user.profile.phone = phone
    user.profile.location = location
    user.profile.github_url = github_url
    user.profile.summary = summary
    db.session.commit()

    return jsonify({
        "message": "Profile details saved.",
        "user": user.to_dict(),
        "profile": user.profile.to_dict(),
        "completion": compute_profile_completion(user),
    }), 200


@profile_bp.route("/skills", methods=["POST"])
@login_required(role="job_seeker")
def add_skill():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    proficiency = (data.get("proficiency") or "Intermediate").strip()

    if not name:
        return jsonify({"error": "Skill name is required."}), 400

    existing = next((s for s in user.skills if s.name.lower() == name.lower()), None)
    if existing:
        return jsonify({"error": f"Skill '{existing.name}' is already added."}), 409

    skill = Skill(user_id=user.id, name=name, proficiency=proficiency)
    db.session.add(skill)
    db.session.commit()

    return jsonify({
        "skill": skill.to_dict(),
        "completion": compute_profile_completion(user),
    }), 201


@profile_bp.route("/skills/<int:skill_id>", methods=["DELETE"])
@login_required(role="job_seeker")
def delete_skill(skill_id):
    user = g.current_user
    skill = Skill.query.filter_by(id=skill_id, user_id=user.id).first()
    if not skill:
        return jsonify({"error": "Skill not found."}), 404

    db.session.delete(skill)
    db.session.commit()
    return jsonify({
        "message": "Skill removed.",
        "completion": compute_profile_completion(user),
    }), 200


@profile_bp.route("/education", methods=["POST"])
@login_required(role="job_seeker")
def add_education():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    degree = (data.get("degree") or "").strip()
    institution = (data.get("institution") or "").strip()
    location = (data.get("location") or "").strip()
    year_range = (data.get("year_range") or "").strip()
    score = (data.get("score") or "").strip()

    if not degree or not institution:
        return jsonify({"error": "Degree and institution are required."}), 400

    edu = Education(
        user_id=user.id,
        degree=degree,
        institution=institution,
        location=location,
        year_range=year_range,
        score=score,
    )
    db.session.add(edu)
    db.session.commit()
    return jsonify({
        "education": edu.to_dict(),
        "completion": compute_profile_completion(user),
    }), 201


@profile_bp.route("/education/<int:edu_id>", methods=["DELETE"])
@login_required(role="job_seeker")
def delete_education(edu_id):
    user = g.current_user
    edu = Education.query.filter_by(id=edu_id, user_id=user.id).first()
    if not edu:
        return jsonify({"error": "Education entry not found."}), 404

    db.session.delete(edu)
    db.session.commit()
    return jsonify({
        "message": "Education entry removed.",
        "completion": compute_profile_completion(user),
    }), 200


@profile_bp.route("/experience", methods=["POST"])
@login_required(role="job_seeker")
def add_experience():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    organization = (data.get("organization") or "").strip()
    duration = (data.get("duration") or "").strip()
    description = (data.get("description") or "").strip()

    if not title:
        return jsonify({"error": "Role or project title is required."}), 400

    exp = Experience(
        user_id=user.id,
        title=title,
        organization=organization,
        duration=duration,
        description=description,
    )
    db.session.add(exp)
    db.session.commit()
    return jsonify({
        "experience": exp.to_dict(),
        "completion": compute_profile_completion(user),
    }), 201


@profile_bp.route("/experience/<int:exp_id>", methods=["DELETE"])
@login_required(role="job_seeker")
def delete_experience(exp_id):
    user = g.current_user
    exp = Experience.query.filter_by(id=exp_id, user_id=user.id).first()
    if not exp:
        return jsonify({"error": "Experience entry not found."}), 404

    db.session.delete(exp)
    db.session.commit()
    return jsonify({
        "message": "Experience entry removed.",
        "completion": compute_profile_completion(user),
    }), 200


def _is_safe_user_resume_path(path: str, upload_dir: str, user_id: int) -> bool:
    if not path:
        return False
    real_upload = os.path.realpath(upload_dir)
    real_target = os.path.realpath(path)
    in_upload_dir = os.path.commonpath([real_upload, real_target]) == real_upload
    return in_upload_dir and os.path.basename(real_target).startswith(f"user_{user_id}_")


@profile_bp.route("/resume", methods=["POST"])
@login_required(role="job_seeker")
def upload_resume():
    user = g.current_user
    if "resume" not in request.files:
        return jsonify({"error": "Please select a PDF file to upload."}), 400

    file = request.files["resume"]
    if not file or not file.filename:
        return jsonify({"error": "No file selected."}), 400

    filename = secure_filename(file.filename)
    if not filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF (.pdf) files are supported for text extraction."}), 400

    header = file.stream.read(5)
    file.stream.seek(0)
    if header != b"%PDF-":
        return jsonify({"error": "Invalid PDF file. Please upload a valid PDF document."}), 400

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)
    saved_name = f"user_{user.id}_{uuid.uuid4().hex[:8]}_{filename}"
    saved_path = os.path.join(upload_dir, saved_name)
    file.save(saved_path)

    file_size_kb = max(1, round(os.path.getsize(saved_path) / 1024))

    try:
        extracted_text = extract_text_from_pdf(saved_path)
    except Exception:
        current_app.logger.exception("Failed to parse uploaded PDF for user_id=%s", user.id)
        if os.path.exists(saved_path):
            os.remove(saved_path)
        return jsonify({"error": "Could not read PDF file. Please ensure it is a valid, unencrypted PDF."}), 400

    if not extracted_text or not extracted_text.strip():
        if os.path.exists(saved_path):
            os.remove(saved_path)
        return jsonify({
            "error": "No readable text found in this PDF. Please upload a text-based PDF resume."
        }), 400

    extracted_skills = extract_skills_from_text(extracted_text)
    old_path = user.profile.resume_path if user.profile and user.profile.resume_path else ""

    try:
        if not user.profile:
            user.profile = JobSeekerProfile(user_id=user.id)
            db.session.add(user.profile)

        user.profile.resume_filename = filename
        user.profile.resume_path = saved_path
        user.profile.resume_size_kb = file_size_kb
        user.profile.resume_uploaded_at = datetime.now(timezone.utc)
        user.profile.resume_text = extracted_text

        existing_lower = {s.name.lower() for s in user.skills}
        newly_added = []
        for skill_name in extracted_skills:
            if skill_name.lower() not in existing_lower:
                new_skill = Skill(user_id=user.id, name=skill_name, proficiency="Intermediate")
                db.session.add(new_skill)
                existing_lower.add(skill_name.lower())
                newly_added.append(skill_name)

        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Database error saving resume for user_id=%s", user.id)
        if os.path.exists(saved_path):
            os.remove(saved_path)
        return jsonify({"error": "Could not save resume details. Please try again."}), 500

    # Delete previous file only after new file is saved, parsed, and committed
    if old_path and old_path != saved_path and _is_safe_user_resume_path(old_path, upload_dir, user.id):
        if os.path.isfile(old_path):
            try:
                os.remove(old_path)
            except OSError:
                current_app.logger.warning("Could not remove previous resume file for user_id=%s", user.id)

    return jsonify({
        "message": "Resume uploaded and parsed successfully.",
        "profile": user.profile.to_dict(),
        "extracted_skills": extracted_skills,
        "newly_added_skills": newly_added,
        "skills": [s.to_dict() for s in user.skills],
        "completion": compute_profile_completion(user),
    }), 200


@profile_bp.route("/resume/download", methods=["GET"])
@login_required(role="job_seeker")
def download_resume():
    user = g.current_user
    if not user.profile or not user.profile.resume_path or not user.profile.resume_filename:
        return jsonify({"error": "No resume uploaded."}), 404

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    stored_path = user.profile.resume_path
    if not _is_safe_user_resume_path(stored_path, upload_dir, user.id):
        return jsonify({"error": "Resume file not found."}), 404

    real_path = os.path.realpath(stored_path)
    if not os.path.isfile(real_path):
        return jsonify({"error": "Resume file not found."}), 404

    return send_file(
        real_path,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=user.profile.resume_filename,
    )
