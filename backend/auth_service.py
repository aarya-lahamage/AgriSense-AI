import sqlite3
import hashlib
import os
import jwt
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "fallback-dev-key")
ALGORITHM = "HS256"
TOKEN_EXPIRE_DAYS = 7

DB_PATH = os.path.join(os.path.dirname(__file__), "agrisense.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            region TEXT,
            role TEXT NOT NULL DEFAULT 'farmer',
            created_at TEXT NOT NULL
        )
    """)
    # Safe migration for existing agrisense.db files created before `role` existed
    cols = [r["name"] for r in conn.execute("PRAGMA table_info(users)").fetchall()]
    if "role" not in cols:
        conn.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'farmer'")

    conn.execute("""
        CREATE TABLE IF NOT EXISTS mandi_rates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            crop TEXT NOT NULL,
            crop_name TEXT NOT NULL,
            variety TEXT,
            state TEXT NOT NULL DEFAULT 'Maharashtra',
            district TEXT NOT NULL,
            market TEXT NOT NULL,
            min_price REAL NOT NULL,
            max_price REAL NOT NULL,
            modal_price REAL NOT NULL,
            unit TEXT NOT NULL DEFAULT '₹/Quintal',
            market_date TEXT NOT NULL,
            source TEXT NOT NULL,
            verified INTEGER NOT NULL DEFAULT 0,
            updated_by INTEGER,
            updated_by_name TEXT,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (updated_by) REFERENCES users (id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS mandi_audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mandi_rate_id INTEGER,
            action TEXT NOT NULL,
            crop TEXT NOT NULL,
            market TEXT NOT NULL,
            district TEXT NOT NULL,
            details TEXT,
            changed_by INTEGER,
            changed_by_name TEXT,
            changed_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS admin_permissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            district TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(user_id, district),
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            module TEXT NOT NULL,
            summary TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            amount REAL NOT NULL,
            note TEXT,
            date TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)
    conn.commit()
    conn.close()


def hash_password(password, salt=None):
    if salt is None:
        salt = os.urandom(16).hex()
    hashed = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 100_000).hex()
    return salt, hashed


def verify_password(password, salt, stored_hash):
    _, hashed = hash_password(password, salt)
    return hashed == stored_hash


def create_token(user_id, email, role="farmer"):
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=TOKEN_EXPIRE_DAYS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token):
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise ValueError("Session expired, please log in again")
    except jwt.InvalidTokenError:
        raise ValueError("Invalid session")


def register_user(name, email, password, region=None):
    clean_name = (name or "").strip()
    clean_email = (email or "").strip().lower()
    if not clean_name:
        raise ValueError("Name is required")
    if not clean_email or "@" not in clean_email:
        raise ValueError("Please enter a valid email address")
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters")

    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE LOWER(email) = ?", (clean_email,)).fetchone()
    if existing:
        conn.close()
        raise ValueError("An account with this email already exists")

    salt, hashed = hash_password(password)
    cursor = conn.execute(
        "INSERT INTO users (name, email, password_hash, salt, region, role, created_at) VALUES (?, ?, ?, ?, ?, 'farmer', ?)",
        (clean_name, clean_email, hashed, salt, region.strip() if region else None, datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()
    return {"id": user_id, "name": clean_name, "email": clean_email, "region": region.strip() if region else None, "role": "farmer"}


DISTRICT_CANONICAL = {
    "chhatrapati sambhajinagar": "aurangabad",
    "sambhajinagar": "aurangabad",
    "dharashiv": "osmanabad",
    "ahilyanagar": "ahmednagar",
    "ahmadnagar": "ahmednagar",
}


def normalize_district_name(district: str) -> str:
    cleaned = (district or "").strip()
    return cleaned


def is_district_authorized(assigned_districts: list[str], target_district: str) -> bool:
    if not assigned_districts:
        return False
    if "*" in assigned_districts:
        return True
    target_low = (target_district or "").strip().lower()
    if not target_low:
        return False
    target_canon = DISTRICT_CANONICAL.get(target_low, target_low)
    for d in assigned_districts:
        d_low = (d or "").strip().lower()
        d_canon = DISTRICT_CANONICAL.get(d_low, d_low)
        if d_low == target_low or d_canon == target_canon:
            return True
    return False


def get_admin_districts(user_id: int) -> list[str]:
    conn = get_db()
    rows = conn.execute(
        "SELECT district FROM admin_permissions WHERE user_id = ? ORDER BY district ASC",
        (user_id,),
    ).fetchall()
    conn.close()
    return [r["district"] for r in rows]


def set_admin_districts(user_id: int, districts: list[str]) -> list[str]:
    clean = []
    seen = set()
    for d in districts or []:
        val = normalize_district_name(d)
        if val and val.lower() not in seen:
            seen.add(val.lower())
            clean.append(val)
    conn = get_db()
    conn.execute("DELETE FROM admin_permissions WHERE user_id = ?", (user_id,))
    now_iso = datetime.now(timezone.utc).isoformat()
    for d in clean:
        conn.execute(
            "INSERT INTO admin_permissions (user_id, district, created_at) VALUES (?, ?, ?)",
            (user_id, d, now_iso),
        )
    conn.commit()
    conn.close()
    return clean


def authenticate_user(email, password):
    clean_email = (email or "").strip().lower()
    if not clean_email or not password:
        raise ValueError("Email and password are required")
    conn = get_db()
    row = conn.execute("SELECT * FROM users WHERE LOWER(email) = ?", (clean_email,)).fetchone()
    conn.close()
    if not row:
        raise ValueError("No account found with this email")
    if not verify_password(password, row["salt"], row["password_hash"]):
        raise ValueError("Incorrect password")
    role = row["role"] if "role" in row.keys() and row["role"] else "farmer"
    districts = get_admin_districts(row["id"]) if role == "admin" else []
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "region": row["region"],
        "role": role,
        "assigned_districts": districts,
    }


def get_user_by_id(user_id):
    conn = get_db()
    row = conn.execute("SELECT id, name, email, region, role FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    if not row:
        return None
    role = row["role"] or "farmer"
    districts = get_admin_districts(row["id"]) if role == "admin" else []
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "region": row["region"],
        "role": role,
        "assigned_districts": districts,
    }


def ensure_admin_user(email: str, password: str, name: str = "AgriSense Admin", districts: list[str] | None = None):
    """Create or promote an admin user via server-side configuration/CLI (never public register)."""
    clean_email = (email or "").strip().lower()
    if not clean_email or not password or len(password) < 8:
        raise ValueError("Admin email and password (min 8 chars) required")
    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE LOWER(email) = ?", (clean_email,)).fetchone()
    salt, hashed = hash_password(password)
    if existing:
        conn.execute(
            "UPDATE users SET password_hash = ?, salt = ?, role = 'admin', name = ? WHERE id = ?",
            (hashed, salt, name, existing["id"]),
        )
        user_id = existing["id"]
    else:
        cursor = conn.execute(
            "INSERT INTO users (name, email, password_hash, salt, region, role, created_at) VALUES (?, ?, ?, ?, 'Maharashtra', 'admin', ?)",
            (name, clean_email, hashed, salt, datetime.now(timezone.utc).isoformat()),
        )
        user_id = cursor.lastrowid
    conn.commit()
    conn.close()
    if districts is not None:
        assigned = set_admin_districts(user_id, districts)
    else:
        existing_districts = get_admin_districts(user_id)
        assigned = existing_districts if existing_districts else set_admin_districts(user_id, ["*"])
    return {"id": user_id, "name": name, "email": clean_email, "role": "admin", "assigned_districts": assigned}


def save_prediction(user_id, module, summary):
    conn = get_db()
    conn.execute(
        "INSERT INTO predictions (user_id, module, summary, created_at) VALUES (?, ?, ?, ?)",
        (user_id, module, summary, datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()
    conn.close()


def get_user_history(user_id, limit=20):
    conn = get_db()
    rows = conn.execute(
        "SELECT id, module, summary, created_at FROM predictions WHERE user_id = ? ORDER BY id DESC LIMIT ?",
        (user_id, limit),
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


def update_user(user_id, name=None, region=None):
    conn = get_db()
    fields = []
    values = []
    if name is not None:
        fields.append("name = ?")
        values.append(name)
    if region is not None:
        fields.append("region = ?")
        values.append(region)
    if not fields:
        conn.close()
        return get_user_by_id(user_id)
    values.append(user_id)
    conn.execute(f"UPDATE users SET {', '.join(fields)} WHERE id = ?", values)
    conn.commit()
    conn.close()
    return get_user_by_id(user_id)


def delete_all_history(user_id):
    conn = get_db()
    conn.execute("DELETE FROM predictions WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()


# ── Expenses CRUD ─────────────────────────────────────────────

def add_expense(user_id, category, amount, note, date_str):
    conn = get_db()
    conn.execute(
        "INSERT INTO expenses (user_id, category, amount, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (user_id, category, amount, note, date_str, datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()
    conn.close()


def get_expenses(user_id):
    conn = get_db()
    rows = conn.execute(
        "SELECT id, category, amount, note, date, created_at FROM expenses WHERE user_id = ? ORDER BY id DESC",
        (user_id,),
    ).fetchall()
    total_row = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    conn.close()
    return [dict(r) for r in rows], total_row["total"]


def delete_expense(user_id, expense_id):
    """Delete an expense only if it belongs to the given user. Returns True if deleted."""
    conn = get_db()
    row = conn.execute(
        "SELECT id FROM expenses WHERE id = ? AND user_id = ?", (expense_id, user_id)
    ).fetchone()
    if not row:
        conn.close()
        return False
    conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))
    conn.commit()
    conn.close()
    return True
