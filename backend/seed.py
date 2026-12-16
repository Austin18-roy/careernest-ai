from datetime import datetime, timedelta, timezone
from database import db
from models import (
    User,
    JobSeekerProfile,
    Skill,
    Education,
    Experience,
    Job,
    Application,
    SavedJob,
)
from recommendation import calculate_job_matches


def seed_database():
    """Populate SQLite with realistic sample accounts, jobs, and applications if empty."""
    if User.query.first() is not None:
        return

    now = datetime.now(timezone.utc)

    # 1. Employers (2 accounts)
    emp1 = User(
        name="Priya Nair",
        email="priya@technova.in",
        role="employer",
        company_name="TechNova Solutions",
        headline="TechNova HR",
    )
    emp1.set_password("password123")

    emp2 = User(
        name="Karthik Subramanian",
        email="karthik@cloudpulse.in",
        role="employer",
        company_name="CloudPulse Systems",
        headline="Engineering Manager",
    )
    emp2.set_password("password123")

    db.session.add_all([emp1, emp2])
    db.session.flush()

    # 2. Job Seekers (3 accounts)
    alex = User(
        name="Alex Kumar",
        email="alex@careernest.in",
        role="job_seeker",
        headline="B.Tech CS · Sem 7",
    )
    alex.set_password("password123")

    sneha = User(
        name="Sneha Iyer",
        email="sneha@careernest.in",
        role="job_seeker",
        headline="B.E. IT · Final Year",
    )
    sneha.set_password("password123")

    rohan = User(
        name="Rohan Verma",
        email="rohan@careernest.in",
        role="job_seeker",
        headline="B.Tech CS · 2026 Batch",
    )
    rohan.set_password("password123")

    db.session.add_all([alex, sneha, rohan])
    db.session.flush()

    # Profiles
    db.session.add_all([
        JobSeekerProfile(
            user_id=alex.id,
            phone="+91 98401 23456",
            location="Chennai, India",
            github_url="https://github.com/alexkumar-dev",
            summary="Final-year B.Tech Computer Science student focused on Python, Flask, React, and SQLite web applications.",
            resume_text="B.Tech Computer Science student skilled in Python, React, SQL, Flask, SQLite, JavaScript, and Git. Built a Campus Placement Portal using Flask and React.",
        ),
        JobSeekerProfile(
            user_id=sneha.id,
            phone="+91 97901 44556",
            location="Coimbatore, India",
            github_url="https://github.com/snehaiyer",
            summary="Information Technology undergraduate interested in backend APIs, Python data processing, and SQL databases.",
            resume_text="B.E. Information Technology student with strong foundation in Python, Flask, SQL, PostgreSQL, Pandas, and REST APIs.",
        ),
        JobSeekerProfile(
            user_id=rohan.id,
            phone="+91 99102 77889",
            location="Bengaluru, India",
            github_url="",
            summary="Frontend-focused CS student building responsive React interfaces and JavaScript web apps.",
            resume_text="Computer Science undergraduate experienced in React, JavaScript, HTML, CSS, Tailwind CSS, SQL, and Git.",
        ),
    ])

    # Skills
    alex_skills = [
        ("Python", "Advanced"),
        ("React", "Intermediate"),
        ("SQL", "Intermediate"),
        ("Flask", "Intermediate"),
        ("SQLite", "Intermediate"),
        ("JavaScript", "Intermediate"),
        ("Git", "Intermediate"),
    ]
    for name, prof in alex_skills:
        db.session.add(Skill(user_id=alex.id, name=name, proficiency=prof))

    for name, prof in [("Python", "Advanced"), ("SQL", "Advanced"), ("Flask", "Intermediate"), ("PostgreSQL", "Intermediate"), ("Pandas", "Intermediate"), ("REST APIs", "Intermediate")]:
        db.session.add(Skill(user_id=sneha.id, name=name, proficiency=prof))

    for name, prof in [("React", "Advanced"), ("JavaScript", "Advanced"), ("HTML", "Advanced"), ("CSS", "Intermediate"), ("SQL", "Beginner"), ("Git", "Intermediate")]:
        db.session.add(Skill(user_id=rohan.id, name=name, proficiency=prof))

    # Education
    db.session.add_all([
        Education(
            user_id=alex.id,
            degree="B.Tech in Computer Science & Engineering",
            institution="SRM Institute of Science & Technology",
            location="Chennai",
            year_range="2023 – 2027",
            score="CGPA: 8.6 / 10",
        ),
        Education(
            user_id=alex.id,
            degree="Higher Secondary (Class XII, CBSE)",
            institution="DAV Senior Secondary School",
            location="Chennai",
            year_range="2023",
            score="91.4%",
        ),
        Education(
            user_id=sneha.id,
            degree="B.E. in Information Technology",
            institution="PSG College of Technology",
            location="Coimbatore",
            year_range="2023 – 2027",
            score="CGPA: 8.9 / 10",
        ),
        Education(
            user_id=rohan.id,
            degree="B.Tech in Computer Science",
            institution="PES University",
            location="Bengaluru",
            year_range="2022 – 2026",
            score="CGPA: 8.2 / 10",
        ),
    ])

    # Experience
    db.session.add_all([
        Experience(
            user_id=alex.id,
            title="Web Development Intern",
            organization="PixelCraft Digital",
            duration="May 2026 – Jul 2026",
            description="Built reusable React form components and connected REST APIs in Python Flask for an internal attendance tracker.",
        ),
        Experience(
            user_id=alex.id,
            title="Campus Placement Portal (Academic Project)",
            organization="SRM Dept. of CSE",
            duration="Jan 2026 – Apr 2026",
            description="Designed a SQLite schema and cosine-similarity skill matcher in Python to rank student resumes against job descriptions.",
        ),
        Experience(
            user_id=sneha.id,
            title="Python Data Engineering Intern",
            organization="Kovai Analytics",
            duration="May 2026 – Jul 2026",
            description="Wrote ETL scripts in Python and SQL to clean student assessment datasets and expose Flask summary endpoints.",
        ),
        Experience(
            user_id=rohan.id,
            title="Frontend Developer Intern",
            organization="IndigoWeb Studio",
            duration="Jun 2026 – Aug 2026",
            description="Implemented responsive React dashboards and interactive search filters using JavaScript and CSS.",
        ),
    ])

    # 3. 12 Realistic Job Postings across Chennai, Bengaluru, Hyderabad, Coimbatore, Remote
    jobs_data = [
        {
            "employer_id": emp1.id,
            "title": "Software Developer Intern",
            "company": "TechNova Solutions",
            "location": "Chennai, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹15,000–₹25,000/month",
            "required_skills": "Python, React, SQL",
            "qualifications": "B.Tech / B.E. in CS or IT (Final year or recent graduate)",
            "description": "Assist the product engineering team in building internal web modules using React and Python Flask REST endpoints backed by SQL databases.",
            "status": "Active",
            "days_ago": 2,
        },
        {
            "employer_id": emp2.id,
            "title": "Junior Backend Developer (Flask)",
            "company": "CloudPulse Systems",
            "location": "Bengaluru, India",
            "job_type": "Full-time",
            "experience_level": "0-1 yrs",
            "salary_range": "₹4.5–₹6.0 LPA",
            "required_skills": "Python, Flask, SQLite, REST APIs",
            "qualifications": "B.E. / B.Tech / MCA with strong Python fundamentals",
            "description": "Develop lightweight API services, write SQLite/PostgreSQL migrations, and maintain automated unit tests for data pipelines.",
            "status": "Active",
            "days_ago": 4,
        },
        {
            "employer_id": emp1.id,
            "title": "Frontend Engineering Intern",
            "company": "TechNova Solutions",
            "location": "Hyderabad, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹18,000–₹22,000/month",
            "required_skills": "React, JavaScript, HTML, CSS",
            "qualifications": "Pursuing B.Tech / B.Sc CS with React portfolio projects",
            "description": "Build responsive React components, integrate JSON APIs, and improve accessibility across customer-facing dashboards.",
            "status": "Active",
            "days_ago": 5,
        },
        {
            "employer_id": emp2.id,
            "title": "Data Analyst Intern",
            "company": "CloudPulse Systems",
            "location": "Remote, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹12,000–₹18,000/month",
            "required_skills": "Python, SQL, Pandas",
            "qualifications": "Any Engineering or Science undergraduate with SQL & Python",
            "description": "Clean and query weekly transaction datasets using SQL and Python scripts to prepare internal summary reports.",
            "status": "Active",
            "days_ago": 6,
        },
        {
            "employer_id": emp1.id,
            "title": "Associate Full Stack Developer",
            "company": "TechNova Solutions",
            "location": "Chennai, India",
            "job_type": "Full-time",
            "experience_level": "0-1 yrs",
            "salary_range": "₹4.0–₹5.5 LPA",
            "required_skills": "React, Python, Git, SQL",
            "qualifications": "B.Tech / B.E. CS/IT 2025 or 2026 graduate",
            "description": "Work on student-facing SaaS tools using React on the frontend and Python services with SQLite/PostgreSQL storage.",
            "status": "Active",
            "days_ago": 7,
        },
        {
            "employer_id": emp1.id,
            "title": "Junior QA Engineer",
            "company": "TechNova Solutions",
            "location": "Chennai, India",
            "job_type": "Full-time",
            "experience_level": "0-1 yrs",
            "salary_range": "₹3.8–₹4.8 LPA",
            "required_skills": "Python, Selenium, SQL, Unit Testing",
            "qualifications": "B.E. / B.Tech with basic scripting knowledge",
            "description": "Write automated browser and API test suites, track bug reports, and verify release builds.",
            "status": "Active",
            "days_ago": 8,
        },
        {
            "employer_id": emp2.id,
            "title": "Machine Learning Intern",
            "company": "CloudPulse Systems",
            "location": "Bengaluru, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹20,000–₹25,000/month",
            "required_skills": "Python, Scikit-learn, Pandas, NumPy",
            "qualifications": "Final year B.Tech CS/AI/DS with ML coursework",
            "description": "Build text classification and TF-IDF similarity pipelines using Scikit-learn and evaluate model metrics.",
            "status": "Active",
            "days_ago": 9,
        },
        {
            "employer_id": emp2.id,
            "title": "Python Backend Intern",
            "company": "CloudPulse Systems",
            "location": "Coimbatore, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹14,000–₹20,000/month",
            "required_skills": "Python, Flask, PostgreSQL, Git",
            "qualifications": "B.E. / B.Tech CS or IT",
            "description": "Support senior engineers in building RESTful Flask microservices and writing SQL queries.",
            "status": "Closing Soon",
            "days_ago": 10,
        },
        {
            "employer_id": emp1.id,
            "title": "UI/UX Design Intern",
            "company": "TechNova Solutions",
            "location": "Coimbatore, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹12,000–₹18,000/month",
            "required_skills": "Figma, UI/UX, HTML, CSS",
            "qualifications": "Portfolio of clean web/mobile wireframes",
            "description": "Design practical wireframes and reusable component specs for student and HR portals.",
            "status": "Closing Soon",
            "days_ago": 11,
        },
        {
            "employer_id": emp2.id,
            "title": "Junior Cloud & DevOps Trainee",
            "company": "CloudPulse Systems",
            "location": "Hyderabad, India",
            "job_type": "Full-time",
            "experience_level": "0-1 yrs",
            "salary_range": "₹4.2–₹5.8 LPA",
            "required_skills": "Linux, Docker, Git, AWS",
            "qualifications": "B.Tech / B.E. with Linux and networking basics",
            "description": "Containerize internal Python services with Docker and assist in CI/CD deployment pipelines.",
            "status": "Active",
            "days_ago": 12,
        },
        {
            "employer_id": emp1.id,
            "title": "React Native Mobile Intern",
            "company": "TechNova Solutions",
            "location": "Bengaluru, India",
            "job_type": "Internship",
            "experience_level": "Fresher",
            "salary_range": "₹16,000–₹22,000/month",
            "required_skills": "React, JavaScript, REST APIs, Git",
            "qualifications": "Experience with React or mobile app projects",
            "description": "Build cross-platform mobile screens and integrate authentication and job search APIs.",
            "status": "Active",
            "days_ago": 13,
        },
        {
            "employer_id": emp2.id,
            "title": "Graduate Software Engineer Trainee",
            "company": "CloudPulse Systems",
            "location": "Chennai, India",
            "job_type": "Full-time",
            "experience_level": "Fresher",
            "salary_range": "₹4.0–₹5.0 LPA",
            "required_skills": "Java, SQL, Data Structures, OOP",
            "qualifications": "2026 graduating batch in CS/IT/ECE",
            "description": "Join our structured 3-month engineering bootcamp and contribute to enterprise backend modules.",
            "status": "Active",
            "days_ago": 14,
        },
    ]

    created_jobs = []
    for jd in jobs_data:
        days_ago = jd.pop("days_ago")
        job = Job(**jd, created_at=now - timedelta(days=days_ago))
        db.session.add(job)
        created_jobs.append(job)

    db.session.flush()

    # 4. Sample Saved Jobs for Alex
    db.session.add_all([
        SavedJob(user_id=alex.id, job_id=created_jobs[0].id),
        SavedJob(user_id=alex.id, job_id=created_jobs[6].id),
    ])

    # 5. Sample Applications with varied statuses
    sample_apps = [
        (alex, created_jobs[1], "Shortlisted", 3),
        (alex, created_jobs[4], "Reviewed", 5),
        (alex, created_jobs[5], "Pending", 1),
        (alex, created_jobs[11], "Rejected", 8),
        (sneha, created_jobs[0], "Pending", 2),
        (sneha, created_jobs[1], "Reviewed", 4),
        (rohan, created_jobs[0], "Pending", 1),
        (rohan, created_jobs[2], "Shortlisted", 3),
    ]

    for cand, job, status, days_ago in sample_apps:
        match_res = calculate_job_matches(
            cand, cand.profile, cand.skills, cand.education, cand.experience, [job]
        )
        score = match_res.get(job.id, {}).get("match_score", 70)
        db.session.add(
            Application(
                job_id=job.id,
                user_id=cand.id,
                status=status,
                match_score=score,
                applied_at=now - timedelta(days=days_ago),
            )
        )

    db.session.commit()
