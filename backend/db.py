import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
STORAGE_DIR = BASE_DIR / "storage"
UPLOAD_DIR = STORAGE_DIR / "uploads"
DB_PATH = STORAGE_DIR / "careerpilot.sqlite"
SCHEMA_PATH = BASE_DIR / "schema.sql"


def ensure_storage():
    STORAGE_DIR.mkdir(exist_ok=True)
    UPLOAD_DIR.mkdir(exist_ok=True)


@contextmanager
def get_db():
    """Yield a SQLite connection and guarantee it is closed afterwards.

    sqlite3.Connection's own context manager only commits/rolls back the
    transaction on exit - it does NOT close the connection. Wrapping it in
    this contextmanager ensures every `with get_db() as conn:` call site
    also closes the connection, committing on success and rolling back on
    error, so connections are never leaked.
    """
    ensure_storage()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    ensure_storage()
    with get_db() as conn:
      conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))


def row_to_dict(row):
    return dict(row) if row else None


def json_load(value, fallback=None):
    if fallback is None:
        fallback = []
    if value is None:
        return fallback
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return fallback


def json_dump(value):
    return json.dumps(value or [], ensure_ascii=True)


def serialize_profile(row):
    profile = row_to_dict(row)
    if not profile:
        return None
    profile["skills"] = json_load(profile.get("skills"), [])
    return profile


def serialize_resume(row):
    resume = row_to_dict(row)
    if not resume:
        return None
    resume["parsed_content"] = json_load(resume.get("parsed_content"), {})
    resume["missing_skills"] = json_load(resume.get("missing_skills"), [])
    resume["strengths"] = json_load(resume.get("strengths"), [])
    resume["weaknesses"] = json_load(resume.get("weaknesses"), [])
    resume["suggestions"] = json_load(resume.get("suggestions"), [])
    return resume


def serialize_roadmap(row):
    roadmap = row_to_dict(row)
    if not roadmap:
        return None
    roadmap["current_skills"] = json_load(roadmap.get("current_skills"), [])
    roadmap["stages"] = json_load(roadmap.get("stages"), [])
    return roadmap


def serialize_interview(row):
    interview = row_to_dict(row)
    if not interview:
        return None
    interview["feedback"] = json_load(interview.get("feedback"), [])
    return interview
