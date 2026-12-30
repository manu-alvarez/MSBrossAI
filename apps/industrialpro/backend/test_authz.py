"""ASGI-only authorization tests on a disposable synthetic SQLite database.

No network, no production database access, no real keys or records.
"""
import asyncio
import hashlib
import json
import os
import tempfile
import unittest
from pathlib import Path

os.environ["IndustrialPro_JWT_SECRET"] = "fixture-only-signing-key-not-production-123"
import database as db
from auth_passwords import hash_password, verify_password
from app import app, make_token, LOGIN_GUARD
from login_guard import LoginGuard

def request(method, path, body=None, token=None):
    raw = b"" if body is None else json.dumps(body).encode()
    headers = [(b"content-type", b"application/json")] if body is not None else []
    if token: headers.append((b"authorization", ("Bearer " + token).encode()))
    scope = {"type":"http","asgi":{"version":"3.0","spec_version":"2.3"},"http_version":"1.1","method":method,"scheme":"http","path":path,"raw_path":path.encode(),"query_string":b"","root_path":"","headers":headers,"client":("127.0.0.1",12345),"server":("fixture",80)}
    messages=[];sent=False
    async def receive():
        nonlocal sent
        if not sent:
            sent=True
            return {"type":"http.request","body":raw,"more_body":False}
        return {"type":"http.disconnect"}
    async def send(message):messages.append(message)
    asyncio.run(app(scope,receive,send))
    status=next(m["status"] for m in messages if m["type"]=="http.response.start")
    content=b"".join(m.get("body",b"") for m in messages if m["type"]=="http.response.body")
    return status,(json.loads(content) if content else None)

class AuthorizationTests(unittest.TestCase):
    def setUp(self):
        LOGIN_GUARD.accounts.clear(); LOGIN_GUARD.peers.clear()
        self.temp = tempfile.TemporaryDirectory(prefix="industrialpro-fixture-")
        self.old_path = db.DB_PATH
        db.DB_PATH = str(Path(self.temp.name)/"fixture.db")
        db.init_db()
        self.admin = db.create_user("fixture-admin", hash_password("fixture-password-admin"))
        self.operator = db.create_user("fixture-operator", hash_password("fixture-password-operator"))
        with db.get_conn() as conn:
            conn.execute("UPDATE users SET role='admin' WHERE id=?",(self.admin["id"],))
        self.at=make_token(self.admin["id"],self.admin["name"])
        self.ot=make_token(self.operator["id"],self.operator["name"])
    def tearDown(self):
        db.DB_PATH=self.old_path
        self.temp.cleanup()
    def test_public_health_and_anonymous_registration_denied(self):
        self.assertEqual(request("GET","/health")[0],200)
        self.assertEqual(request("POST","/api/auth/register",{"name":"fixture-new","password":"fixture-password-new"})[0],401)
        self.assertIsNone(db.get_user_by_name("fixture-new"))
    def test_operator_cannot_register_or_escalate(self):
        self.assertEqual(request("POST","/api/auth/register",{"name":"fixture-new","password":"fixture-password-new","role":"admin"},self.ot)[0],403)
        self.assertIsNone(db.get_user_by_name("fixture-new"))
    def test_admin_can_create_only_operator(self):
        self.assertEqual(request("POST","/api/auth/register",{"name":"fixture-new","password":"fixture-password-new","role":"admin"},self.at)[0],400)
        status,result=request("POST","/api/auth/register",{"name":"fixture-new","password":"fixture-password-new"},self.at)
        self.assertEqual(status,200)
        self.assertEqual(result["user"]["role"],"operator")
        self.assertNotIn("token",result)
        self.assertTrue(db.get_user_by_name("fixture-new")["password_hash"].startswith("pbkdf2_sha256$"))
    def test_export_import_admin_only(self):
        self.assertEqual(request("GET","/api/export",token=self.ot)[0],403)
        self.assertEqual(request("POST","/api/import",{"products":[{"name":"fixture-product","category":"fixture"}]},self.ot)[0],403)
        self.assertEqual(db.get_products(),[])
        status,body=request("GET","/api/export",token=self.at)
        self.assertEqual(status,200);self.assertNotIn("users",body)
        self.assertEqual(request("POST","/api/import",{"products":[{"name":"fixture-product","category":"fixture"}]},self.at)[0],200)
        self.assertEqual(len(db.get_products()),1)
    def test_invalid_sql_identifier_is_rejected(self):
        product=db.create_product("fixture","fixture","#123456")
        op=db.create_operation("fixture-op",product["id"],self.operator["id"])
        timer=db.create_timer(op["id"],"fixture-timer",60)
        self.assertEqual(request("PUT",f"/api/timers/{timer['id']}",{"operation_id":999},self.ot)[0],400)
        self.assertEqual(request("PUT",f"/api/timers/{timer['id']}",{"name":"fixture-timer-edited"},self.ot)[0],200)
        self.assertEqual(request("POST","/api/import",{"products":[{"invalid identifier":"x"}]},self.at)[0],400)
    def test_revoked_or_downgraded_tokens(self):
        with db.get_conn() as conn:
            conn.execute("UPDATE users SET role='operator' WHERE id=?",(self.admin["id"],))
        self.assertEqual(request("GET","/api/export",token=self.at)[0],403)
        with db.get_conn() as conn:
            conn.execute("DELETE FROM users WHERE id=?",(self.operator["id"],))
        self.assertEqual(request("GET","/api/products",token=self.ot)[0],401)
    def test_legacy_password_upgrade_preserves_login(self):
        legacy=hashlib.sha256(b"fixture-old-password").hexdigest()
        user=db.create_user("fixture-legacy",legacy)
        self.assertEqual(request("POST","/api/auth/login",{"name":"fixture-legacy","password":"wrong"})[0],401)
        self.assertEqual(db.get_user_by_id(user["id"])["password_hash"],legacy)
        status,res=request("POST","/api/auth/login",{"name":"fixture-legacy","password":"fixture-old-password"})
        self.assertEqual(status,200)
        upgraded=db.get_user_by_id(user["id"])["password_hash"]
        self.assertNotEqual(upgraded,legacy)
        self.assertEqual(verify_password("fixture-old-password",upgraded),(True,False))
        self.assertEqual(request("GET","/api/auth/me",token=res["token"])[0],200)
    def test_offline_provisioning_never_overwrites_or_adds_second_admin(self):
        from provision_admin import provision_first_admin
        path=Path(db.DB_PATH)
        with self.assertRaises(RuntimeError):
            provision_first_admin(path,"fixture-second-admin","fixture-password-new")
        self.assertIsNone(db.get_user_by_name("fixture-second-admin"))
        with db.get_conn() as conn:
            conn.execute("UPDATE users SET role='operator' WHERE id=?",(self.admin["id"],))
        with self.assertRaises(RuntimeError):
            provision_first_admin(path,"fixture-operator","fixture-password-new")
        provision_first_admin(path,"fixture-new-admin","fixture-password-new")
        self.assertEqual(db.get_user_by_name("fixture-new-admin")["role"],"admin")
        self.assertEqual(db.get_user_by_id(self.operator["id"])["role"],"operator")
    def test_login_guard_and_no_header_spoofing(self):
        for _ in range(5):
            self.assertEqual(request("POST","/api/auth/login",{"name":"fixture-operator","password":"wrong"})[0],401)
        self.assertEqual(request("POST","/api/auth/login",{"name":"fixture-operator","password":"fixture-password-operator"})[0],429)
        self.assertEqual(request("POST","/api/auth/login",{"name":"fixture-admin","password":"fixture-password-admin"})[0],200)
    def test_guard_expiry_and_peer_limit(self):
        g=LoginGuard(account_limit=2,peer_limit=3,seconds=10)
        self.assertTrue(g.reserve("a","peer",0));self.assertTrue(g.reserve("a","peer",1));self.assertFalse(g.reserve("a","peer",2))
        self.assertTrue(g.reserve("b","peer",3));self.assertFalse(g.reserve("c","peer",4))
        self.assertTrue(g.reserve("a","peer",13))
    def test_invalid_and_nonexistent_user_token(self):
        self.assertEqual(request("GET","/api/products",token="bad-token")[0],401)
        self.assertEqual(request("GET","/api/products",token=make_token(999999,"fixture-missing"))[0],401)

if __name__=="__main__":
    unittest.main()
