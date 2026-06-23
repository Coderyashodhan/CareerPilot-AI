import json
import os
import re
from datetime import date, datetime
from pathlib import Path

from flask import Flask, jsonify, request
from werkzeug.utils import secure_filename

from db import (
    UPLOAD_DIR,
    get_db,
    init_db,
    json_dump,
    serialize_interview,
    serialize_profile,
    serialize_resume,
    serialize_roadmap,
)
from services.interview_engine import random_question, score_answer
from services.resume_analyzer import analyze_resume, extract_pdf_text
from services.roadmap_engine import SUPPORTED_ROLES, generate_roadmap, normalize_skills
from services.task_engine import calculate_task_stats, generate_tasks_from_roadmap


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
ALLOWED_ORIGINS = {
    origin.strip()
    for origin in os.environ.get(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
}
STATUSES = {"Applied", "OA", "Interview", "Rejected", "Selected"}


def now_iso():
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def error_response(message, status=400, details=None):
    payload = {"success": False, "message": message}
    if details:
        payload["details"] = details
    return jsonify(payload), status


@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin")
    response.headers["Access-Control-Allow-Origin"] = origin if origin in ALLOWED_ORIGINS else "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    return response


@app.route("/api/<path:_path>", methods=["OPTIONS"])
def options_handler(_path):
    return ("", 204)


def ensure_user(conn):
    row = conn.execute("SELECT * FROM users WHERE id = 1").fetchone()
    if row:
        return row
    conn.execute(
        """
        INSERT INTO users (id, name, skills, target_role)
        VALUES (1, 'CareerPilot User', '[]', 'Software Engineer')
        """
    )
    return conn.execute("SELECT * FROM users WHERE id = 1").fetchone()


def get_profile_row(conn):
    return conn.execute("SELECT * FROM users WHERE id = 1").fetchone()


def validate_url(value, field_name):
    if not value:
        return None
    if not re.match(r"^https?://", value):
        return f"{field_name} must start with http:// or https://"
    return None


def validate_date(value, field_name):
    try:
        date.fromisoformat(value)
        return None
    except (TypeError, ValueError):
        return f"{field_name} must use YYYY-MM-DD format."


def validate_profile(payload, require_name=True):
    errors = {}
    name = (payload.get("name") or "").strip()
    if require_name and not name:
        errors["name"] = "Name is required."

    grad_year = payload.get("graduation_year")
    if grad_year not in (None, ""):
        try:
            grad_year = int(grad_year)
            if grad_year < 2000 or grad_year > 2040:
                errors["graduation_year"] = "Graduation year must be between 2000 and 2040."
        except (TypeError, ValueError):
            errors["graduation_year"] = "Graduation year must be a number."

    for field in ["linkedin_url", "github_url"]:
        message = validate_url((payload.get(field) or "").strip(), field.replace("_", " "))
        if message:
            errors[field] = message

    skills = normalize_skills(payload.get("skills"))
    data = {
        "name": name,
        "college": (payload.get("college") or "").strip(),
        "branch": (payload.get("branch") or "").strip(),
        "graduation_year": grad_year if grad_year not in (None, "") else None,
        "skills": skills,
        "target_role": (payload.get("target_role") or "Software Engineer").strip(),
        "linkedin_url": (payload.get("linkedin_url") or "").strip(),
        "github_url": (payload.get("github_url") or "").strip(),
    }
    return data, errors


@app.get("/")
def home():
    return jsonify({"success": True, "message": "CareerPilot AI Flask backend running"})


@app.get("/api/health")
def health():
    return jsonify({"success": True, "message": "Backend is healthy"})


@app.get("/api/profile")
def get_profile():
    with get_db() as conn:
        row = ensure_user(conn)
        conn.commit()
        return jsonify({"success": True, "profile": serialize_profile(row)})


@app.post("/api/profile")
@app.put("/api/profile")
def save_profile():
    payload = request.get_json(silent=True) or {}
    data, errors = validate_profile(payload)
    if errors:
        return error_response("Profile validation failed.", 422, errors)

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO users (
              id, name, college, branch, graduation_year, skills,
              target_role, linkedin_url, github_url, updated_at
            )
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              college = excluded.college,
              branch = excluded.branch,
              graduation_year = excluded.graduation_year,
              skills = excluded.skills,
              target_role = excluded.target_role,
              linkedin_url = excluded.linkedin_url,
              github_url = excluded.github_url,
              updated_at = CURRENT_TIMESTAMP
            """,
            (
                data["name"],
                data["college"],
                data["branch"],
                data["graduation_year"],
                json_dump(data["skills"]),
                data["target_role"],
                data["linkedin_url"],
                data["github_url"],
            ),
        )
        row = get_profile_row(conn)
        conn.commit()
        return jsonify({"success": True, "profile": serialize_profile(row)})


@app.delete("/api/profile")
def delete_profile():
    with get_db() as conn:
        conn.execute("DELETE FROM users WHERE id = 1")
        conn.commit()
    return jsonify({"success": True, "message": "Profile deleted."})


def get_profile_target_role(conn):
    profile = serialize_profile(ensure_user(conn))
    return profile.get("target_role") or "Software Engineer"


def save_resume_record(conn, file, stored_path, text, analysis):
    cursor = conn.execute(
        """
        INSERT INTO resumes (
          user_id, original_filename, stored_filename, stored_path,
          extracted_text, parsed_content, ats_score, missing_skills,
          strengths, weaknesses, suggestions
        )
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            file.filename,
            Path(stored_path).name,
            str(stored_path),
            text,
            json.dumps(analysis["parsed_content"], ensure_ascii=True),
            analysis["ats_score"],
            json_dump(analysis["missing_skills"]),
            json_dump(analysis["strengths"]),
            json_dump(analysis["weaknesses"]),
            json_dump(analysis["suggestions"]),
        ),
    )
    return cursor.lastrowid


@app.post("/api/resume/upload")
def upload_resume():
    if "resume" not in request.files:
        return error_response("Upload a PDF file using the 'resume' field.")
    file = request.files["resume"]
    if not file.filename:
        return error_response("No file selected.")
    if not file.filename.lower().endswith(".pdf"):
        return error_response("Only PDF resumes are supported.")

    filename = secure_filename(file.filename)
    stored_name = f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{filename}"
    stored_path = UPLOAD_DIR / stored_name
    file.save(stored_path)

    text = extract_pdf_text(stored_path)
    if not text:
        stored_path.unlink(missing_ok=True)
        return error_response(
            "Could not extract text from this PDF. Try a text-based PDF instead of a scanned image.",
            422,
        )

    with get_db() as conn:
        ensure_user(conn)
        target_role = request.form.get("target_role") or get_profile_target_role(conn)
        analysis = analyze_resume(text, target_role)
        resume_id = save_resume_record(conn, file, stored_path, text, analysis)
        row = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
        conn.commit()
    return jsonify({"success": True, "resume": serialize_resume(row), "analysis": analysis})


@app.post("/api/resume/analyze")
def analyze_existing_resume():
    payload = request.get_json(silent=True) or {}
    resume_id = payload.get("resume_id")
    target_role = payload.get("target_role")

    with get_db() as conn:
        ensure_user(conn)
        if resume_id:
            row = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
            if not row:
                return error_response("Resume not found.", 404)
            text = row["extracted_text"] or ""
        else:
            text = payload.get("text") or ""
        if not text.strip():
            return error_response("No resume text available to analyze.")
        analysis = analyze_resume(text, target_role or get_profile_target_role(conn))
        if resume_id:
            conn.execute(
                """
                UPDATE resumes
                SET parsed_content = ?, ats_score = ?, missing_skills = ?,
                    strengths = ?, weaknesses = ?, suggestions = ?
                WHERE id = ?
                """,
                (
                    json.dumps(analysis["parsed_content"], ensure_ascii=True),
                    analysis["ats_score"],
                    json_dump(analysis["missing_skills"]),
                    json_dump(analysis["strengths"]),
                    json_dump(analysis["weaknesses"]),
                    json_dump(analysis["suggestions"]),
                    resume_id,
                ),
            )
            conn.commit()
    return jsonify({"success": True, "analysis": analysis})


@app.get("/api/resume/latest")
def latest_resume():
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM resumes WHERE user_id = 1 ORDER BY created_at DESC, id DESC LIMIT 1"
        ).fetchone()
    return jsonify({"success": True, "resume": serialize_resume(row)})


@app.post("/api/roadmap/generate")
def create_roadmap():
    payload = request.get_json(silent=True) or {}
    target_role = payload.get("target_role") or "Software Engineer"
    if target_role not in SUPPORTED_ROLES:
        return error_response("Unsupported target role.", 422, {"supported_roles": SUPPORTED_ROLES})

    with get_db() as conn:
        profile = serialize_profile(ensure_user(conn))
        current_skills = normalize_skills(payload.get("current_skills") or profile.get("skills"))
        experience_level = payload.get("experience_level") or "Beginner"
        roadmap = generate_roadmap(target_role, current_skills, experience_level)
        cursor = conn.execute(
            """
            INSERT INTO roadmaps (
              user_id, target_role, current_skills, experience_level, stages
            )
            VALUES (1, ?, ?, ?, ?)
            """,
            (
                roadmap["target_role"],
                json_dump(current_skills),
                experience_level,
                json.dumps(roadmap["stages"], ensure_ascii=True),
            ),
        )
        row = conn.execute("SELECT * FROM roadmaps WHERE id = ?", (cursor.lastrowid,)).fetchone()
        conn.commit()
    return jsonify({"success": True, "roadmap": serialize_roadmap(row), "metadata": roadmap})


@app.get("/api/roadmap/latest")
def latest_roadmap():
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM roadmaps WHERE user_id = 1 ORDER BY created_at DESC, id DESC LIMIT 1"
        ).fetchone()
    return jsonify({"success": True, "roadmap": serialize_roadmap(row)})


def get_tasks_payload(conn):
    rows = conn.execute(
        "SELECT * FROM tasks WHERE user_id = 1 ORDER BY due_date ASC, id ASC"
    ).fetchall()
    stats = calculate_task_stats(rows)
    return {"tasks": [dict(row) for row in rows], "stats": stats}


@app.get("/api/tasks")
def get_tasks():
    with get_db() as conn:
        ensure_user(conn)
        payload = get_tasks_payload(conn)
    return jsonify({"success": True, **payload})


@app.post("/api/tasks")
def create_task():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    category = (payload.get("category") or "General").strip() or "General"
    due_date = payload.get("due_date") or date.today().isoformat()

    if not title:
        return error_response("Task title is required.", 422)
    date_error = validate_date(due_date, "due_date")
    if date_error:
        return error_response(date_error, 422)

    with get_db() as conn:
        ensure_user(conn)
        cursor = conn.execute(
            """
            INSERT INTO tasks (user_id, title, category, due_date, source)
            VALUES (1, ?, ?, ?, 'manual')
            """,
            (title, category, due_date),
        )
        task = dict(conn.execute("SELECT * FROM tasks WHERE id = ?", (cursor.lastrowid,)).fetchone())
        payload = get_tasks_payload(conn)
        conn.commit()
    return jsonify({"success": True, "task": task, **payload})


@app.post("/api/tasks/generate")
def generate_tasks():
    with get_db() as conn:
        ensure_user(conn)
        roadmap_row = conn.execute(
            "SELECT * FROM roadmaps WHERE user_id = 1 ORDER BY created_at DESC, id DESC LIMIT 1"
        ).fetchone()
        roadmap = serialize_roadmap(roadmap_row) if roadmap_row else None
        if not roadmap:
            profile = serialize_profile(get_profile_row(conn))
            generated = generate_roadmap(
                profile.get("target_role") or "Software Engineer",
                profile.get("skills") or [],
                "Beginner",
            )
            cursor = conn.execute(
                """
                INSERT INTO roadmaps (user_id, target_role, current_skills, experience_level, stages)
                VALUES (1, ?, ?, ?, ?)
                """,
                (
                    generated["target_role"],
                    json_dump(generated["current_skills"]),
                    generated["experience_level"],
                    json.dumps(generated["stages"], ensure_ascii=True),
                ),
            )
            roadmap = serialize_roadmap(
                conn.execute("SELECT * FROM roadmaps WHERE id = ?", (cursor.lastrowid,)).fetchone()
            )

        today_iso = date.today().isoformat()
        existing_today = conn.execute(
            "SELECT COUNT(*) AS count FROM tasks WHERE user_id = 1 AND due_date = ?",
            (today_iso,),
        ).fetchone()["count"]
        if existing_today == 0:
            for task in generate_tasks_from_roadmap(roadmap):
                conn.execute(
                    """
                    INSERT INTO tasks (user_id, roadmap_id, title, category, due_date, source)
                    VALUES (1, ?, ?, ?, ?, 'roadmap')
                    """,
                    (roadmap["id"], task["title"], task["category"], task["due_date"]),
                )
        payload = get_tasks_payload(conn)
        conn.commit()
    return jsonify({"success": True, **payload})


@app.post("/api/tasks/complete")
@app.post("/api/tasks/<int:task_id>/complete")
def complete_task(task_id=None):
    payload = request.get_json(silent=True) or {}
    task_id = task_id or payload.get("task_id")
    if not task_id:
        return error_response("task_id is required.")
    completed = payload.get("completed", True)
    completed_at = now_iso() if completed else None
    with get_db() as conn:
        row = conn.execute("SELECT * FROM tasks WHERE id = ? AND user_id = 1", (task_id,)).fetchone()
        if not row:
            return error_response("Task not found.", 404)
        conn.execute("UPDATE tasks SET completed_at = ? WHERE id = ?", (completed_at, task_id))
        payload = get_tasks_payload(conn)
        conn.commit()
    return jsonify({"success": True, **payload})


@app.post("/api/interview/start")
def start_interview():
    payload = request.get_json(silent=True) or {}
    question = random_question(payload.get("question_type") or payload.get("type") or "technical")
    return jsonify({"success": True, **question})


@app.post("/api/interview/answer")
def save_interview_answer():
    payload = request.get_json(silent=True) or {}
    question = (payload.get("question") or "").strip()
    answer = (payload.get("answer") or "").strip()
    question_type = (payload.get("question_type") or "technical").lower()
    if not question:
        return error_response("Question is required.")
    if len(answer.split()) < 10:
        return error_response("Answer is too short. Write at least 10 words.", 422)

    result = score_answer(question_type, answer)
    with get_db() as conn:
        ensure_user(conn)
        cursor = conn.execute(
            """
            INSERT INTO interviews (user_id, question_type, question, answer, score, feedback)
            VALUES (1, ?, ?, ?, ?, ?)
            """,
            (
                question_type,
                question,
                answer,
                result["score"],
                json_dump(result["feedback"]),
            ),
        )
        row = conn.execute("SELECT * FROM interviews WHERE id = ?", (cursor.lastrowid,)).fetchone()
        conn.commit()
    return jsonify({"success": True, "interview": serialize_interview(row), "analysis": result})


@app.get("/api/interview/history")
def interview_history():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM interviews WHERE user_id = 1 ORDER BY created_at DESC, id DESC"
        ).fetchall()
    return jsonify({"success": True, "history": [serialize_interview(row) for row in rows]})


def serialize_application(row):
    return dict(row) if row else None


def application_analytics(rows):
    items = [dict(row) for row in rows]
    total = len(items)
    selected = len([item for item in items if item["status"] == "Selected"])
    interviews = len([item for item in items if item["status"] in {"Interview", "Selected"}])
    return {
        "total": total,
        "success_rate": round((selected / total) * 100) if total else 0,
        "interview_rate": round((interviews / total) * 100) if total else 0,
        "by_status": {status: len([item for item in items if item["status"] == status]) for status in sorted(STATUSES)},
    }


@app.get("/api/applications")
def list_applications():
    with get_db() as conn:
        ensure_user(conn)
        rows = conn.execute(
            "SELECT * FROM applications WHERE user_id = 1 ORDER BY date_applied DESC, id DESC"
        ).fetchall()
    return jsonify({
        "success": True,
        "applications": [serialize_application(row) for row in rows],
        "analytics": application_analytics(rows),
    })


@app.post("/api/applications")
def create_application():
    payload = request.get_json(silent=True) or {}
    company = (payload.get("company_name") or "").strip()
    role = (payload.get("role") or "").strip()
    status = payload.get("status") or "Applied"
    applied = payload.get("date_applied") or date.today().isoformat()
    if not company or not role:
        return error_response("Company name and role are required.", 422)
    if status not in STATUSES:
        return error_response("Invalid application status.", 422, {"statuses": sorted(STATUSES)})
    date_error = validate_date(applied, "date_applied")
    if date_error:
        return error_response(date_error, 422)

    with get_db() as conn:
        ensure_user(conn)
        cursor = conn.execute(
            """
            INSERT INTO applications (user_id, company_name, role, date_applied, status)
            VALUES (1, ?, ?, ?, ?)
            """,
            (company, role, applied, status),
        )
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (cursor.lastrowid,)).fetchone()
        conn.commit()
    return jsonify({"success": True, "application": serialize_application(row)})


@app.put("/api/applications/<int:application_id>")
def update_application(application_id):
    payload = request.get_json(silent=True) or {}
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM applications WHERE id = ? AND user_id = 1",
            (application_id,),
        ).fetchone()
        if not row:
            return error_response("Application not found.", 404)

        data = dict(row)
        data.update({key: value for key, value in payload.items() if value is not None})
        status = data.get("status") or "Applied"
        if status not in STATUSES:
            return error_response("Invalid application status.", 422, {"statuses": sorted(STATUSES)})
        applied = data.get("date_applied") or date.today().isoformat()
        date_error = validate_date(applied, "date_applied")
        if date_error:
            return error_response(date_error, 422)

        conn.execute(
            """
            UPDATE applications
            SET company_name = ?, role = ?, date_applied = ?, status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (
                (data.get("company_name") or "").strip(),
                (data.get("role") or "").strip(),
                applied,
                status,
                application_id,
            ),
        )
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        conn.commit()
    return jsonify({"success": True, "application": serialize_application(updated)})


@app.delete("/api/applications/<int:application_id>")
def delete_application(application_id):
    with get_db() as conn:
        conn.execute("DELETE FROM applications WHERE id = ? AND user_id = 1", (application_id,))
        conn.commit()
    return jsonify({"success": True, "message": "Application deleted."})


@app.get("/api/applications/analytics")
def get_application_analytics():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM applications WHERE user_id = 1").fetchall()
    return jsonify({"success": True, "analytics": application_analytics(rows)})


@app.get("/api/dashboard")
def dashboard():
    with get_db() as conn:
        ensure_user(conn)
        profile = serialize_profile(get_profile_row(conn))
        resume = serialize_resume(conn.execute(
            "SELECT * FROM resumes WHERE user_id = 1 ORDER BY created_at DESC, id DESC LIMIT 1"
        ).fetchone())
        roadmap = serialize_roadmap(conn.execute(
            "SELECT * FROM roadmaps WHERE user_id = 1 ORDER BY created_at DESC, id DESC LIMIT 1"
        ).fetchone())
        task_rows = conn.execute("SELECT * FROM tasks WHERE user_id = 1").fetchall()
        interview_rows = conn.execute("SELECT * FROM interviews WHERE user_id = 1").fetchall()
        app_rows = conn.execute("SELECT * FROM applications WHERE user_id = 1").fetchall()

    task_stats = calculate_task_stats(task_rows)
    interview_scores = [row["score"] for row in interview_rows]
    interview_score = round(sum(interview_scores) / len(interview_scores)) if interview_scores else 0
    app_stats = application_analytics(app_rows)
    roadmap_progress = round((task_stats["completed"] / task_stats["total"]) * 100) if task_stats["total"] else 0

    return jsonify({
        "success": True,
        "dashboard": {
            "profile": profile,
            "ats_score": resume["ats_score"] if resume else 0,
            "roadmap_progress": roadmap_progress,
            "tasks_completed": task_stats["completed"],
            "daily_completion": task_stats["daily_completion"],
            "interview_score": interview_score,
            "applications_sent": app_stats["total"],
            "success_rate": app_stats["success_rate"],
            "interview_rate": app_stats["interview_rate"],
            "streak_count": task_stats["streak"],
            "latest_resume": resume,
            "latest_roadmap": roadmap,
            "application_status": app_stats["by_status"],
        },
    })


init_db()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
