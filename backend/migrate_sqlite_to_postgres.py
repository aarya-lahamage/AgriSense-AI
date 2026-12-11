r"""
AgriSense AI — Safe SQLite-to-Supabase PostgreSQL Migration Script
1. Backs up backend/agrisense.db (binary copy + JSON snapshot) into backend/backups/.
2. Initializes all 6 tables in Supabase PostgreSQL via auth_service.init_db().
3. Migrates users, admin_permissions, predictions (including soil_ocr), expenses,
   mandi_rates, and mandi_audit_log with ID preservation and sequence reset.
4. Verifies row counts in PostgreSQL vs. SQLite without deleting the original SQLite file.

Usage:
    set DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
    .\.venv\Scripts\python.exe backend/migrate_sqlite_to_postgres.py
"""

import json
import os
import shutil
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / ".env")

import auth_service  # noqa: E402

TABLES_IN_ORDER = [
    ("users", ["id", "name", "email", "password_hash", "salt", "region", "role", "created_at"]),
    ("admin_permissions", ["id", "user_id", "district", "created_at"]),
    ("predictions", ["id", "user_id", "module", "summary", "created_at"]),
    ("expenses", ["id", "user_id", "category", "amount", "note", "date", "created_at"]),
    (
        "mandi_rates",
        [
            "id", "crop", "crop_name", "variety", "state", "district", "market",
            "min_price", "max_price", "modal_price", "unit", "market_date",
            "source", "verified", "updated_by", "updated_by_name", "updated_at",
        ],
    ),
    (
        "mandi_audit_log",
        [
            "id", "mandi_rate_id", "action", "crop", "market", "district",
            "details", "changed_by", "changed_by_name", "changed_at",
        ],
    ),
]


def backup_sqlite(sqlite_path: Path) -> Path:
    backup_dir = BACKEND_DIR / "backups"
    backup_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    db_backup = backup_dir / f"agrisense_backup_{ts}.db"
    shutil.copy2(sqlite_path, db_backup)

    # Also write JSON snapshot
    sconn = sqlite3.connect(str(sqlite_path))
    sconn.row_factory = sqlite3.Row
    snapshot = {}
    for table, _ in TABLES_IN_ORDER:
        try:
            rows = sconn.execute(f"SELECT * FROM {table}").fetchall()
            snapshot[table] = [dict(r) for r in rows]
        except sqlite3.OperationalError:
            snapshot[table] = []
    sconn.close()

    json_backup = backup_dir / f"agrisense_backup_{ts}.json"
    json_backup.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[+] Backup saved: {db_backup}")
    print(f"[+] JSON snapshot saved: {json_backup}")
    return db_backup


def migrate():
    if not auth_service.is_postgres():
        print("[-] DATABASE_URL is not set to a PostgreSQL URI. Set DATABASE_URL in backend/.env or environment and re-run.")
        sys.exit(1)

    sqlite_path = Path(auth_service.DB_PATH)
    if not sqlite_path.is_file():
        print(f"[-] SQLite file not found at {sqlite_path}. Nothing to migrate; initializing empty PostgreSQL schema...")
        auth_service.init_db()
        print("[+] PostgreSQL schema initialized.")
        return

    backup_sqlite(sqlite_path)
    auth_service.init_db()

    sconn = sqlite3.connect(str(sqlite_path))
    sconn.row_factory = sqlite3.Row

    import psycopg
    pconn = psycopg.connect(
        auth_service._get_database_url(),
        prepare_threshold=None,
        connect_timeout=10,
    )
    pcur = pconn.cursor()

    sqlite_counts = {}
    pg_counts = {}

    for table, cols in TABLES_IN_ORDER:
        try:
            rows = sconn.execute(f"SELECT {', '.join(cols)} FROM {table}").fetchall()
        except sqlite3.OperationalError:
            rows = []

        sqlite_counts[table] = len(rows)
        placeholders = ", ".join(["%s"] * len(cols))
        col_list = ", ".join(cols)
        sql = f"INSERT INTO {table} ({col_list}) VALUES ({placeholders}) ON CONFLICT DO NOTHING"

        for r in rows:
            pcur.execute(sql, tuple(r[c] for c in cols))

        # Reset SERIAL sequence to max(id)
        pcur.execute(
            f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), COALESCE((SELECT MAX(id) FROM {table}), 1), true)"
        )
        pcur.execute(f"SELECT COUNT(*) FROM {table}")
        pg_counts[table] = pcur.fetchone()[0]

    pconn.commit()
    pcur.close()
    pconn.close()
    sconn.close()

    print("\n=== Migration Verification ===")
    all_ok = True
    for table, _ in TABLES_IN_ORDER:
        sc = sqlite_counts[table]
        pc = pg_counts[table]
        status = "OK" if pc >= sc else "MISMATCH"
        if pc < sc:
            all_ok = False
        print(f"  {table:20s} | SQLite: {sc:4d} -> PostgreSQL: {pc:4d} [{status}]")

    if all_ok:
        print("\n[+] Migration verified! Original SQLite file preserved at:", sqlite_path)
    else:
        print("\n[!] Warning: some counts did not match. Original SQLite file preserved.")


if __name__ == "__main__":
    migrate()
