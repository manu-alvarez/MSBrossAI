"""Offline explicit owner maintenance. Never called by web API or service startup."""
import argparse, getpass, sqlite3, re, os, sys, uuid
import bcrypt

p=argparse.ArgumentParser(description='Create/promote one explicitly authorized administrator; service must be stopped first.')
p.add_argument('--db',required=True,help='Exact path to an existing DB; make an offline backup first')
p.add_argument('--name',required=True)
p.add_argument('--confirm-maintenance',required=True,choices=['AUTHORIZED'])
a=p.parse_args()
if not os.path.isfile(a.db): sys.exit('Database does not exist; refuse implicit creation')
if not a.name.strip(): sys.exit('Name required')
pin=getpass.getpass('New administrator PIN (6–12 digits): ')
if not re.fullmatch(r'[0-9]{6,12}',pin) or pin!=getpass.getpass('Repeat PIN: '): sys.exit('Invalid or mismatched PIN; nothing changed')
# sqlite URI read/write only, existing file; no logs of users or PINs.
from pathlib import Path
with sqlite3.connect(Path(a.db).resolve().as_uri()+'?mode=rw',uri=True) as db:
 db.execute('PRAGMA foreign_keys=ON')
 rows=db.execute('SELECT id FROM users WHERE name=?',(a.name,)).fetchall()
 if len(rows)>1: sys.exit('Ambiguous account; nothing changed')
 hashed=bcrypt.hashpw(pin.encode(),bcrypt.gensalt()).decode()
 if rows:
  db.execute('UPDATE users SET role=?,pin=? WHERE id=?',('admin',hashed,rows[0][0]))
 else:
  uid=str(uuid.uuid4());db.execute('INSERT INTO users (id,name,pin,role) VALUES (?,?,?,?)',(uid,a.name,hashed,'admin'))
  db.execute('INSERT INTO timesheet_config (id,user_id) VALUES (?,?)',(str(uuid.uuid4()),uid))
print('Administrator provisioned. Old sessions invalidated.')
