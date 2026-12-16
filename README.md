# CareerNest – AI-Based Job Recommendation Portal

CareerNest is a full-stack college-level Computer Engineering project built with **React (Vite)**, **Python (Flask)**, **SQLite (SQLAlchemy)**, **Scikit-learn**, and **PyMuPDF**. It provides an explainable machine-learning job recommendation engine that matches job seekers with internships and entry-level roles using **TF-IDF vectorization**, **cosine similarity**, and **skill overlap analysis**.

---

## Features

### Job Seeker
- **Authentication**: Register, log in, and log out with hashed passwords (`werkzeug.security`).
- **Overview Dashboard**: Profile completion tracker, top TF-IDF recommended jobs, application summary, recent application activity, and top skills.
- **Find Jobs**: Search by title, company, or skills; filter by location, job type, experience level, and salary range; view calculated match percentage, matched skills, and missing skills; save jobs and apply (duplicate applications prevented).
- **My Profile**: Edit personal information, add/remove education and experience, manage technical skills, and upload a **PDF resume** for automatic text and skill extraction via **PyMuPDF**.
- **Applications**: Track submitted applications and filter by status (`Pending`, `Reviewed`, `Shortlisted`, `Rejected`).
- **Saved Jobs**: View bookmarked jobs, remove them, or apply directly.

### Employer
- **Employer Dashboard**: View active postings, total applicants, and shortlisted counts.
- **Job Management**: Post new jobs, edit existing postings, and delete postings.
- **Applicant Ranking & Review**: View applicants ranked by live TF-IDF + skill match score, inspect full candidate profiles and extracted resume text, and update application statuses.

---

## Explainable Recommendation Engine

1. **Candidate Document**: Combines the candidate's skills, education, experience, summary, and extracted PDF resume text.
2. **Job Document**: Combines job title, required skills, qualifications, and description.
3. **TF-IDF & Cosine Similarity**: Uses `TfidfVectorizer` (English stop words, unigrams + bigrams) and `cosine_similarity` from `scikit-learn` to compute textual similarity.
4. **Combined Score**: Blends TF-IDF cosine similarity (50%) and exact required-skill overlap (50%) into a 0–99% match score, and lists both **matching skills** and **missing skills**.

---

## Project Structure

```
stitch_reference/
├── backend/
│   ├── app.py                # Flask application entrypoint
│   ├── database.py           # SQLAlchemy instance
│   ├── models.py             # 8 SQLite tables (Users, JobSeekerProfiles, Skills, Jobs, Applications, SavedJobs, Education, Experience)
│   ├── recommendation.py     # TF-IDF + cosine similarity + skill overlap engine
│   ├── resume_parser.py      # PyMuPDF PDF text extraction & keyword skill matcher
│   ├── seed.py               # Initial sample data (2 employers, 3 seekers, 12 jobs)
│   ├── requirements.txt
│   ├── routes/
│   │   ├── auth.py
│   │   ├── profile.py
│   │   ├── jobs.py
│   │   └── employer.py
│   └── uploads/              # Uploaded PDF resumes
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── styles/
├── stitch_careernest_job_portal/
└── README.md
```

---

## Setup & Running Locally

### Option 1: Single-Application Mode (Recommended)

Build the React frontend once, then run the single Flask server which serves both the UI and API on `http://127.0.0.1:5001`:

```bash
cd frontend
npm install
npm run build
cd ../backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open **`http://127.0.0.1:5001`** in your browser.

### Option 2: Separate Dev Servers (Hot Reload)

Terminal 1 (Backend):
```bash
cd backend
source venv/bin/activate
python app.py
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials

All demo accounts use the password: **`password123`**

### Job Seekers
- `alex@careernest.in` (Alex Kumar — B.Tech CS, Python/React/SQL)
- `sneha@careernest.in` (Sneha Iyer — B.E. IT, Python/Flask/SQL)
- `rohan@careernest.in` (Rohan Verma — B.Tech CS, React/JavaScript)

### Employers
- `priya@technova.in` (Priya Nair — TechNova Solutions)
- `karthik@cloudpulse.in` (Karthik Subramanian — CloudPulse Systems)
