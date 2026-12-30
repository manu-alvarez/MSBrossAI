"""Synthetic only. Never import or open existing production DB."""
import os, tempfile, unittest, asyncio, secrets, uuid, datetime
from unittest.mock import patch
from starlette.requests import Request
from fastapi import HTTPException
import jwt

os.environ['NEWTON_JWT_SECRET']=secrets.token_urlsafe(48)
import main as m

class Hardening(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory(); self.env=patch.dict(os.environ, {'NEWTON_DB_PATH': self.tmp.name+'/synthetic.db'}); self.env.start()
  m.DB['conn']=m.init_db(); m.seed_db(m.get_db()); m.LOGIN_ATTEMPTS.clear(); self.conn=m.get_db()
  self.admin=self.user('admin'); self.sup=self.user('supervisor'); self.emp=self.user('expendedor'); self.other=self.user('expendedor')
 def tearDown(self): self.conn.close(); self.env.stop(); self.tmp.cleanup()
 def user(self,role):
  u={'id':str(uuid.uuid4()),'name':str(uuid.uuid4()),'role':role};self.conn.execute('INSERT INTO users(id,name,pin,role) VALUES (?,?,?,?)',(u['id'],u['name'],m.hash_pin('925614'),role));self.conn.commit();return u
 def request(self,token=None): return Request({'type':'http','headers':[(b'authorization',f'Bearer {token}'.encode())] if token else [],'client':('127.0.0.1',99)})
 def err(self,status,fn,*args):
  with self.assertRaises(HTTPException) as ctx: fn(*args)
  self.assertEqual(ctx.exception.status_code,status)
 def token(self,u): return m.make_token(dict(self.conn.execute('select * from users where id=?',(u['id'],)).fetchone()))
 def auth(self,t): return asyncio.run(m.get_token_user(self.request(t)))
 def test_no_default_accounts(self): self.assertEqual(self.conn.execute('select count(*) from users').fetchone()[0],4)
 def test_auth_and_revocation(self):
  t=self.token(self.emp);self.assertEqual(self.auth(t),self.emp);self.conn.execute('update users set role=? where id=?',('supervisor',self.emp['id']));self.conn.commit();self.assertEqual(self.auth(t)['role'],'supervisor');m.change_pin(m.ChangePinBody(pin='925614',newPin='139682'),self.emp);self.err(401,self.auth,t)
 def test_expired_and_legacy(self):
  for payload in [{'id':self.admin['id']},{'id':self.admin['id'],'iat':1,'exp':2,'sv':'abc'}]: self.err(401,self.auth,jwt.encode(payload,m.JWT_SECRET,algorithm='HS256'))
 def test_role_guards(self):
  self.err(403,m.require_supervisor,self.emp);self.err(403,m.require_admin,self.sup);self.assertEqual(m.require_admin(self.admin),self.admin);self.err(403,m.register,m.RegisterBody(name='synthetic admin',pin='193752',role='admin'),self.sup); self.assertEqual(m.register(m.RegisterBody(name='synthetic employee',pin='193752'),self.sup)['role'],'expendedor')
 def test_rate(self):
  for _ in range(m.LOGIN_MAX): self.err(401,m.login,m.LoginBody(name=self.emp['name'],pin='000000'),self.request())
  self.err(429,m.login,m.LoginBody(name=self.emp['name'],pin='925614'),self.request())
 def test_backup(self):
  d=m.export_settings(self.admin); self.assertNotIn('users',d); self.err(422,m.import_settings,{'users':[{'id':'x'}]},self.admin)
  d['products']=[{'id':'p','ean':'','name':'Synthetic','category':'otros','warning_days':3,'withdraw_days':0,'is_active':1,'created_at':'2027-01-01'}]; self.assertTrue(m.import_settings(d,self.admin)['ok']); self.assertEqual(self.conn.execute('select name from products').fetchone()[0],'Synthetic'); d['products'][0]['name']='Changed'; d['app_settings'].append({'key':'bad','value':'x'}); self.err(422,m.import_settings,d,self.admin);self.assertEqual(self.conn.execute('select name from products').fetchone()[0],'Synthetic')
 def test_checklist_ownership(self):
  t=m.create_template({'phase':'apertura','task_name':'Synthetic'},self.emp);self.err(404,m.delete_template,t['id'],self.other);self.err(404,m.update_entry,'0',{'template_id':t['id'],'date':'2027-01-01','phase':'apertura'},self.other);r=m.update_entry('0',{'template_id':t['id'],'date':'2027-01-01','phase':'apertura'},self.emp);self.err(404,m.update_entry,r['id'],{'completed':True},self.other);m.update_entry(r['id'],{'completed':True},self.emp);self.assertEqual(m.get_entries('2027-01-01','apertura',self.emp)[0]['completed'],1)
 def test_incident_timesheet_ownership(self):
  i=m.create_incident(m.IncidentBody(description='Synthetic'),self.emp);self.err(404,m.get_incident,i['id'],self.other);self.err(404,m.delete_incident,i['id'],self.other); t=m.create_timesheet(m.TimesheetBody(date='2027-01-01',start_time='08:00',end_time='12:00'),self.emp);self.err(404,m.delete_timesheet,t['id'],self.other); self.assertEqual(m.get_timesheet(1,2027,self.emp)[0]['total_hours'],4)

if __name__=='__main__':unittest.main()
