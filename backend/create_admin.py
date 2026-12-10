"""
CLI helper to securely create or promote an AgriSense Admin account with district permissions.
Usage:
    .\.venv\Scripts\python.exe backend/create_admin.py --email admin@example.com --name "Latur Admin" --districts "Latur,Nanded"
"""

import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import auth_service


def main():
    parser = argparse.ArgumentParser(description="Create or promote an AgriSense AI Admin user.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", default="AgriSense Admin", help="Admin display name")
    parser.add_argument("--districts", default="*", help="Comma-separated permitted districts (e.g. 'Latur,Nanded' or '*')")
    parser.add_argument("--password", default=None, help="Admin password (if omitted, prompts securely)")
    args = parser.parse_args()

    password = args.password or getpass.getpass("Enter admin password (min 8 chars): ")
    districts = [d.strip() for d in args.districts.split(",") if d.strip()]
    auth_service.init_db()
    user = auth_service.ensure_admin_user(args.email, password, args.name, districts=districts)
    print(f"Admin account ready: id={user['id']} email={user['email']} role={user['role']} districts={user['assigned_districts']}")


if __name__ == "__main__":
    main()
