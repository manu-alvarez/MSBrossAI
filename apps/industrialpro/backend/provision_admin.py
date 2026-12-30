"""Owner-operated offline first-admin provisioning; never run on startup."""
import argparse
import getpass
import sqlite3
from pathlib import Path
from auth_passwords import hash_password

def provision_first_admin(database: Path, name: str, password: str) -> None:
    if not name.strip() or len(name)>100 or not 12<=len(password)<=1024:
        raise ValueError("Invalid account details")
    if database.is_symlink() or not database.is_file():
        raise ValueError("Select an existing database file explicitly")
    # Open an existing database only. Never create or migrate a database.
    conn=sqlite3.connect(database.resolve().as_uri()+"?mode=rw",uri=True,timeout=10)
    try:
        conn.execute("BEGIN IMMEDIATE")
        if conn.execute("SELECT COUNT(*) FROM users WHERE role='admin'").fetchone()[0]:
            raise RuntimeError("An administrator already exists; no account changed")
        if conn.execute("SELECT 1 FROM users WHERE name=?",(name,)).fetchone():
            raise RuntimeError("Account exists; no role or password changed")
        conn.execute("INSERT INTO users (name,password_hash,role) VALUES (?,?,'admin')",(name,hash_password(password)))
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database",required=True,type=Path)
    parser.add_argument("--name",required=True)
    args=parser.parse_args()
    password=getpass.getpass("New administrator password: ")
    repeat=getpass.getpass("Repeat password: ")
    if password!=repeat:
        raise SystemExit("Passwords do not match")
    provision_first_admin(args.database,args.name,password)
    print("Administrator created. No other accounts changed.")
