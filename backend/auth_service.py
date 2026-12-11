import sqlite3
import hashlib
import os
import re
import jwt
from urllib.parse import urlparse
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "fallback-dev-key")
ALGORITHM = "HS256"
TOKEN_EXPIRE_DAYS = 7

_DEFAULT_DB_PATH = os.path.join(os.path.dirname(__file__), "agrisense.db")
DB_PATH = os.getenv("AGRISENSE_DB_PATH", "").strip() or _DEFAULT_DB_PATH
_db_parent = os.path.dirname(os.path.abspath(DB_PATH))
if _db_parent:
    os.makedirs(_db_parent, exist_ok=True)


def _get_database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        return ""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://") and "sslmode=" not in url:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}sslmode=require"
    return url


def is_postgres() -> bool:
    return _get_database_url().startswith("postgresql://")


class _DualRow(dict):
    """Dict row that also supports integer indexing (row[0]) like sqlite3.Row."""
    def __init__(self, data: dict):
        super().__init__(data)
        self._values = list(data.values())

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return super().__getitem__(key)


class _PgCursorWrapper:
    def __init__(self, cur, lastrowid=None):
        self._cur = cur
        self.lastrowid = lastrowid

    def fetchone(self):
        row = self._cur.fetchone()
        return _DualRow(row) if row is not None else None

    def fetchall(self):
        return [_DualRow(r) for r in self._cur.fetchall()]


def _translate_sql_to_pg(sql: str) -> tuple[str, bool]:
    """Translate SQLite `?` placeholders to `%s` and append `RETURNING id` on INSERT."""
    out = []
    in_single_quote = False
    for ch in sql:
        if ch == "'":
            in_single_quote = not in_single_quote
            out.append(ch)
        elif ch == "?" and not in_single_quote:
            out.append("%s")
        else:
            out.append(ch)
    pg_sql = "".join(out).strip()

    has_returning = False
    if re.match(r"^INSERT\s+INTO\s+", pg_sql, re.IGNORECASE) and "RETURNING" not in pg_sql.upper():
        pg_sql = pg_sql.rstrip(";") + " RETURNING id"
        has_returning = True
    return pg_sql, has_returning


class _PgConnectionWrapper:
    def __init__(self, conn):
        self._conn = conn

    def execute(self, sql: str, params=()):
        pg_sql, has_returning = _translate_sql_to_pg(sql)
        cur = self._conn.cursor()
        cur.execute(pg_sql, tuple(params) if params is not None else ())
        lastrowid = None
        if has_returning:
            row = cur.fetchone()
            if row is not None:
                lastrowid = row.get("id") if isinstance(row, dict) else row[0]
        return _PgCursorWrapper(cur, lastrowid=lastrowid)

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


def get_db():
    db_url = _get_database_url()
    if db_url.startswith("postgresql://"):
        import psycopg
        from psycopg.rows import dict_row
        # Disable server-side prepared statements for Supabase Transaction Pooler (PgBouncer port 6543)
        conn = psycopg.connect(
            db_url,
            row_factory=dict_row,
            prepare_threshold=None,
            connect_timeout=10,
        )
        return _PgConnectionWrapper(conn)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    if is_postgres():
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                region TEXT,
                role TEXT NOT NULL DEFAULT 'farmer',
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS mandi_rates (
                id SERIAL PRIMARY KEY,
                crop TEXT NOT NULL,
                crop_name TEXT NOT NULL,
                variety TEXT,
                state TEXT NOT NULL DEFAULT 'Maharashtra',
                district TEXT NOT NULL,
                market TEXT NOT NULL,
                min_price DOUBLE PRECISION NOT NULL,
                max_price DOUBLE PRECISION NOT NULL,
                modal_price DOUBLE PRECISION NOT NULL,
                unit TEXT NOT NULL DEFAULT '₹/Quintal',
                market_date TEXT NOT NULL,
                source TEXT NOT NULL,
                verified INTEGER NOT NULL DEFAULT 0,
                updated_by INTEGER REFERENCES users (id),
                updated_by_name TEXT,
                updated_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS mandi_audit_log (
                id SERIAL PRIMARY KEY,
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
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users (id),
                district TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(user_id, district)
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users (id),
                module TEXT NOT NULL,
                summary TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS expenses (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users (id),
                category TEXT NOT NULL,
                amount DOUBLE PRECISION NOT NULL,
                note TEXT,
                date TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
    else:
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

    # Optional non-wildcard startup admin bootstrap when configured via Render env vars
    env_admin_email = os.getenv("ADMIN_EMAIL", "").strip()
    env_admin_password = os.getenv("ADMIN_PASSWORD", "").strip()
    if env_admin_email and len(env_admin_password) >= 8:
        env_admin_name = os.getenv("ADMIN_NAME", "Pune APMC Admin").strip() or "Pune APMC Admin"
        raw_districts = os.getenv("ADMIN_DISTRICTS", "Pune").strip() or "Pune"
        districts = [d.strip() for d in raw_districts.split(",") if d.strip() and d.strip() != "*"]
        if not districts:
            districts = ["Pune"]
        try:
            ensure_admin_user(env_admin_email, env_admin_password, name=env_admin_name, districts=districts)
        except Exception as _adm_err:
            print(f"[auth_service] Startup admin bootstrap warning: {_adm_err}")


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


# ── Read-Only Admin Database Viewer (Secrets Stripped, RBAC Scoped) ───────────

def get_db_storage_status(assigned_districts: list[str] | None = None) -> dict:
    """Return non-sensitive SQLite storage metadata and table counts."""
    conn = get_db()
    is_wildcard = bool(assigned_districts and "*" in assigned_districts)
    norm_districts = [d.strip().lower() for d in (assigned_districts or []) if d.strip() and d.strip() != "*"]

    def _count(sql: str, params: tuple = ()) -> int:
        row = conn.execute(sql, params).fetchone()
        return int(row[0]) if row else 0

    if is_wildcard:
        users_count = _count("SELECT COUNT(*) FROM users")
        preds_count = _count("SELECT COUNT(*) FROM predictions WHERE module != 'soil_ocr'")
        ocr_count = _count("SELECT COUNT(*) FROM predictions WHERE module = 'soil_ocr'")
        exp_count = _count("SELECT COUNT(*) FROM expenses")
        mandi_count = _count("SELECT COUNT(*) FROM mandi_rates")
        audit_count = _count("SELECT COUNT(*) FROM mandi_audit_log")
    elif norm_districts:
        ph = ",".join("?" for _ in norm_districts)
        t = tuple(norm_districts)
        users_count = _count(f"SELECT COUNT(*) FROM users WHERE LOWER(COALESCE(region, '')) IN ({ph})", t)
        preds_count = _count(
            f"SELECT COUNT(*) FROM predictions p JOIN users u ON p.user_id = u.id WHERE p.module != 'soil_ocr' AND LOWER(COALESCE(u.region, '')) IN ({ph})",
            t,
        )
        ocr_count = _count(
            f"SELECT COUNT(*) FROM predictions p JOIN users u ON p.user_id = u.id WHERE p.module = 'soil_ocr' AND LOWER(COALESCE(u.region, '')) IN ({ph})",
            t,
        )
        exp_count = _count(
            f"SELECT COUNT(*) FROM expenses e JOIN users u ON e.user_id = u.id WHERE LOWER(COALESCE(u.region, '')) IN ({ph})",
            t,
        )
        mandi_count = _count(f"SELECT COUNT(*) FROM mandi_rates WHERE LOWER(district) IN ({ph})", t)
        audit_count = _count(f"SELECT COUNT(*) FROM mandi_audit_log WHERE LOWER(district) IN ({ph})", t)
    else:
        users_count = preds_count = ocr_count = exp_count = mandi_count = audit_count = 0

    pg_mode = is_postgres()
    if pg_mode:
        try:
            size_row = conn.execute("SELECT pg_database_size(current_database()) AS sz").fetchone()
            file_size = int(size_row["sz"]) if size_row else 0
        except Exception:
            file_size = 0
        parsed_host = urlparse(_get_database_url()).hostname or "supabase-postgres"
        engine_label = "Supabase PostgreSQL"
        db_location = f"{parsed_host}/postgres"
        persistent_flag = True
        note_text = "Connected to persistent Supabase PostgreSQL cloud database (survives Render redeployments)."
    else:
        file_size = os.path.getsize(DB_PATH) if os.path.isfile(DB_PATH) else 0
        custom_mount = bool(os.getenv("AGRISENSE_DB_PATH", "").strip())
        engine_label = "SQLite"
        db_location = DB_PATH
        persistent_flag = custom_mount
        note_text = (
            "Mounted via AGRISENSE_DB_PATH persistent storage."
            if custom_mount
            else "Using container-local backend/agrisense.db (set DATABASE_URL for Supabase PostgreSQL)."
        )

    conn.close()

    return {
        "engine": engine_label,
        "db_path": db_location,
        "persistent_mount": persistent_flag,
        "persistence_note": note_text,
        "file_size_bytes": file_size,
        "counts": {
            "users": users_count,
            "predictions": preds_count,
            "soil_ocr": ocr_count,
            "expenses": exp_count,
            "mandi_rates": mandi_count,
            "mandi_audit_log": audit_count,
        },
    }


def query_admin_db_records(
    table: str,
    assigned_districts: list[str] | None = None,
    search: str = "",
    district_filter: str = "",
    module_filter: str = "",
    page: int = 1,
    limit: int = 20,
) -> dict:
    """
    Read-only, RBAC-scoped query for the Admin Portal Database Records viewer.
    Never returns password_hash, salt, tokens, or API keys.
    """
    allowed_tables = {"users", "predictions", "soil_ocr", "expenses", "mandi_rates", "mandi_audit_log"}
    if table not in allowed_tables:
        raise ValueError(f"Unsupported table '{table}'. Allowed: {sorted(allowed_tables)}")

    is_wildcard = bool(assigned_districts and "*" in assigned_districts)
    norm_districts = [d.strip().lower() for d in (assigned_districts or []) if d.strip() and d.strip() != "*"]
    if not is_wildcard and not norm_districts:
        return {"table": table, "columns": [], "rows": [], "total": 0, "page": 1, "limit": limit, "total_pages": 1}

    page = max(1, int(page))
    limit = max(1, min(100, int(limit)))
    offset = (page - 1) * limit
    q = (search or "").strip().lower()
    d_filt = (district_filter or "").strip().lower()
    m_filt = (module_filter or "").strip().lower()

    where_clauses: list[str] = []
    params: list = []

    if table == "users":
        base_select = "SELECT id, name, email, COALESCE(region, '') AS region, COALESCE(role, 'farmer') AS role, created_at FROM users"
        columns = ["id", "name", "email", "region", "role", "created_at"]
        if not is_wildcard:
            ph = ",".join("?" for _ in norm_districts)
            where_clauses.append(f"LOWER(COALESCE(region, '')) IN ({ph})")
            params.extend(norm_districts)
        if d_filt:
            where_clauses.append("LOWER(COALESCE(region, '')) = ?")
            params.append(d_filt)
        if q:
            where_clauses.append("(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(COALESCE(region, '')) LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%"])
        order_by = "ORDER BY id DESC"

    elif table in ("predictions", "soil_ocr"):
        base_select = (
            "SELECT p.id, u.name AS user_name, u.email AS user_email, COALESCE(u.region, '') AS region, "
            "p.module, p.summary, p.created_at "
            "FROM predictions p JOIN users u ON p.user_id = u.id"
        )
        columns = ["id", "user_name", "user_email", "region", "module", "summary", "created_at"]
        if table == "soil_ocr":
            where_clauses.append("p.module = 'soil_ocr'")
        else:
            where_clauses.append("p.module != 'soil_ocr'")
            if m_filt:
                where_clauses.append("LOWER(p.module) = ?")
                params.append(m_filt)
        if not is_wildcard:
            ph = ",".join("?" for _ in norm_districts)
            where_clauses.append(f"LOWER(COALESCE(u.region, '')) IN ({ph})")
            params.extend(norm_districts)
        if d_filt:
            where_clauses.append("LOWER(COALESCE(u.region, '')) = ?")
            params.append(d_filt)
        if q:
            where_clauses.append("(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(p.summary) LIKE ? OR LOWER(p.module) LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%", f"%{q}%"])
        order_by = "ORDER BY p.id DESC"

    elif table == "expenses":
        base_select = (
            "SELECT e.id, u.name AS user_name, u.email AS user_email, COALESCE(u.region, '') AS region, "
            "e.category, e.amount, COALESCE(e.note, '') AS note, e.date, e.created_at "
            "FROM expenses e JOIN users u ON e.user_id = u.id"
        )
        columns = ["id", "user_name", "user_email", "region", "category", "amount", "note", "date", "created_at"]
        if not is_wildcard:
            ph = ",".join("?" for _ in norm_districts)
            where_clauses.append(f"LOWER(COALESCE(u.region, '')) IN ({ph})")
            params.extend(norm_districts)
        if d_filt:
            where_clauses.append("LOWER(COALESCE(u.region, '')) = ?")
            params.append(d_filt)
        if q:
            where_clauses.append("(LOWER(u.name) LIKE ? OR LOWER(e.category) LIKE ? OR LOWER(COALESCE(e.note, '')) LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%"])
        order_by = "ORDER BY e.id DESC"

    elif table == "mandi_rates":
        base_select = (
            "SELECT id, crop, crop_name, COALESCE(variety, '') AS variety, district, market, "
            "min_price, max_price, modal_price, unit, market_date, source, verified, COALESCE(updated_by_name, '') AS updated_by_name, updated_at "
            "FROM mandi_rates"
        )
        columns = ["id", "crop", "crop_name", "variety", "district", "market", "min_price", "max_price", "modal_price", "unit", "market_date", "source", "verified", "updated_by_name", "updated_at"]
        if not is_wildcard:
            ph = ",".join("?" for _ in norm_districts)
            where_clauses.append(f"LOWER(district) IN ({ph})")
            params.extend(norm_districts)
        if d_filt:
            where_clauses.append("LOWER(district) = ?")
            params.append(d_filt)
        if q:
            where_clauses.append("(LOWER(crop_name) LIKE ? OR LOWER(market) LIKE ? OR LOWER(district) LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%"])
        order_by = "ORDER BY id DESC"

    else:  # mandi_audit_log
        base_select = (
            "SELECT id, mandi_rate_id, action, crop, market, district, COALESCE(details, '') AS details, "
            "COALESCE(changed_by_name, '') AS changed_by_name, changed_at "
            "FROM mandi_audit_log"
        )
        columns = ["id", "mandi_rate_id", "action", "crop", "market", "district", "details", "changed_by_name", "changed_at"]
        if not is_wildcard:
            ph = ",".join("?" for _ in norm_districts)
            where_clauses.append(f"LOWER(district) IN ({ph})")
            params.extend(norm_districts)
        if d_filt:
            where_clauses.append("LOWER(district) = ?")
            params.append(d_filt)
        if q:
            where_clauses.append("(LOWER(action) LIKE ? OR LOWER(crop) LIKE ? OR LOWER(market) LIKE ? OR LOWER(COALESCE(details, '')) LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%", f"%{q}%"])
        order_by = "ORDER BY id DESC"

    where_sql = (" WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    from_part = base_select[base_select.index(" FROM "):]

    conn = get_db()
    total = int(conn.execute(f"SELECT COUNT(*){from_part}{where_sql}", tuple(params)).fetchone()[0])
    rows = conn.execute(f"{base_select}{where_sql} {order_by} LIMIT ? OFFSET ?", tuple(params + [limit, offset])).fetchall()
    conn.close()

    total_pages = max(1, (total + limit - 1) // limit)
    return {
        "table": table,
        "columns": columns,
        "rows": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
    }
