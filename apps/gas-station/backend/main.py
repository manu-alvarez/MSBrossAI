import os
import uuid
import json
import logging
import hmac
import hashlib
import re
import threading
import asyncio
import time
import sqlite3
from datetime import timedelta, timezone
from typing import Literal
from datetime import datetime, date
from typing import Optional
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import bcrypt
import jwt

logger = logging.getLogger("gas-station")
logging.basicConfig(level=logging.INFO)

DB = {}
JWT_SECRET = os.getenv("NEWTON_JWT_SECRET", "")
ROLES = {"admin", "supervisor", "expendedor"}
LOGIN_ATTEMPTS = {}
LOGIN_LOCK = threading.Lock()
LOGIN_WINDOW = 600
LOGIN_MAX = 5

def require_secret():
    if len(JWT_SECRET.encode()) < 32:
        raise RuntimeError("NEWTON_JWT_SECRET must be configured with at least 32 bytes")

PORT = int(os.getenv("PORT", "3005"))

def init_db():
    import sqlite3
    conn = sqlite3.connect(os.getenv("NEWTON_DB_PATH", os.path.join(os.path.dirname(__file__), "newton.db")), check_same_thread=False, timeout=20.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, pin TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'expendedor', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS checklist_templates (
            id TEXT PRIMARY KEY, phase TEXT NOT NULL CHECK(phase IN ('apertura','cambio_turno','cierre')),
            task_name TEXT NOT NULL, order_index INTEGER NOT NULL DEFAULT 0,
            is_critical INTEGER NOT NULL DEFAULT 0, is_active INTEGER NOT NULL DEFAULT 1,
            user_id TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS checklist_entries (
            id TEXT PRIMARY KEY, template_id TEXT NOT NULL, user_id TEXT NOT NULL,
            date TEXT NOT NULL, phase TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0,
            completed_at DATETIME, observations TEXT DEFAULT '',
            FOREIGN KEY (template_id) REFERENCES checklist_templates(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY, ean TEXT DEFAULT '', name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'otros', warning_days INTEGER NOT NULL DEFAULT 3,
            withdraw_days INTEGER NOT NULL DEFAULT 0, is_active INTEGER NOT NULL DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS product_batches (
            id TEXT PRIMARY KEY, product_id TEXT NOT NULL, expiry_date TEXT NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'ok',
            withdrawn_at DATETIME, withdrawn_by TEXT, notes TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS timesheet (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date TEXT NOT NULL,
            start_time TEXT NOT NULL, end_time TEXT NOT NULL,
            break_minutes INTEGER NOT NULL DEFAULT 0, total_hours REAL NOT NULL DEFAULT 0,
            shift_type TEXT DEFAULT 'manana', notes TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS timesheet_config (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE,
            contract_hours_week REAL NOT NULL DEFAULT 40,
            contract_hours_month REAL NOT NULL DEFAULT 160,
            gross_annual_salary REAL NOT NULL DEFAULT 17878.95,
            morning_days_on INTEGER NOT NULL DEFAULT 7, morning_days_off INTEGER NOT NULL DEFAULT 3,
            afternoon_days_on INTEGER NOT NULL DEFAULT 7, afternoon_days_off INTEGER NOT NULL DEFAULT 4,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS incidents (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'otros', description TEXT NOT NULL,
            urgency TEXT NOT NULL DEFAULT 'media', status TEXT NOT NULL DEFAULT 'abierta',
            photo TEXT DEFAULT '', resolution TEXT DEFAULT '', resolved_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inventory_history (
            id TEXT PRIMARY KEY, product_id TEXT NOT NULL, batch_id TEXT,
            change_type TEXT NOT NULL, quantity INTEGER NOT NULL, notes TEXT DEFAULT '',
            user_id TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """)
    conn.commit()
    return conn

def seed_db(conn):
    # Never create accounts from hard-coded/default credentials.
    for key, value in (("notification_hour", "09:00"), ("theme", "dark")):
        conn.execute("INSERT OR IGNORE INTO app_settings(key,value) VALUES (?,?)", (key, value))
    conn.commit()

@asynccontextmanager
async def lifespan(app: FastAPI):
    require_secret()
    DB["request_lock"] = asyncio.Lock()
    DB["conn"] = init_db()
    seed_db(DB["conn"])
    yield
    DB["conn"].close()

app = FastAPI(title="Gas Station API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["https://msbross.me", "https://www.msbross.me", "http://localhost:8080", "http://localhost:3005", "http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])

# The original uses a shared SQLite connection. Serialize API operations inside
# this single-worker process so a backup transaction cannot interleave with CRUD.
@app.middleware("http")
async def serialize_database_requests(request: Request, call_next):
    async with DB["request_lock"]:
        return await call_next(request)

# --- Helpers ---
def get_db():
    return DB["conn"]

def hash_pin(pin: str) -> str:
    return bcrypt.hashpw(pin.encode(), bcrypt.gensalt()).decode()

def verify_pin(pin: str, hashed: str) -> bool:
    return bcrypt.checkpw(pin.encode(), hashed.encode())

def session_version(pin_hash: str) -> str:
    return hmac.new(JWT_SECRET.encode(), pin_hash.encode(), hashlib.sha256).hexdigest()

def make_token(user: dict) -> str:
    require_secret()
    now = datetime.now(timezone.utc)
    return jwt.encode({"id": user["id"], "iat": now, "exp": now + timedelta(hours=8),
                       "sv": session_version(user["pin"])}, JWT_SECRET, algorithm="HS256")

async def get_token_user(req: Request):
    auth = req.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token requerido")
    try:
        claims = jwt.decode(auth[7:], JWT_SECRET, algorithms=["HS256"], options={"require": ["id", "iat", "exp", "sv"]})
        user = get_db().execute("SELECT id,name,role,pin FROM users WHERE id=?", (claims["id"],)).fetchone()
        if not user or user["role"] not in ROLES or not hmac.compare_digest(claims["sv"], session_version(user["pin"])):
            raise ValueError("Invalid session")
        return {key: user[key] for key in ("id", "name", "role")}
    except (jwt.PyJWTError, ValueError, TypeError, KeyError):
        raise HTTPException(status_code=401, detail="Token invalido")

def require_admin(user: dict = Depends(get_token_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Solo administrador")
    return user

def require_supervisor(user: dict = Depends(get_token_user)):
    if user["role"] not in {"admin", "supervisor"}:
        raise HTTPException(status_code=403, detail="Solo supervisor o administrador")
    return user

def valid_new_pin(pin: str):
    if not re.fullmatch(r"[0-9]{6,12}", pin):
        raise HTTPException(status_code=422, detail="El PIN debe tener entre 6 y 12 digitos")

def owned(conn, table, rowid, user):
    assert table in {"checklist_templates", "checklist_entries", "incidents", "timesheet"}
    row = conn.execute(f"SELECT * FROM {table} WHERE id=? AND user_id=?", (rowid,user["id"])).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Registro no encontrado")
    return row

# --- Health Check ---
@app.get("/health")
def health_check():
    """Uniform health check endpoint for ecosystem monitoring."""
    try:
        conn = get_db()
        conn.execute("SELECT 1")
        return {"status": "ok", "service": "gas-station-backend", "db": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Health check failed: {e}")

# --- Auth ---
class LoginBody(BaseModel):
    name: str
    pin: str

class RegisterBody(BaseModel):
    name: str
    pin: str
    role: Literal["expendedor", "supervisor", "admin"] = "expendedor"

class ChangePinBody(BaseModel):
    pin: str
    newPin: str

@app.post("/api/auth/login")
def login(body: LoginBody, request: Request):
    # Per-process account and client limits; keep service in one worker behind a trusted ingress.
    name = body.name.strip()
    if not name or len(name)>100 or not re.fullmatch(r"[0-9]{4,12}", body.pin):
        raise HTTPException(status_code=401, detail="Usuario o PIN incorrecto")
    now = time.monotonic()
    ip = request.client.host if request.client else "unknown"
    keys = [("user", name.casefold()), ("ip", ip)]
    with LOGIN_LOCK:
        for k in list(LOGIN_ATTEMPTS):
            if now - LOGIN_ATTEMPTS[k][0] >= LOGIN_WINDOW:
                del LOGIN_ATTEMPTS[k]
        if any(LOGIN_ATTEMPTS.get(k,(now,0))[1] >= LOGIN_MAX for k in keys):
            raise HTTPException(status_code=429, detail="Demasiados intentos; vuelve a intentarlo en 10 minutos")
        for k in keys:
            start, count = LOGIN_ATTEMPTS.get(k, (now, 0)); LOGIN_ATTEMPTS[k] = (start,count+1)
    user = get_db().execute("SELECT * FROM users WHERE name=?", (name,)).fetchone()
    if not user or user["role"] not in ROLES or not verify_pin(body.pin,user["pin"]):
        raise HTTPException(status_code=401, detail="Usuario o PIN incorrecto")
    with LOGIN_LOCK:
        LOGIN_ATTEMPTS.pop(keys[0],None)
        # Successful authentication must not consume the failed-IP budget.
        start,count = LOGIN_ATTEMPTS.get(keys[1],(now,0))
        if count<=1: LOGIN_ATTEMPTS.pop(keys[1],None)
        else: LOGIN_ATTEMPTS[keys[1]]=(start,count-1)
    return {"token": make_token(dict(user)), "user": {key:user[key] for key in ("id","name","role")}}

@app.post("/api/auth/register")
def register(body: RegisterBody, user: dict = Depends(require_supervisor)):
    if user["role"] != "admin" and body.role != "expendedor":
        raise HTTPException(status_code=403, detail="El supervisor solo puede crear expendedores")
    valid_new_pin(body.pin)
    if not body.name.strip() or len(body.name)>100: raise HTTPException(status_code=422, detail="Nombre invalido")
    body.name = body.name.strip()
    conn = get_db()
    if conn.execute("SELECT 1 FROM users WHERE name = ?", (body.name,)).fetchone():
        raise HTTPException(status_code=400, detail="El usuario ya existe")
    uid = str(uuid.uuid4())
    conn.execute("INSERT INTO users (id,name,pin,role) VALUES (?,?,?,?)",
                 (uid, body.name, hash_pin(body.pin), body.role))
    conn.execute("INSERT INTO timesheet_config (id,user_id) VALUES (?,?)", (str(uuid.uuid4()), uid))
    conn.commit()
    return {"id": uid, "name": body.name, "role": body.role}

@app.get("/api/auth/me")
def auth_me(user: dict = Depends(get_token_user)):
    conn = get_db()
    u = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {"id": u["id"], "name": u["name"], "role": u["role"]}

@app.put("/api/auth/pin")
def change_pin(body: ChangePinBody, user: dict = Depends(get_token_user)):
    valid_new_pin(body.newPin)
    conn = get_db()
    u = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    if not verify_pin(body.pin, u["pin"]):
        raise HTTPException(status_code=401, detail="PIN actual incorrecto")
    conn.execute("UPDATE users SET pin = ? WHERE id = ?", (hash_pin(body.newPin), user["id"]))
    conn.commit()
    return {"ok": True, "token": make_token(dict(conn.execute("SELECT * FROM users WHERE id=?", (user["id"],)).fetchone()))}

@app.get("/api/auth/users")
def list_users(user: dict = Depends(require_supervisor)):
    conn = get_db()
    users = conn.execute("SELECT id, name, role FROM users ORDER BY name").fetchall()
    return [dict(u) for u in users]

# --- Products ---
class ProductBody(BaseModel):
    ean: str = ""
    name: str
    category: str = "otros"
    warning_days: int = 3
    withdraw_days: int = 0

class BatchBody(BaseModel):
    product_id: str
    expiry_date: str
    quantity: int = 1
    notes: str = ""

@app.get("/api/products")
def list_products(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM products WHERE is_active = 1 ORDER BY name").fetchall()
    return [dict(r) for r in rows]

@app.post("/api/products")
def create_product(body: ProductBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    pid = str(uuid.uuid4())
    conn.execute("INSERT INTO products (id,ean,name,category,warning_days,withdraw_days) VALUES (?,?,?,?,?,?)",
                 (pid, body.ean, body.name, body.category, body.warning_days, body.withdraw_days))
    conn.commit()
    return dict(conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone())

@app.put("/api/products/{pid}")
def update_product(pid: str, body: ProductBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    conn.execute("UPDATE products SET ean=?,name=?,category=?,warning_days=?,withdraw_days=? WHERE id=?",
                 (body.ean, body.name, body.category, body.warning_days, body.withdraw_days, pid))
    conn.commit()
    return dict(conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone())

@app.delete("/api/products/{pid}")
def delete_product(pid: str, user: dict = Depends(require_supervisor)):
    conn = get_db()
    conn.execute("UPDATE products SET is_active = 0 WHERE id = ?", (pid,))
    conn.commit()
    return {"ok": True}

@app.get("/api/products/batches")
def list_batches(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("""
        SELECT b.*, p.name as product_name, p.category
        FROM product_batches b JOIN products p ON b.product_id = p.id
        ORDER BY b.expiry_date
    """).fetchall()
    return [dict(r) for r in rows]

@app.post("/api/products/batches")
def create_batch(body: BatchBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    bid = str(uuid.uuid4())
    conn.execute("INSERT INTO product_batches (id,product_id,expiry_date,quantity,notes) VALUES (?,?,?,?,?)",
                 (bid, body.product_id, body.expiry_date, body.quantity, body.notes))
    conn.commit()
    return dict(conn.execute("SELECT * FROM product_batches WHERE id = ?", (bid,)).fetchone())

@app.put("/api/products/batches/{bid}")
def update_batch(bid: str, body: BatchBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    conn.execute("UPDATE product_batches SET product_id=?,expiry_date=?,quantity=?,notes=? WHERE id=?",
                 (body.product_id, body.expiry_date, body.quantity, body.notes, bid))
    conn.commit()
    return dict(conn.execute("SELECT * FROM product_batches WHERE id = ?", (bid,)).fetchone())

@app.delete("/api/products/batches/{bid}")
def delete_batch(bid: str, user: dict = Depends(require_supervisor)):
    conn = get_db()
    conn.execute("DELETE FROM product_batches WHERE id = ?", (bid,))
    conn.commit()
    return {"ok": True}

@app.get("/api/products/alerts")
def product_alerts(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("""
        SELECT b.*, p.name as product_name, p.warning_days
        FROM product_batches b JOIN products p ON b.product_id = p.id
        WHERE b.status = 'ok' AND date(b.expiry_date) <= date('now', '+' || p.warning_days || ' days')
        ORDER BY b.expiry_date
    """).fetchall()
    return [dict(r) for r in rows]

@app.get("/api/products/history")
def product_history(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM inventory_history ORDER BY created_at DESC LIMIT 100").fetchall()
    return [dict(r) for r in rows]

# --- Checklists ---
@app.get("/api/checklists/templates")
def list_templates(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM checklist_templates WHERE user_id = ? AND is_active = 1 ORDER BY phase, order_index",
                        (user["id"],)).fetchall()
    return [dict(r) for r in rows]

@app.post("/api/checklists/templates")
def create_template(body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    tid = str(uuid.uuid4())
    conn.execute("INSERT INTO checklist_templates (id,phase,task_name,order_index,is_critical,user_id) VALUES (?,?,?,?,?,?)",
                 (tid, body["phase"], body["task_name"], body.get("order_index", 0), body.get("is_critical", 0), user["id"]))
    conn.commit()
    return dict(conn.execute("SELECT * FROM checklist_templates WHERE id = ?", (tid,)).fetchone())

@app.put("/api/checklists/templates/{tid}")
def update_template(tid: str, body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "checklist_templates", tid, user)
    conn.execute("UPDATE checklist_templates SET phase=?,task_name=?,order_index=?,is_critical=? WHERE id=?",
                 (body["phase"], body["task_name"], body.get("order_index", 0), body.get("is_critical", 0), tid))
    conn.commit()
    return dict(conn.execute("SELECT * FROM checklist_templates WHERE id = ?", (tid,)).fetchone())

@app.delete("/api/checklists/templates/{tid}")
def delete_template(tid: str, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "checklist_templates", tid, user)
    conn.execute("UPDATE checklist_templates SET is_active = 0 WHERE id = ?", (tid,))
    conn.commit()
    return {"ok": True}

@app.put("/api/checklists/templates-reorder")
def reorder_templates(body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    for tid in body["ids"]: owned(conn, "checklist_templates", tid, user)
    for i, tid in enumerate(body["ids"]):
        conn.execute("UPDATE checklist_templates SET order_index = ? WHERE id = ?", (i, tid))
    conn.commit()
    return {"ok": True}

@app.put("/api/checklists/templates/{tid}/move")
def move_template(tid: str, body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "checklist_templates", tid, user)
    t = conn.execute("SELECT * FROM checklist_templates WHERE id = ?", (tid,)).fetchone()
    if not t:
        raise HTTPException(status_code=404)
    delta = -1 if body["direction"] == "up" else 1
    new_idx = t["order_index"] + delta
    neighbor = conn.execute("SELECT id FROM checklist_templates WHERE user_id=? AND phase=? AND order_index=? AND is_active=1",
                            (t["user_id"], t["phase"], new_idx)).fetchone()
    if neighbor:
        conn.execute("UPDATE checklist_templates SET order_index=? WHERE id=?", (new_idx, tid))
        conn.execute("UPDATE checklist_templates SET order_index=? WHERE id=?", (t["order_index"], neighbor["id"]))
        conn.commit()
    return {"ok": True}

@app.get("/api/checklists/entries")
def get_entries(date: str, phase: str, user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("""
        SELECT e.*, t.task_name, t.order_index, t.is_critical
        FROM checklist_entries e JOIN checklist_templates t ON e.template_id = t.id
        WHERE e.user_id=? AND e.date=? AND e.phase=?
        ORDER BY t.order_index
    """, (user["id"], date, phase)).fetchall()
    return [dict(r) for r in rows]

@app.put("/api/checklists/entries/{eid}")
def update_entry(eid: str, body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    if eid == "0":
        template = owned(conn,"checklist_templates",body.get("template_id"),user)
        if body.get("phase") != template["phase"] or not template["is_active"]:
            raise HTTPException(status_code=422, detail="Plantilla invalida")
        try: date.fromisoformat(body.get("date", ""))
        except (ValueError,TypeError): raise HTTPException(status_code=422,detail="Fecha invalida")
        existing=conn.execute("SELECT id FROM checklist_entries WHERE template_id=? AND user_id=? AND date=? AND phase=?",(template["id"],user["id"],body["date"],template["phase"])).fetchone()
        if existing: return {"ok":True,"id":existing["id"]}
        eid=str(uuid.uuid4())
        conn.execute("INSERT INTO checklist_entries(id,template_id,user_id,date,phase) VALUES (?,?,?,?,?)",(eid,template["id"],user["id"],body["date"],template["phase"]))
    else: owned(conn,"checklist_entries",eid,user)
    now = datetime.utcnow().isoformat() if body.get("completed") else None
    conn.execute("UPDATE checklist_entries SET completed=?,completed_at=?,observations=? WHERE id=?",
                 (body.get("completed", 0), now, body.get("observations", ""), eid))
    conn.commit()
    return {"ok": True, "id": eid}

@app.get("/api/checklists/summary")
def checklist_summary(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("""
        SELECT phase, date, COUNT(*) as total, SUM(completed) as done
        FROM checklist_entries WHERE user_id=?
        GROUP BY phase, date ORDER BY date DESC
    """, (user["id"],)).fetchall()
    return [dict(r) for r in rows]

# --- Incidents ---
class IncidentBody(BaseModel):
    category: str = "otros"
    description: str
    urgency: str = "media"
    photo: str = ""

@app.get("/api/incidents")
def list_incidents(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM incidents WHERE user_id = ? ORDER BY created_at DESC", (user["id"],)).fetchall()
    return [dict(r) for r in rows]

@app.get("/api/incidents/stats/summary")
def incident_stats(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT status, COUNT(*) as count FROM incidents WHERE user_id=? GROUP BY status",
                        (user["id"],)).fetchall()
    return {r["status"]: r["count"] for r in rows}

@app.get("/api/incidents/{iid}")
def get_incident(iid: str, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "incidents", iid, user)
    row = conn.execute("SELECT * FROM incidents WHERE id = ?", (iid,)).fetchone()
    if not row:
        raise HTTPException(status_code=404)
    return dict(row)

@app.post("/api/incidents")
def create_incident(body: IncidentBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    iid = str(uuid.uuid4())
    conn.execute("INSERT INTO incidents (id,user_id,category,description,urgency,photo) VALUES (?,?,?,?,?,?)",
                 (iid, user["id"], body.category, body.description, body.urgency, body.photo))
    conn.commit()
    return dict(conn.execute("SELECT * FROM incidents WHERE id = ?", (iid,)).fetchone())

@app.put("/api/incidents/{iid}")
def update_incident(iid: str, body: dict, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "incidents", iid, user)
    now = datetime.utcnow().isoformat() if body.get("status") == "resuelta" else None
    conn.execute("UPDATE incidents SET category=?,description=?,urgency=?,status=?,resolution=?,resolved_at=? WHERE id=?",
                 (body.get("category", "otros"), body.get("description", ""), body.get("urgency", "media"),
                  body.get("status", "abierta"), body.get("resolution", ""), now, iid))
    conn.commit()
    return dict(conn.execute("SELECT * FROM incidents WHERE id = ?", (iid,)).fetchone())

@app.delete("/api/incidents/{iid}")
def delete_incident(iid: str, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "incidents", iid, user)
    conn.execute("DELETE FROM incidents WHERE id = ?", (iid,))
    conn.commit()
    return {"ok": True}

# --- Timesheet ---
class TimesheetBody(BaseModel):
    date: str
    start_time: str
    end_time: str
    break_minutes: int = 0
    shift_type: str = "manana"
    notes: str = ""

class TimesheetConfigBody(BaseModel):
    contract_hours_week: float = 40
    contract_hours_month: float = 160
    gross_annual_salary: float = 17878.95
    morning_days_on: int = 7
    morning_days_off: int = 3
    afternoon_days_on: int = 7
    afternoon_days_off: int = 4

@app.get("/api/timesheet")
def get_timesheet(month: int, year: int, user: dict = Depends(get_token_user)):
    conn = get_db()
    prefix = f"{year:04d}-{month:02d}"
    rows = conn.execute("SELECT * FROM timesheet WHERE user_id=? AND date LIKE ? ORDER BY date",
                        (user["id"], f"{prefix}%")).fetchall()
    return [dict(r) for r in rows]

@app.post("/api/timesheet")
def create_timesheet(body: TimesheetBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    tid = str(uuid.uuid4())
    total = calc_hours(body.start_time, body.end_time, body.break_minutes)
    conn.execute("INSERT INTO timesheet (id,user_id,date,start_time,end_time,break_minutes,total_hours,shift_type,notes) VALUES (?,?,?,?,?,?,?,?,?)",
                 (tid, user["id"], body.date, body.start_time, body.end_time, body.break_minutes, total, body.shift_type, body.notes))
    conn.commit()
    return dict(conn.execute("SELECT * FROM timesheet WHERE id = ?", (tid,)).fetchone())

@app.put("/api/timesheet/{tid}")
def update_timesheet(tid: str, body: TimesheetBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "timesheet", tid, user)
    total = calc_hours(body.start_time, body.end_time, body.break_minutes)
    conn.execute("UPDATE timesheet SET date=?,start_time=?,end_time=?,break_minutes=?,total_hours=?,shift_type=?,notes=? WHERE id=?",
                 (body.date, body.start_time, body.end_time, body.break_minutes, total, body.shift_type, body.notes, tid))
    conn.commit()
    return dict(conn.execute("SELECT * FROM timesheet WHERE id = ?", (tid,)).fetchone())

@app.delete("/api/timesheet/{tid}")
def delete_timesheet(tid: str, user: dict = Depends(get_token_user)):
    conn = get_db()
    owned(conn, "timesheet", tid, user)
    conn.execute("DELETE FROM timesheet WHERE id = ?", (tid,))
    conn.commit()
    return {"ok": True}

import calendar
from datetime import date

def get_expected_work_days(year: int, month: int):
    cycle_pattern = [True]*7 + [False]*3 + [True]*7 + [False]*4
    cycle_start = date(2026, 1, 5) # Monday, Jan 5 2026
    days_in_month = calendar.monthrange(year, month)[1]
    work_days = []
    for day in range(1, days_in_month + 1):
        current = date(year, month, day)
        diff_days = (current - cycle_start).days
        cycle_day = diff_days % 21
        if cycle_pattern[cycle_day]:
            work_days.append(current.strftime("%Y-%m-%d"))
    return work_days

@app.get("/api/timesheet/summary")
def timesheet_summary(month: int, year: int, user: dict = Depends(get_token_user)):
    conn = get_db()
    prefix = f"{year:04d}-{month:02d}"
    rows = conn.execute("SELECT * FROM timesheet WHERE user_id=? AND date LIKE ?", (user["id"], f"{prefix}%")).fetchall()
    
    total_hours = sum(r["total_hours"] for r in rows)
    total_worked = round(total_hours, 2)
    days_worked = len(rows)
    days_in_month = calendar.monthrange(year, month)[1]
    
    cfg = conn.execute("SELECT * FROM timesheet_config WHERE user_id=?", (user["id"],)).fetchone()
    contract_hours_month = cfg["contract_hours_month"] if cfg else 160
    gross_annual = cfg["gross_annual_salary"] if cfg else 17878.95
    
    monthly_gross = round(gross_annual / 12, 2)
    hourly_rate = round(monthly_gross / contract_hours_month, 2) if contract_hours_month else 0
    estimated_salary = round(total_worked * hourly_rate, 2)
    difference = round(total_worked - contract_hours_month, 2)
    
    expected_work_days = get_expected_work_days(year, month)
    expected_hours = round(len(expected_work_days) * 7, 2)
    
    morning_entries = [r for r in rows if r["shift_type"] == "mañana"]
    afternoon_entries = [r for r in rows if r["shift_type"] == "tarde"]
    special_entries = [r for r in rows if r["shift_type"] == "especial"]
    descanso_entries = [r for r in rows if r["shift_type"] == "descanso"]
    
    return {
        "month": month,
        "year": year,
        "daysInMonth": days_in_month,
        "daysWorked": days_worked,
        "totalWorked": total_worked,
        "contractHoursMonth": contract_hours_month,
        "difference": difference,
        "expectedWorkDays": len(expected_work_days),
        "expectedHours": expected_hours,
        "salary": {
            "grossAnnual": gross_annual,
            "monthlyGross": monthly_gross,
            "hourlyRate": hourly_rate,
            "estimated": estimated_salary,
            "full": monthly_gross
        },
        "shifts": {
            "morning": {"count": len(morning_entries), "hours": round(sum(r["total_hours"] for r in morning_entries), 2)},
            "afternoon": {"count": len(afternoon_entries), "hours": round(sum(r["total_hours"] for r in afternoon_entries), 2)},
            "special": {"count": len(special_entries), "hours": round(sum(r["total_hours"] for r in special_entries), 2)},
            "descanso": {"count": len(descanso_entries)}
        },
        "rotation": expected_work_days,
        "config": dict(cfg) if cfg else None,
        # Legacy compat
        "total_hours": total_worked,
        "total_entries": days_worked,
        "missing_hours": round(max(0, -difference), 2)
    }

@app.get("/api/timesheet/config")
def get_timesheet_config(user: dict = Depends(get_token_user)):
    conn = get_db()
    cfg = conn.execute("SELECT * FROM timesheet_config WHERE user_id=?", (user["id"],)).fetchone()
    if not cfg:
        return {"contract_hours_week": 40, "contract_hours_month": 160, "gross_annual_salary": 17878.95,
                "morning_days_on": 7, "morning_days_off": 3, "afternoon_days_on": 7, "afternoon_days_off": 4}
    return dict(cfg)

@app.put("/api/timesheet/config")
def update_timesheet_config(body: TimesheetConfigBody, user: dict = Depends(get_token_user)):
    conn = get_db()
    conn.execute("""
        UPDATE timesheet_config SET contract_hours_week=?,contract_hours_month=?,gross_annual_salary=?,
        morning_days_on=?,morning_days_off=?,afternoon_days_on=?,afternoon_days_off=? WHERE user_id=?
    """, (body.contract_hours_week, body.contract_hours_month, body.gross_annual_salary,
          body.morning_days_on, body.morning_days_off, body.afternoon_days_on, body.afternoon_days_off, user["id"]))
    conn.commit()
    return {"ok": True}

# --- Settings ---
@app.get("/api/settings")
def get_settings(user: dict = Depends(get_token_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM app_settings").fetchall()
    return {r["key"]: r["value"] for r in rows if r["key"] in {"station_name","notification_hour","theme"}}

@app.put("/api/settings")
def update_settings(body: dict, user: dict = Depends(require_supervisor)):
    if not set(body)<= {"station_name", "notification_hour", "theme"}:
        raise HTTPException(status_code=422, detail="Ajuste desconocido")
    conn = get_db()
    for k, v in body.items():
        conn.execute("INSERT OR REPLACE INTO app_settings (key,value) VALUES (?,?)", (k, str(v)))
    conn.commit()
    return {"ok": True}

BACKUP_TABLES = ("checklist_templates","checklist_entries","products","product_batches","timesheet","timesheet_config","incidents","app_settings","inventory_history")

@app.get("/api/settings/export")
def export_settings(user: dict = Depends(require_admin)):
    conn=get_db()
    # No account credentials, PIN hashes, access tokens, or roles in web backups.
    return {table:[dict(r) for r in conn.execute(f"SELECT * FROM {table}").fetchall()] for table in BACKUP_TABLES}

@app.post("/api/settings/import")
def import_settings(body: dict, user: dict = Depends(require_admin)):
    if not set(body)<=set(BACKUP_TABLES):
        raise HTTPException(status_code=422,detail="Tabla no admitida; cuentas se restauran fuera de la web")
    conn=get_db()
    try:
        with conn:
            for table in BACKUP_TABLES:
                rows=body.get(table,[])
                if not isinstance(rows,list) or len(rows)>10000: raise ValueError("Filas invalidas")
                schema=conn.execute(f"PRAGMA table_info({table})").fetchall()
                cols=[r["name"] for r in schema]; pk=next(r["name"] for r in schema if r["pk"])
                update=', '.join(f'{c}=excluded.{c}' for c in cols if c!=pk)
                placeholders=','.join('?' for _ in cols)
                for row in rows:
                    if not isinstance(row,dict) or set(row)!=set(cols) or not row[pk]: raise ValueError("Columnas invalidas")
                    if table=="app_settings" and row[pk] not in {"station_name","notification_hour","theme"}: raise ValueError("Ajuste no admitido")
                    conn.execute(f"INSERT INTO {table} ({','.join(cols)}) VALUES ({placeholders}) ON CONFLICT({pk}) DO UPDATE SET {update}",[row[c] for c in cols])
    except (ValueError,TypeError,sqlite3.Error):
        raise HTTPException(status_code=422,detail="Respaldo incompatible; no se aplicaron cambios")
    return {"ok": True}

# --- Helpers ---
def calc_hours(start: str, end: str, break_min: int) -> float:
    try:
        sh, sm = map(int, start.split(":"))
        eh, em = map(int, end.split(":"))
        total = (eh * 60 + em) - (sh * 60 + sm) - break_min
        return round(max(0, total) / 60, 2)
    except (ValueError, AttributeError):
        return 0

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=PORT)
