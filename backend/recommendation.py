import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def preprocess_text(text: str) -> str:
    """Lowercase and clean text for TF-IDF vectorization."""
    if not text:
        return ""
    # Keep alphanumeric, +, #, ., and spaces so terms like C++, C#, Node.js stay meaningful
    cleaned = re.sub(r"[^a-zA-Z0-9+#.\s]", " ", text.lower())
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


DEFAULT_HEADLINES = {"student / job seeker", "employer", ""}


def build_candidate_document(user, profile, skills, education_list, experience_list) -> str:
    """Combine candidate skills, education, experience, and resume text into one document."""
    parts = []
    if skills:
        skill_names = [s.name for s in skills]
        # Repeat explicit skills once to give them slightly higher term frequency
        parts.append(" ".join(skill_names))
        parts.append(" ".join(skill_names))
    if education_list:
        for edu in education_list:
            parts.append(f"{edu.degree} {edu.institution}")
    if experience_list:
        for exp in experience_list:
            parts.append(f"{exp.title} {exp.organization} {exp.description}")
    if profile:
        if profile.summary:
            parts.append(profile.summary)
        if profile.resume_text:
            parts.append(profile.resume_text)
    # Only include custom non-placeholder headline if candidate has provided profile info
    if parts and user and user.headline and user.headline.strip().lower() not in DEFAULT_HEADLINES:
        parts.append(user.headline)
    return preprocess_text(" ".join(parts))


def build_job_document(job) -> str:
    """Combine job title, required skills, qualifications, and description into one document."""
    parts = [
        job.title or "",
        job.title or "",  # Slight weight on job title
        job.required_skills or "",
        job.required_skills or "",
        job.qualifications or "",
        job.description or "",
    ]
    return preprocess_text(" ".join(parts))


def normalize_skill(skill: str) -> str:
    return skill.strip().lower()


def compute_skill_overlap(candidate_skills: list[str], job_skills: list[str]):
    """Return (matching_skills, missing_skills) preserving original job skill casing."""
    cand_set = {normalize_skill(s) for s in candidate_skills if s.strip()}
    matching = []
    missing = []
    for js in job_skills:
        if normalize_skill(js) in cand_set:
            matching.append(js)
        else:
            missing.append(js)
    return matching, missing


def calculate_job_matches(user, profile, skills, education_list, experience_list, jobs: list) -> dict:
    """
    Compute explainable match scores for a list of jobs against a candidate profile.
    Returns a dict mapping job.id -> {match_score, matching_skills, missing_skills, tfidf_score, skill_score}.
    """
    results = {}
    if not jobs:
        return results

    candidate_doc = build_candidate_document(user, profile, skills, education_list, experience_list)
    candidate_skill_names = [s.name for s in skills] if skills else []

    # Handle empty candidate profile gracefully
    if not candidate_doc:
        for job in jobs:
            job_skills = job.skills_list()
            results[job.id] = {
                "match_score": 0,
                "matching_skills": [],
                "missing_skills": job_skills,
                "tfidf_score": 0.0,
                "skill_score": 0.0,
                "match_explanation": "Add skills or upload a resume to calculate your job match score.",
            }
        return results

    job_docs = [build_job_document(job) for job in jobs]
    corpus = [candidate_doc] + job_docs

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
        # Cosine similarity between candidate (index 0) and each job (indices 1..N)
        similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    except ValueError:
        # Happens if vocabulary is empty after stop-word removal
        similarities = [0.0] * len(jobs)

    for idx, job in enumerate(jobs):
        tfidf_sim = float(similarities[idx])
        # Scale short-text TF-IDF cosine similarity gently into [0, 1] so it supplements skill matching
        normalized_tfidf = min(1.0, tfidf_sim * 2.5)
        job_skills = job.skills_list()
        matching, missing = compute_skill_overlap(candidate_skill_names, job_skills)

        if job_skills:
            skill_ratio = len(matching) / len(job_skills)
            # Explainable weighted score: 70% required skill overlap + 30% TF-IDF profile/resume similarity
            raw_score = (0.70 * skill_ratio + 0.30 * normalized_tfidf) * 100
        else:
            skill_ratio = 0.0
            raw_score = normalized_tfidf * 100

        match_score = max(0, min(99, round(raw_score)))

        if not job_skills:
            explanation = "Based on profile and resume text similarity (no specific skills listed)."
        elif len(matching) == len(job_skills):
            explanation = f"Matches all {len(job_skills)} required skills ({', '.join(matching)}) plus profile similarity."
        elif matching:
            explanation = f"Matches {len(matching)} of {len(job_skills)} required skills ({', '.join(matching)}); missing {', '.join(missing)}."
        else:
            explanation = f"No required skills matched yet; score reflects profile text similarity."

        results[job.id] = {
            "match_score": match_score,
            "matching_skills": matching,
            "missing_skills": missing,
            "tfidf_score": round(tfidf_sim * 100, 1),
            "skill_score": round(skill_ratio * 100, 1),
            "match_explanation": explanation,
        }

    return results
