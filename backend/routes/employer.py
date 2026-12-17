from flask import Blueprint, request, jsonify, g
from database import db, parse_salary_bounds
from models import Job, Application
from routes.auth import login_required
from recommendation import calculate_job_matches

employer_bp = Blueprint("employer", __name__, url_prefix="/api/employer")

VALID_STATUSES = {"Pending", "Reviewed", "Shortlisted", "Rejected"}
VALID_JOB_TYPES = {"Internship", "Full-time"}
VALID_JOB_STATUSES = {"Active", "Closing Soon", "Closed"}
VALID_WORK_MODES = {"On-site", "Hybrid", "Remote"}


def _parse_int(val, default):
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


@employer_bp.route("/dashboard", methods=["GET"])
@login_required(role="employer")
def employer_dashboard():
    employer = g.current_user
    jobs = Job.query.filter_by(employer_id=employer.id).order_by(Job.created_at.desc()).all()

    job_list = []
    total_applicants = 0
    shortlisted_count = 0
    high_match_count = 0

    for job in jobs:
        apps = Application.query.filter_by(job_id=job.id).all()
        total_applicants += len(apps)
        shortlisted_count += sum(1 for a in apps if a.status == "Shortlisted")
        high_match_count += sum(1 for a in apps if (a.match_score or 0) >= 80)

        job_data = job.to_dict()
        job_data["applicant_count"] = len(apps)
        job_list.append(job_data)

    active_count = sum(1 for j in jobs if j.status != "Closed")
    closing_soon_count = sum(1 for j in jobs if j.status == "Closing Soon")

    return jsonify({
        "stats": {
            "active_jobs": active_count,
            "closing_soon": closing_soon_count,
            "total_applicants": total_applicants,
            "shortlisted": shortlisted_count,
            "high_match_applicants": high_match_count,
        },
        "jobs": job_list,
    }), 200


@employer_bp.route("/jobs", methods=["POST"])
@login_required(role="employer")
def create_job():
    employer = g.current_user
    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    location = (data.get("location") or "").strip()
    job_type = (data.get("job_type") or "Internship").strip()
    work_mode = (data.get("work_mode") or "On-site").strip()
    industry = (data.get("industry") or "Software & IT").strip()
    experience_level = (data.get("experience_level") or "Fresher").strip()
    salary_range = (data.get("salary_range") or "").strip()
    required_skills = (data.get("required_skills") or "").strip()
    qualifications = (data.get("qualifications") or "").strip()
    responsibilities = (data.get("responsibilities") or "").strip()
    benefits = (data.get("benefits") or "").strip()
    description = (data.get("description") or "").strip()
    status = (data.get("status") or "Active").strip()

    total_openings = _parse_int(data.get("total_openings"), 1)
    positions_filled = _parse_int(data.get("positions_filled"), 0)

    if not title or not location or not salary_range or not required_skills:
        return jsonify({"error": "Job title, location, salary, and required skills are required."}), 400
    if job_type not in VALID_JOB_TYPES:
        return jsonify({"error": "Job type must be Internship or Full-time."}), 400
    if work_mode not in VALID_WORK_MODES:
        return jsonify({"error": "Work mode must be On-site, Hybrid, or Remote."}), 400
    if status not in VALID_JOB_STATUSES:
        return jsonify({"error": "Status must be Active, Closing Soon, or Closed."}), 400
    if total_openings < 1:
        return jsonify({"error": "Total openings must be at least 1."}), 400
    if positions_filled < 0 or positions_filled > total_openings:
        return jsonify({"error": "Positions filled must be between 0 and total openings."}), 400

    parsed_min, parsed_max = parse_salary_bounds(salary_range)
    salary_min = _parse_int(data.get("salary_min"), parsed_min)
    salary_max = _parse_int(data.get("salary_max"), parsed_max)

    if positions_filled >= total_openings:
        status = "Closed"

    job = Job(
        employer_id=employer.id,
        title=title,
        company=employer.company_name or employer.name,
        location=location,
        job_type=job_type,
        work_mode=work_mode,
        industry=industry,
        experience_level=experience_level,
        salary_range=salary_range,
        salary_min=salary_min,
        salary_max=salary_max,
        required_skills=required_skills,
        qualifications=qualifications,
        responsibilities=responsibilities,
        benefits=benefits,
        description=description,
        total_openings=total_openings,
        positions_filled=positions_filled,
        status=status,
    )
    db.session.add(job)
    db.session.commit()

    job_data = job.to_dict()
    job_data["applicant_count"] = 0
    return jsonify({"message": "Job posting published.", "job": job_data}), 201


@employer_bp.route("/jobs/<int:job_id>", methods=["PUT"])
@login_required(role="employer")
def update_job(job_id):
    employer = g.current_user
    job = Job.query.filter_by(id=job_id, employer_id=employer.id).first()
    if not job:
        return jsonify({"error": "Job posting not found."}), 404

    data = request.get_json(silent=True) or {}
    title = (data.get("title") or job.title).strip()
    location = (data.get("location") or job.location).strip()
    salary_range = (data.get("salary_range") or job.salary_range).strip()
    required_skills = (data.get("required_skills") or job.required_skills).strip()

    if not title or not location or not salary_range or not required_skills:
        return jsonify({"error": "Title, location, salary, and required skills cannot be empty."}), 400

    job_type = (data.get("job_type") or job.job_type).strip()
    work_mode = (data.get("work_mode") or job.work_mode or "On-site").strip()
    status = (data.get("status") or job.status).strip()
    total_openings = _parse_int(data.get("total_openings"), job.total_openings if job.total_openings is not None else 1)
    positions_filled = _parse_int(data.get("positions_filled"), job.positions_filled if job.positions_filled is not None else 0)

    if job_type not in VALID_JOB_TYPES:
        return jsonify({"error": "Job type must be Internship or Full-time."}), 400
    if work_mode not in VALID_WORK_MODES:
        return jsonify({"error": "Work mode must be On-site, Hybrid, or Remote."}), 400
    if status not in VALID_JOB_STATUSES:
        return jsonify({"error": "Status must be Active, Closing Soon, or Closed."}), 400
    if total_openings < 1:
        return jsonify({"error": "Total openings must be at least 1."}), 400
    if positions_filled < 0 or positions_filled > total_openings:
        return jsonify({"error": "Positions filled must be between 0 and total openings."}), 400

    parsed_min, parsed_max = parse_salary_bounds(salary_range)

    job.title = title
    job.location = location
    job.job_type = job_type
    job.work_mode = work_mode
    job.industry = (data.get("industry") or job.industry or "Software & IT").strip()
    job.experience_level = (data.get("experience_level") or job.experience_level).strip()
    job.salary_range = salary_range
    job.salary_min = _parse_int(data.get("salary_min"), parsed_min)
    job.salary_max = _parse_int(data.get("salary_max"), parsed_max)
    job.required_skills = required_skills
    job.qualifications = (data.get("qualifications") if "qualifications" in data else job.qualifications or "").strip()
    job.responsibilities = (data.get("responsibilities") if "responsibilities" in data else job.responsibilities or "").strip()
    job.benefits = (data.get("benefits") if "benefits" in data else job.benefits or "").strip()
    job.description = (data.get("description") if "description" in data else job.description or "").strip()
    job.total_openings = total_openings
    job.positions_filled = positions_filled
    job.status = "Closed" if positions_filled >= total_openings else status

    db.session.commit()
    job_data = job.to_dict()
    job_data["applicant_count"] = Application.query.filter_by(job_id=job.id).count()
    return jsonify({"message": "Job posting updated.", "job": job_data}), 200


@employer_bp.route("/jobs/<int:job_id>/vacancies", methods=["PATCH"])
@login_required(role="employer")
def update_vacancies(job_id):
    employer = g.current_user
    job = Job.query.filter_by(id=job_id, employer_id=employer.id).first()
    if not job:
        return jsonify({"error": "Job posting not found."}), 404

    data = request.get_json(silent=True) or {}
    total_openings = _parse_int(
        data.get("total_openings"),
        job.total_openings if job.total_openings is not None else 1,
    )
    positions_filled = _parse_int(
        data.get("positions_filled"),
        job.positions_filled if job.positions_filled is not None else 0,
    )

    if total_openings < 1:
        return jsonify({"error": "Total openings must be at least 1."}), 400
    if positions_filled < 0 or positions_filled > total_openings:
        return jsonify({"error": "Positions filled cannot be negative or exceed total openings."}), 400

    job.total_openings = total_openings
    job.positions_filled = positions_filled
    if positions_filled >= total_openings:
        job.status = "Closed"
    elif job.status == "Closed" and data.get("reopen"):
        job.status = "Active"

    db.session.commit()
    job_data = job.to_dict()
    job_data["applicant_count"] = Application.query.filter_by(job_id=job.id).count()
    msg = (
        f"Vacancies updated ({positions_filled}/{total_openings} filled). Job automatically closed."
        if job.status == "Closed"
        else f"Vacancies updated ({job.remaining_openings} remaining)."
    )
    return jsonify({"message": msg, "job": job_data}), 200


@employer_bp.route("/jobs/<int:job_id>", methods=["DELETE"])
@login_required(role="employer")
def delete_job(job_id):
    employer = g.current_user
    job = Job.query.filter_by(id=job_id, employer_id=employer.id).first()
    if not job:
        return jsonify({"error": "Job posting not found."}), 404

    db.session.delete(job)
    db.session.commit()
    return jsonify({"message": "Job posting deleted."}), 200


@employer_bp.route("/jobs/<int:job_id>/applicants", methods=["GET"])
@login_required(role="employer")
def view_applicants(job_id):
    employer = g.current_user
    job = Job.query.filter_by(id=job_id, employer_id=employer.id).first()
    if not job:
        return jsonify({"error": "Job posting not found."}), 404

    applications = Application.query.filter_by(job_id=job.id).all()
    applicants = []

    for app in applications:
        candidate = app.applicant
        if not candidate:
            continue
        match_result = calculate_job_matches(
            user=candidate,
            profile=candidate.profile,
            skills=candidate.skills,
            education_list=candidate.education,
            experience_list=candidate.experience,
            jobs=[job],
        ).get(job.id, {})

        live_score = match_result.get("match_score", app.match_score or 0)
        # Keep stored application match_score synchronized
        if app.match_score != live_score:
            app.match_score = live_score

        applicants.append({
            "application_id": app.id,
            "status": app.status,
            "applied_at": app.applied_at.isoformat() if app.applied_at else None,
            "match_score": live_score,
            "matching_skills": match_result.get("matching_skills", []),
            "missing_skills": match_result.get("missing_skills", []),
            "candidate": {
                "id": candidate.id,
                "name": candidate.name,
                "email": candidate.email,
                "headline": candidate.headline,
                "profile": candidate.profile.to_dict() if candidate.profile else {},
                "skills": [s.to_dict() for s in candidate.skills],
                "education": [e.to_dict() for e in candidate.education],
                "experience": [ex.to_dict() for ex in candidate.experience],
            },
        })

    db.session.commit()
    applicants.sort(key=lambda a: a["match_score"], reverse=True)

    return jsonify({
        "job": job.to_dict(),
        "applicants": applicants,
    }), 200


@employer_bp.route("/applications/<int:application_id>/status", methods=["PATCH"])
@login_required(role="employer")
def update_application_status(application_id):
    employer = g.current_user
    application = db.session.get(Application, application_id)
    if not application or not application.job or application.job.employer_id != employer.id:
        return jsonify({"error": "Application not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()
    if new_status not in VALID_STATUSES:
        return jsonify({"error": f"Status must be one of: {', '.join(sorted(VALID_STATUSES))}."}), 400

    application.status = new_status
    db.session.commit()
    return jsonify({
        "message": f"Application status updated to {new_status}.",
        "application": application.to_dict(),
    }), 200
