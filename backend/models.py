from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash
from database import db


def utc_now():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="job_seeker")  # 'job_seeker' or 'employer'
    company_name = db.Column(db.String(150), default="")
    headline = db.Column(db.String(150), default="")
    created_at = db.Column(db.DateTime, default=utc_now)

    profile = db.relationship("JobSeekerProfile", backref="user", uselist=False, cascade="all, delete-orphan")
    skills = db.relationship("Skill", backref="user", lazy=True, cascade="all, delete-orphan")
    education = db.relationship("Education", backref="user", lazy=True, cascade="all, delete-orphan")
    experience = db.relationship("Experience", backref="user", lazy=True, cascade="all, delete-orphan")
    applications = db.relationship("Application", backref="applicant", lazy=True, cascade="all, delete-orphan")
    saved_jobs = db.relationship("SavedJob", backref="user", lazy=True, cascade="all, delete-orphan")
    posted_jobs = db.relationship("Job", backref="employer", lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "company_name": self.company_name,
            "headline": self.headline,
        }


class JobSeekerProfile(db.Model):
    __tablename__ = "job_seeker_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    phone = db.Column(db.String(40), default="")
    location = db.Column(db.String(120), default="")
    github_url = db.Column(db.String(255), default="")
    summary = db.Column(db.Text, default="")
    resume_filename = db.Column(db.String(255), default="")
    resume_path = db.Column(db.String(500), default="")
    resume_size_kb = db.Column(db.Integer, default=0)
    resume_uploaded_at = db.Column(db.DateTime, nullable=True)
    resume_text = db.Column(db.Text, default="")

    def to_dict(self):
        return {
            "user_id": self.user_id,
            "phone": self.phone or "",
            "location": self.location or "",
            "github_url": self.github_url or "",
            "summary": self.summary or "",
            "resume_filename": self.resume_filename or "",
            "resume_size_kb": self.resume_size_kb or 0,
            "resume_uploaded_at": self.resume_uploaded_at.isoformat() if self.resume_uploaded_at else None,
            "has_resume": bool(self.resume_filename),
            "resume_text_preview": (self.resume_text[:400] + "...") if self.resume_text and len(self.resume_text) > 400 else (self.resume_text or ""),
        }


class Skill(db.Model):
    __tablename__ = "skills"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    name = db.Column(db.String(80), nullable=False)
    proficiency = db.Column(db.String(30), default="Intermediate")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "proficiency": self.proficiency,
        }


class Education(db.Model):
    __tablename__ = "education"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    degree = db.Column(db.String(180), nullable=False)
    institution = db.Column(db.String(180), nullable=False)
    location = db.Column(db.String(120), default="")
    year_range = db.Column(db.String(50), default="")
    score = db.Column(db.String(50), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "degree": self.degree,
            "institution": self.institution,
            "location": self.location,
            "year_range": self.year_range,
            "score": self.score,
        }


class Experience(db.Model):
    __tablename__ = "experience"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    organization = db.Column(db.String(150), default="")
    duration = db.Column(db.String(80), default="")
    description = db.Column(db.Text, default="")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "organization": self.organization,
            "duration": self.duration,
            "description": self.description,
        }


class Job(db.Model):
    __tablename__ = "jobs"

    id = db.Column(db.Integer, primary_key=True)
    employer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    company = db.Column(db.String(150), nullable=False)
    location = db.Column(db.String(120), nullable=False)
    job_type = db.Column(db.String(40), nullable=False, default="Internship")  # Internship | Full-time
    experience_level = db.Column(db.String(40), nullable=False, default="Fresher")  # Fresher | 0-1 yrs
    salary_range = db.Column(db.String(80), nullable=False)
    salary_min = db.Column(db.Integer, default=0)
    salary_max = db.Column(db.Integer, default=0)
    work_mode = db.Column(db.String(40), nullable=False, default="On-site")  # On-site | Hybrid | Remote
    industry = db.Column(db.String(80), nullable=False, default="Software & IT")
    required_skills = db.Column(db.Text, nullable=False, default="")  # comma-separated
    qualifications = db.Column(db.Text, default="")
    responsibilities = db.Column(db.Text, default="")
    benefits = db.Column(db.Text, default="")
    description = db.Column(db.Text, nullable=False, default="")
    total_openings = db.Column(db.Integer, nullable=False, default=1)
    positions_filled = db.Column(db.Integer, nullable=False, default=0)
    status = db.Column(db.String(30), default="Active")  # Active | Closing Soon | Closed
    created_at = db.Column(db.DateTime, default=utc_now)

    applications = db.relationship("Application", backref="job", lazy=True, cascade="all, delete-orphan")
    saved_by = db.relationship("SavedJob", backref="job", lazy=True, cascade="all, delete-orphan")

    @property
    def remaining_openings(self):
        return max(0, (self.total_openings or 1) - (self.positions_filled or 0))

    def skills_list(self):
        return [s.strip() for s in (self.required_skills or "").split(",") if s.strip()]

    def to_dict(self):
        return {
            "id": self.id,
            "employer_id": self.employer_id,
            "title": self.title,
            "company": self.company,
            "location": self.location,
            "job_type": self.job_type,
            "work_mode": self.work_mode or "On-site",
            "industry": self.industry or "Software & IT",
            "experience_level": self.experience_level,
            "salary_range": self.salary_range,
            "salary_min": self.salary_min or 0,
            "salary_max": self.salary_max or 0,
            "required_skills": self.skills_list(),
            "required_skills_raw": self.required_skills,
            "qualifications": self.qualifications or "",
            "responsibilities": self.responsibilities or "",
            "benefits": self.benefits or "",
            "description": self.description or "",
            "total_openings": self.total_openings if self.total_openings is not None else 1,
            "positions_filled": self.positions_filled if self.positions_filled is not None else 0,
            "remaining_openings": self.remaining_openings,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Application(db.Model):
    __tablename__ = "applications"
    __table_args__ = (db.UniqueConstraint("job_id", "user_id", name="uq_job_user_application"),)

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("jobs.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="Pending")  # Pending | Reviewed | Shortlisted | Rejected
    match_score = db.Column(db.Integer, default=0)
    applied_at = db.Column(db.DateTime, default=utc_now)

    def to_dict(self):
        return {
            "id": self.id,
            "job_id": self.job_id,
            "user_id": self.user_id,
            "status": self.status,
            "match_score": self.match_score,
            "applied_at": self.applied_at.isoformat() if self.applied_at else None,
        }


class SavedJob(db.Model):
    __tablename__ = "saved_jobs"
    __table_args__ = (db.UniqueConstraint("job_id", "user_id", name="uq_job_user_saved"),)

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("jobs.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    saved_at = db.Column(db.DateTime, default=utc_now)

    def to_dict(self):
        return {
            "id": self.id,
            "job_id": self.job_id,
            "user_id": self.user_id,
            "saved_at": self.saved_at.isoformat() if self.saved_at else None,
        }
