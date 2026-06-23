from datetime import date, timedelta


DEFAULT_TASKS = [
    ("Solve 2 DSA questions", "Coding"),
    ("Update one resume bullet with measurable impact", "Resume"),
    ("Apply to 5 internships or entry-level roles", "Applications"),
    ("Practice one behavioral interview answer", "Interview"),
]


def generate_tasks_from_roadmap(roadmap, start_date=None):
    start = start_date or date.today()
    stages = roadmap.get("stages") or []
    tasks = []

    for stage_index, stage in enumerate(stages):
        due = start + timedelta(days=stage_index)
        skills = stage.get("required_skills") or []
        projects = stage.get("recommended_projects") or []
        topics = stage.get("interview_topics") or []

        if skills:
            tasks.append({
                "title": f"Learn or revise {skills[0]}",
                "category": "Learning",
                "due_date": due.isoformat(),
            })
        if len(skills) > 1:
            tasks.append({
                "title": f"Practice {skills[1]} with 2 hands-on exercises",
                "category": "Practice",
                "due_date": due.isoformat(),
            })
        if projects:
            tasks.append({
                "title": f"Build one feature for: {projects[0]}",
                "category": "Project",
                "due_date": due.isoformat(),
            })
        if topics:
            tasks.append({
                "title": f"Prepare interview notes for {topics[0]}",
                "category": "Interview",
                "due_date": due.isoformat(),
            })

    if not tasks:
        tasks = [
            {"title": title, "category": category, "due_date": start.isoformat()}
            for title, category in DEFAULT_TASKS
        ]

    tasks.append({
        "title": "Apply to 5 internships and log them in the tracker",
        "category": "Applications",
        "due_date": start.isoformat(),
    })
    return tasks[:10]


def calculate_task_stats(rows):
    today = date.today()
    today_iso = today.isoformat()
    all_rows = [dict(row) for row in rows]
    today_tasks = [task for task in all_rows if task["due_date"] == today_iso]
    completed_today = [task for task in today_tasks if task.get("completed_at")]
    completed_total = [task for task in all_rows if task.get("completed_at")]
    completion = round((len(completed_today) / len(today_tasks)) * 100) if today_tasks else 0

    completed_dates = {
        task["completed_at"][:10]
        for task in completed_total
        if task.get("completed_at")
    }

    streak = 0
    cursor = today
    if today.isoformat() not in completed_dates:
        cursor = today - timedelta(days=1)

    while cursor.isoformat() in completed_dates:
        streak += 1
        cursor -= timedelta(days=1)

    return {
        "total": len(all_rows),
        "completed": len(completed_total),
        "today_total": len(today_tasks),
        "today_completed": len(completed_today),
        "daily_completion": completion,
        "streak": streak,
    }
