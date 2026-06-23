import re
from pathlib import Path


ROLE_KEYWORDS = {
    "Software Engineer": [
        "python", "java", "javascript", "data structures", "algorithms",
        "oop", "sql", "git", "rest api", "testing"
    ],
    "Full Stack Developer": [
        "html", "css", "javascript", "react", "node", "flask",
        "api", "sql", "database", "authentication"
    ],
    "AI Engineer": [
        "python", "machine learning", "deep learning", "pytorch",
        "tensorflow", "nlp", "computer vision", "statistics", "mlops"
    ],
    "Data Analyst": [
        "sql", "excel", "python", "tableau", "power bi",
        "statistics", "data visualization", "analytics", "dashboard"
    ],
    "Data Scientist": [
        "python", "sql", "machine learning", "statistics",
        "pandas", "numpy", "scikit-learn", "data visualization", "experimentation"
    ],
    "Cloud Engineer": [
        "aws", "azure", "gcp", "linux", "networking", "docker",
        "kubernetes", "terraform", "monitoring", "security"
    ],
    "DevOps Engineer": [
        "linux", "git", "docker", "kubernetes", "ci/cd",
        "terraform", "monitoring", "scripting", "aws", "jenkins"
    ],
}

COMMON_SKILLS = sorted({
    "python", "java", "javascript", "typescript", "react", "node", "express",
    "flask", "django", "html", "css", "tailwind", "sql", "mysql",
    "postgresql", "sqlite", "mongodb", "git", "github", "docker",
    "kubernetes", "aws", "azure", "gcp", "linux", "terraform", "jenkins",
    "ci/cd", "rest api", "graphql", "machine learning", "deep learning",
    "nlp", "computer vision", "pandas", "numpy", "scikit-learn",
    "tensorflow", "pytorch", "tableau", "power bi", "excel", "statistics",
    "data structures", "algorithms", "oop", "system design", "testing",
    "authentication", "monitoring", "security", "mlops"
})


def extract_pdf_text(file_path):
    path = Path(file_path)
    text = ""

    try:
        import pdfplumber

        with pdfplumber.open(path) as pdf:
            pages = [page.extract_text() or "" for page in pdf.pages]
        text = "\n".join(pages).strip()
    except Exception:
        text = ""

    if text:
        return text

    try:
        from PyPDF2 import PdfReader

        reader = PdfReader(str(path))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(pages).strip()
    except Exception:
        text = ""

    return text


def _has_keyword(text, keyword):
    escaped = re.escape(keyword)
    if any(char in keyword for char in ["+", "#", "/"]):
        return keyword.lower() in text.lower()
    return re.search(rf"\b{escaped}\b", text, re.IGNORECASE) is not None


def detect_skills(text):
    return [skill for skill in COMMON_SKILLS if _has_keyword(text, skill)]


def _section_lines(text, section_names, max_lines=10):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    collected = []
    for idx, line in enumerate(lines):
        lower = line.lower().strip(":")
        if any(name in lower for name in section_names):
            collected.extend(lines[idx + 1: idx + 1 + max_lines])
    return collected


def parse_resume_content(text):
    skills = detect_skills(text)
    education = _section_lines(text, ["education", "qualification", "university", "college"], 8)
    projects = _section_lines(text, ["projects", "project"], 12)
    experience = _section_lines(text, ["experience", "internship", "work"], 12)

    if not education and re.search(r"\b(b\.?tech|bachelor|master|degree|university|college)\b", text, re.I):
        education = ["Education details detected from resume text."]
    if not projects and re.search(r"\b(project|built|developed|implemented)\b", text, re.I):
        projects = ["Project-related work detected from resume text."]
    if not experience and re.search(r"\b(intern|experience|worked|company|role)\b", text, re.I):
        experience = ["Experience details detected from resume text."]

    return {
        "skills": skills,
        "education": education[:8],
        "projects": projects[:10],
        "experience": experience[:10],
    }


def analyze_resume(text, target_role="Software Engineer"):
    normalized_role = target_role if target_role in ROLE_KEYWORDS else "Software Engineer"
    parsed = parse_resume_content(text or "")
    detected = set(parsed["skills"])
    required = ROLE_KEYWORDS[normalized_role]
    matched_required = [skill for skill in required if skill in detected or _has_keyword(text or "", skill)]
    missing = [skill for skill in required if skill not in matched_required]

    skill_score = round((len(matched_required) / max(len(required), 1)) * 40)
    project_score = 20 if len(parsed["projects"]) >= 2 else 12 if parsed["projects"] else 0
    education_score = 15 if parsed["education"] else 0
    experience_score = 15 if parsed["experience"] else 7 if re.search(r"\b(intern|volunteer|freelance)\b", text or "", re.I) else 0

    formatting_score = 0
    if len((text or "").split()) >= 250:
        formatting_score += 3
    if re.search(r"[\u2022\-*]\s+\w+", text or ""):
        formatting_score += 2
    if re.search(r"\b(email|phone|linkedin|github)\b|@|https?://", text or "", re.I):
        formatting_score += 3
    if len((text or "").splitlines()) >= 20:
        formatting_score += 2

    score = min(100, skill_score + project_score + education_score + experience_score + formatting_score)

    strengths = []
    weaknesses = []
    suggestions = []

    if matched_required:
        strengths.append(f"Matches {len(matched_required)} role keywords for {normalized_role}.")
    if parsed["projects"]:
        strengths.append("Project section is present and can support practical credibility.")
    if parsed["education"]:
        strengths.append("Education section is visible for campus and entry-level filters.")
    if parsed["experience"]:
        strengths.append("Experience or internship evidence is present.")

    if missing:
        weaknesses.append("Missing important role keywords: " + ", ".join(missing[:6]) + ".")
        suggestions.append("Add measurable bullets that naturally include missing target-role skills.")
    if not parsed["projects"]:
        weaknesses.append("Project section is missing or too hard to detect.")
        suggestions.append("Add 2-3 projects with tech stack, problem, impact, and links.")
    if not parsed["education"]:
        weaknesses.append("Education section is missing or unclear.")
        suggestions.append("Add college, branch, degree, graduation year, and relevant coursework.")
    if formatting_score < 7:
        weaknesses.append("Formatting may be weak for ATS parsing.")
        suggestions.append("Use clear headings, simple bullets, contact links, and consistent dates.")
    if score >= 80:
        suggestions.append("Tailor the top summary and skills section for each company or role.")

    return {
        "target_role": normalized_role,
        "ats_score": score,
        "parsed_content": parsed,
        "missing_skills": missing,
        "strengths": strengths or ["Resume has enough content to begin optimization."],
        "weaknesses": weaknesses or ["No major structural issue detected in this local scan."],
        "suggestions": suggestions or ["Keep bullets outcome-focused and quantify impact wherever possible."],
    }
