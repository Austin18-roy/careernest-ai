import re
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text

db = SQLAlchemy()


def parse_salary_bounds(salary_text: str):
    """Extract approximate monthly-equivalent numeric bounds from strings like '₹15,000–₹25,000/month' or '₹4.5–₹6.0 LPA'."""
    if not salary_text:
        return 0, 0
    lower = salary_text.lower()
    nums = [float(n.replace(",", "")) for n in re.findall(r"\d+(?:,\d+)*(?:\.\d+)?", salary_text)]
    if not nums:
        return 0, 0
    low = nums[0]
    high = nums[1] if len(nums) > 1 else low
    if "lpa" in lower:
        low = round((low * 100000) / 12)
        high = round((high * 100000) / 12)
    return int(low), int(high)


def migrate_database(engine):
    """Idempotently add new columns to existing SQLite tables without deleting records."""
    new_job_columns = [
        ("work_mode", "VARCHAR(40) NOT NULL DEFAULT 'On-site'"),
        ("industry", "VARCHAR(80) NOT NULL DEFAULT 'Software & IT'"),
        ("responsibilities", "TEXT DEFAULT ''"),
        ("benefits", "TEXT DEFAULT ''"),
        ("salary_min", "INTEGER DEFAULT 0"),
        ("salary_max", "INTEGER DEFAULT 0"),
        ("total_openings", "INTEGER NOT NULL DEFAULT 1"),
        ("positions_filled", "INTEGER NOT NULL DEFAULT 0"),
    ]

    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(jobs)")).fetchall()}
        for col_name, col_def in new_job_columns:
            if col_name not in cols:
                conn.execute(text(f"ALTER TABLE jobs ADD COLUMN {col_name} {col_def}"))

        rows = conn.execute(
            text("SELECT id, location, salary_range, work_mode, salary_min FROM jobs")
        ).fetchall()
        for job_id, location, salary_range, work_mode, s_min in rows:
            updates = {}
            if location and "remote" in location.lower() and work_mode == "On-site":
                updates["work_mode"] = "Remote"
            if (not s_min or s_min == 0) and salary_range:
                parsed_min, parsed_max = parse_salary_bounds(salary_range)
                if parsed_min > 0:
                    updates["salary_min"] = parsed_min
                    updates["salary_max"] = parsed_max
            if updates:
                set_clause = ", ".join(f"{k} = :{k}" for k in updates)
                updates["id"] = job_id
                conn.execute(text(f"UPDATE jobs SET {set_clause} WHERE id = :id"), updates)
