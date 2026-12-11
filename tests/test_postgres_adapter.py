"""
AgriSense AI — PostgreSQL Adapter & SQLite Backup Tests
Validates SQL translation (? -> %s, RETURNING id), DualRow indexing,
URL normalization, and non-destructive SQLite backup creation.
"""

import unittest
import tempfile
import sqlite3
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import auth_service
import migrate_sqlite_to_postgres


class TestPostgresAdapterAndBackup(unittest.TestCase):
    def test_sql_translation_insert_and_select(self):
        pg_ins, ret = auth_service._translate_sql_to_pg(
            "INSERT INTO users (name, email) VALUES (?, ?)"
        )
        self.assertTrue(ret)
        self.assertEqual(pg_ins, "INSERT INTO users (name, email) VALUES (%s, %s) RETURNING id")

        pg_sel, ret2 = auth_service._translate_sql_to_pg(
            "SELECT * FROM users WHERE email = ? AND note != '?'"
        )
        self.assertFalse(ret2)
        self.assertEqual(pg_sel, "SELECT * FROM users WHERE email = %s AND note != '?'")

    def test_dual_row_supports_dict_and_index(self):
        row = auth_service._DualRow({"id": 42, "name": "Pune"})
        self.assertEqual(row["id"], 42)
        self.assertEqual(row[0], 42)
        self.assertEqual(row["name"], "Pune")
        self.assertEqual(row[1], "Pune")

    def test_database_url_normalization(self):
        orig = os.environ.get("DATABASE_URL")
        try:
            os.environ["DATABASE_URL"] = "postgres://user:pass@db.example.supabase.co:5432/postgres"
            norm = auth_service._get_database_url()
            self.assertTrue(norm.startswith("postgresql://"))
            self.assertIn("sslmode=require", norm)
            self.assertTrue(auth_service.is_postgres())
        finally:
            if orig is None:
                os.environ.pop("DATABASE_URL", None)
            else:
                os.environ["DATABASE_URL"] = orig

    def test_backup_sqlite_preserves_original(self):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        try:
            conn = sqlite3.connect(tmp.name)
            conn.execute("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)")
            conn.execute("INSERT INTO users (id, name) VALUES (1, 'Test')")
            conn.commit()
            conn.close()

            backup_path = migrate_sqlite_to_postgres.backup_sqlite(Path(tmp.name))
            self.assertTrue(backup_path.is_file())
            self.assertTrue(Path(tmp.name).is_file())
        finally:
            try:
                os.unlink(tmp.name)
            except OSError:
                pass


if __name__ == "__main__":
    unittest.main()
