import re
import fitz  # PyMuPDF

# Curated dictionary of common Computer Science & Engineering skills
KNOWN_SKILLS = [
    "Python", "Java", "C++", "C#", "C", "JavaScript", "TypeScript", "Go", "Rust", "PHP",
    "React", "Angular", "Vue", "Next.js", "HTML", "CSS", "HTML/CSS", "Tailwind CSS", "Bootstrap",
    "Node.js", "Express", "Flask", "Django", "FastAPI", "Spring Boot",
    "SQL", "SQLite", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Firebase",
    "REST APIs", "GraphQL", "Microservices",
    "Git", "GitHub", "Docker", "Kubernetes", "Linux", "AWS", "Azure", "GCP", "CI/CD",
    "Machine Learning", "Deep Learning", "Scikit-learn", "Pandas", "NumPy",
    "TensorFlow", "PyTorch", "NLP", "Computer Vision", "Data Analysis",
    "Power BI", "Tableau", "Excel",
    "Data Structures", "Algorithms", "OOP", "DBMS", "Operating Systems", "Computer Networks",
    "Unit Testing", "PyTest", "Jest", "Selenium", "Postman",
    "Figma", "UI/UX", "Agile", "Scrum"
]

# Aliases that map to canonical skill names
SKILL_ALIASES = {
    "reactjs": "React",
    "react.js": "React",
    "nodejs": "Node.js",
    "node": "Node.js",
    "postgres": "PostgreSQL",
    "sklearn": "Scikit-learn",
    "scikit learn": "Scikit-learn",
    "rest api": "REST APIs",
    "restful apis": "REST APIs",
    "ml": "Machine Learning",
    "dl": "Deep Learning",
    "dsa": "Data Structures",
    "js": "JavaScript",
    "ts": "TypeScript",
    "tailwind": "Tailwind CSS",
    "ui/ux design": "UI/UX",
}


def extract_text_from_pdf(file_path: str) -> str:
    """Extract plain text from a PDF file using PyMuPDF."""
    text_parts = []
    with fitz.open(file_path) as doc:
        for page in doc:
            page_text = page.get_text("text")
            if page_text:
                text_parts.append(page_text)
    raw_text = "\n".join(text_parts)
    # Collapse excessive whitespace while preserving readable line breaks
    cleaned = re.sub(r"[ \t]+", " ", raw_text)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def extract_skills_from_text(text: str) -> list[str]:
    """Identify known technical skills from resume or profile text using regex boundary matching."""
    if not text or not text.strip():
        return []

    lowered = text.lower()
    found = []
    seen_lower = set()

    # Check canonical skills first
    for skill in KNOWN_SKILLS:
        pattern = r"(?<![a-z0-9_+#.])" + re.escape(skill.lower()) + r"(?![a-z0-9_+#.])"
        if re.search(pattern, lowered):
            if skill.lower() not in seen_lower:
                found.append(skill)
                seen_lower.add(skill.lower())

    # Check common aliases
    for alias, canonical in SKILL_ALIASES.items():
        pattern = r"(?<![a-z0-9_+#.])" + re.escape(alias) + r"(?![a-z0-9_+#.])"
        if re.search(pattern, lowered):
            if canonical.lower() not in seen_lower:
                found.append(canonical)
                seen_lower.add(canonical.lower())

    return found
