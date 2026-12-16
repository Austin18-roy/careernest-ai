from flask import Blueprint, request, jsonify, g
from database import db
from models import Job, Application, SavedJob
from routes.auth import login_required
from routes.profile import compute_profile_completion
from recommendation import calculate_job_matches

jobs_bp = Blueprint("jobs", __name__, url_prefix="/api")


def _serialize_job_with_match(job, match_info, saved_ids, applied_map):
    data = job.to_dict()
    data["match_score"] = match_info.get("match_score", 0)
    data["matching_skills"] = match_info.get("matching_skills", [])
    data["missing_skills"] = match_info.get("missing_skills", [])
    data["is_saved"] = job.id in saved_ids
    data["is_applied"] = job.id in applied_map
    data["application_status"] = applied_map.get(job.id)
    return data


@jobs_bp.route("/jobs", methods=["GET"])
@login_required(role="job_seeker")
def list_jobs():
    user = g.current_user
    keyword = (request.args.get("keyword") or "").strip().lower()
    location = (request.args.get("location") or "").strip().lower()
    job_type = (request.args.get("job_type") or "").strip().lower()
    experience = (request.args.get("experience") or "").strip().lower()
    salary = (request.args.get("salary") or "").strip().lower()

    all_jobs = Job.query.filter(Job.status != "Closed").order_by(Job.created_at.desc()).all()

    # Compute TF-IDF match scores against all active jobs
    matches = calculate_job_matches(
        user=user,
        profile=user.profile,
        skills=user.skills,
        education_list=user.education,
        experience_list=user.experience,
        jobs=all_jobs,
    )

    saved_ids = {s.job_id for s in user.saved_jobs}
    applied_map = {a.job_id: a.status for a in user.applications}

    filtered = []
    for job in all_jobs:
        if keyword:
            haystack = f"{job.title} {job.company} {job.required_skills} {job.description} {job.location}".lower()
            if keyword not in haystack:
                continue
        if location and location not in job.location.lower():
            continue
        if job_type and job_type != job.job_type.lower():
            continue
        if experience and experience not in job.experience_level.lower():
            continue
        if salary:
            sal_lower = job.salary_range.lower()
            if salary == "stipend" and "month" not in sal_lower and "mo" not in sal_lower:
                continue
            if salary == "lpa" and "lpa" not in sal_lower:
                continue

        filtered.append(_serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map))

    # Sort by highest match score first
    filtered.sort(key=lambda j: j["match_score"], reverse=True)

    return jsonify({
        "jobs": filtered,
        "total_available": len(all_jobs),
        "saved_count": len(saved_ids),
        "applications_count": len(applied_map),
    }), 200


@jobs_bp.route("/jobs/dashboard", methods=["GET"])
@login_required(role="job_seeker")
def dashboard_summary():
    user = g.current_user
    all_jobs = Job.query.filter(Job.status != "Closed").order_by(Job.created_at.desc()).all()
    matches = calculate_job_matches(
        user=user,
        profile=user.profile,
        skills=user.skills,
        education_list=user.education,
        experience_list=user.experience,
        jobs=all_jobs,
    )

    saved_ids = {s.job_id for s in user.saved_jobs}
    applied_map = {a.job_id: a.status for a in user.applications}

    ranked_jobs = [
        _serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map)
        for job in all_jobs
    ]
    ranked_jobs.sort(key=lambda j: j["match_score"], reverse=True)

    top_jobs = ranked_jobs[:3]

    # Collect missing skills from top 5 recommended jobs
    missing_pool = []
    seen_missing = set()
    for job_data in ranked_jobs[:5]:
        for ms in job_data["missing_skills"]:
            if ms.lower() not in seen_missing:
                seen_missing.add(ms.lower())
                missing_pool.append(ms)

    apps = (
        Application.query.filter_by(user_id=user.id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    recent_apps = []
    for app in apps[:4]:
        recent_apps.append({
            "id": app.id,
            "job_id": app.job_id,
            "job_title": app.job.title if app.job else "Unknown Role",
            "company": app.job.company if app.job else "",
            "location": app.job.location if app.job else "",
            "status": app.status,
            "match_score": app.match_score,
            "applied_at": app.applied_at.isoformat() if app.applied_at else None,
        })

    in_review_count = sum(1 for a in apps if a.status in ("Pending", "Reviewed"))
    shortlisted_count = sum(1 for a in apps if a.status == "Shortlisted")

    return jsonify({
        "user": user.to_dict(),
        "profile": user.profile.to_dict() if user.profile else {},
        "completion": compute_profile_completion(user),
        "stats": {
            "recommended_count": len(all_jobs),
            "applications_count": len(apps),
            "in_review_count": in_review_count,
            "shortlisted_count": shortlisted_count,
            "saved_count": len(saved_ids),
        },
        "recommended_jobs": top_jobs,
        "recent_applications": recent_apps,
        "skills": [s.to_dict() for s in user.skills[:6]],
        "missing_skills": missing_pool[:5],
    }), 200


@jobs_bp.route("/jobs/<int:job_id>/save", methods=["POST"])
@login_required(role="job_seeker")
def save_job(job_id):
    user = g.current_user
    job = db.session.get(Job, job_id)
    if not job:
        return jsonify({"error": "Job not found."}), 404

    existing = SavedJob.query.filter_by(user_id=user.id, job_id=job_id).first()
    if existing:
        return jsonify({"message": "Job is already saved.", "is_saved": True}), 200

    saved = SavedJob(user_id=user.id, job_id=job_id)
    db.session.add(saved)
    db.session.commit()
    return jsonify({"message": "Job saved.", "is_saved": True}), 201


@jobs_bp.route("/jobs/<int:job_id>/save", methods=["DELETE"])
@login_required(role="job_seeker")
def unsave_job(job_id):
    user = g.current_user
    saved = SavedJob.query.filter_by(user_id=user.id, job_id=job_id).first()
    if not saved:
        return jsonify({"message": "Job was not saved.", "is_saved": False}), 200

    db.session.delete(saved)
    db.session.commit()
    return jsonify({"message": "Removed from saved jobs.", "is_saved": False}), 200


@jobs_bp.route("/jobs/saved", methods=["GET"])
@login_required(role="job_seeker")
def list_saved_jobs():
    user = g.current_user
    saved_entries = (
        SavedJob.query.filter_by(user_id=user.id)
        .order_by(SavedJob.saved_at.desc())
        .all()
    )
    jobs = [entry.job for entry in saved_entries if entry.job]
    matches = calculate_job_matches(
        user=user,
        profile=user.profile,
        skills=user.skills,
        education_list=user.education,
        experience_list=user.experience,
        jobs=jobs,
    )
    saved_ids = {j.id for j in jobs}
    applied_map = {a.job_id: a.status for a in user.applications}

    result = [
        _serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map)
        for job in jobs
    ]
    return jsonify({"saved_jobs": result}), 200


@jobs_bp.route("/jobs/sidebar-meta", methods=["GET"])
@login_required(role="job_seeker")
def sidebar_meta():
    user = g.current_user
    jobs_count = Job.query.filter(Job.status != "Closed").count()
    applications_count = Application.query.filter_by(user_id=user.id).count()
    saved_count = SavedJob.query.filter_by(user_id=user.id).count()
    resume_filename = user.profile.resume_filename if user.profile and user.profile.resume_filename else ""
    return jsonify({
        "jobs": jobs_count,
        "applications": applications_count,
        "saved": saved_count,
        "resume_filename": resume_filename,
    }), 200


@jobs_bp.route("/jobs/<int:job_id>/apply", methods=["POST"])
@login_required(role="job_seeker")
def apply_for_job(job_id):
    user = g.current_user
    job = db.session.get(Job, job_id)
    if not job:
        return jsonify({"error": "Job not found."}), 404
    if job.status == "Closed":
        return jsonify({"error": "This job posting is closed."}), 400

    existing = Application.query.filter_by(user_id=user.id, job_id=job_id).first()
    if existing:
        return jsonify({"error": "You have already applied for this job."}), 409

    matches = calculate_job_matches(
        user=user,
        profile=user.profile,
        skills=user.skills,
        education_list=user.education,
        experience_list=user.experience,
        jobs=[job],
    )
    match_score = matches.get(job.id, {}).get("match_score", 0)

    application = Application(
        job_id=job.id,
        user_id=user.id,
        status="Pending",
        match_score=match_score,
    )
    db.session.add(application)
    db.session.commit()

    return jsonify({
        "message": f"Application submitted for {job.title}.",
        "application": application.to_dict(),
    }), 201


@jobs_bp.route("/applications", methods=["GET"])
@login_required(role="job_seeker")
def list_applications():
    user = g.current_user
    status_filter = (request.args.get("status") or "").strip()
    search = (request.args.get("search") or "").strip().lower()

    apps = (
        Application.query.filter_by(user_id=user.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    counts = {"All": len(apps), "Pending": 0, "Reviewed": 0, "Shortlisted": 0, "Rejected": 0}
    serialized = []

    for app in apps:
        if app.status in counts:
            counts[app.status] += 1

        job = app.job
        title = job.title if job else "Deleted Job"
        company = job.company if job else ""
        location = job.location if job else ""

        if status_filter and status_filter != "All" and app.status != status_filter:
            continue
        if search:
            haystack = f"{title} {company} {location}".lower()
            if search not in haystack:
                continue

        serialized.append({
            "id": app.id,
            "job_id": app.job_id,
            "job_title": title,
            "company": company,
            "location": location,
            "job_type": job.job_type if job else "",
            "salary_range": job.salary_range if job else "",
            "status": app.status,
            "match_score": app.match_score,
            "applied_at": app.applied_at.isoformat() if app.applied_at else None,
        })

    return jsonify({
        "applications": serialized,
        "counts": counts,
    }), 200
