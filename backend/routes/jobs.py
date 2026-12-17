import re
from flask import Blueprint, request, jsonify, g
from database import db
from models import Job, Application, SavedJob
from routes.auth import login_required
from routes.profile import compute_profile_completion
from recommendation import calculate_job_matches

jobs_bp = Blueprint("jobs", __name__, url_prefix="/api")


def _keyword_relevance_score(job, keyword: str) -> float:
    """Compute a simple weighted multi-word relevance score across job fields."""
    if not keyword:
        return 0.0
    q = keyword.strip().lower()
    tokens = [t for t in re.split(r"[\s,]+", q) if t]
    if not tokens:
        return 0.0

    title = (job.title or "").lower()
    company = (job.company or "").lower()
    skills = (job.required_skills or "").lower()
    industry = (job.industry or "").lower()
    location = (job.location or "").lower()
    body = f"{job.description or ''} {job.qualifications or ''} {job.responsibilities or ''}".lower()
    full_text = f"{title} {company} {skills} {industry} {location} {body}"

    matched_tokens = 0
    score = 0.0
    for tok in tokens:
        tok_hit = False
        if tok in title:
            score += 4.0
            tok_hit = True
        if tok in skills:
            score += 3.0
            tok_hit = True
        if tok in company:
            score += 2.0
            tok_hit = True
        if tok in industry or tok in location:
            score += 1.5
            tok_hit = True
        if tok in body:
            score += 1.0
            tok_hit = True
        if tok_hit:
            matched_tokens += 1

    if matched_tokens == 0:
        return 0.0

    # Bonus for matching exact phrase or all query tokens
    if q in title:
        score += 6.0
    elif q in full_text:
        score += 3.0
    if matched_tokens == len(tokens) and len(tokens) > 1:
        score += 4.0

    return score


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
    work_mode = (request.args.get("work_mode") or "").strip().lower()
    experience = (request.args.get("experience") or "").strip().lower()
    salary = (request.args.get("salary") or "").strip().lower()
    sort_by = (request.args.get("sort") or "relevance").strip().lower()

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
        kw_score = 0.0
        if keyword:
            kw_score = _keyword_relevance_score(job, keyword)
            if kw_score <= 0:
                continue
        if location and location not in (job.location or "").lower():
            continue
        if job_type and job_type != (job.job_type or "").lower():
            continue
        if work_mode and work_mode != (job.work_mode or "On-site").lower():
            continue
        if experience and experience not in (job.experience_level or "").lower():
            continue
        if salary:
            sal_lower = (job.salary_range or "").lower()
            if salary == "stipend" and "month" not in sal_lower and "mo" not in sal_lower:
                continue
            if salary == "lpa" and "lpa" not in sal_lower:
                continue

        item = _serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map)
        item["_kw_score"] = kw_score
        filtered.append(item)

    if sort_by == "newest":
        filtered.sort(key=lambda j: j.get("created_at") or "", reverse=True)
    elif sort_by == "salary":
        filtered.sort(key=lambda j: (j.get("salary_max") or 0, j["match_score"]), reverse=True)
    else:
        # Relevance: prioritize keyword relevance when searching, then profile match score
        filtered.sort(key=lambda j: (j["_kw_score"], j["match_score"]), reverse=True)

    for item in filtered:
        item.pop("_kw_score", None)

    return jsonify({
        "jobs": filtered,
        "total_available": len(all_jobs),
        "saved_count": len(saved_ids),
        "applications_count": len(applied_map),
    }), 200


@jobs_bp.route("/jobs/<int:job_id>", methods=["GET"])
@login_required(role="job_seeker")
def get_job_details(job_id):
    user = g.current_user
    job = db.session.get(Job, job_id)
    if not job:
        return jsonify({"error": "Job not found."}), 404

    matches = calculate_job_matches(
        user=user,
        profile=user.profile,
        skills=user.skills,
        education_list=user.education,
        experience_list=user.experience,
        jobs=[job],
    )
    saved_ids = {s.job_id for s in user.saved_jobs}
    applied_map = {a.job_id: a.status for a in user.applications}

    job_dict = _serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map)
    if job.employer and (job.employer.company_name or job.employer.headline):
        job_dict["company_info"] = {
            "name": job.employer.company_name or job.company,
            "contact_headline": job.employer.headline or "",
            "industry": job.industry or "",
            "location": job.location or "",
        }

    return jsonify({"job": job_dict}), 200


@jobs_bp.route("/jobs/dashboard", methods=["GET"])
@login_required(role="job_seeker")
def dashboard_summary():
    user = g.current_user
    keyword = (request.args.get("keyword") or "").strip().lower()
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

    ranked_jobs = []
    for job in all_jobs:
        kw_score = 0.0
        if keyword:
            kw_score = _keyword_relevance_score(job, keyword)
            if kw_score <= 0:
                continue
        item = _serialize_job_with_match(job, matches.get(job.id, {}), saved_ids, applied_map)
        item["_kw_score"] = kw_score
        ranked_jobs.append(item)

    ranked_jobs.sort(key=lambda j: (j["_kw_score"], j["match_score"]), reverse=True)
    for item in ranked_jobs:
        item.pop("_kw_score", None)

    top_jobs = ranked_jobs[:5] if keyword else ranked_jobs[:3]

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
    if job.status == "Closed" or job.remaining_openings <= 0:
        return jsonify({"error": "This job posting is closed or all vacancies have been filled."}), 400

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
