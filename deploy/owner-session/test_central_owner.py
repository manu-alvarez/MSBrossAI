"""Synthetic session/adapter tests; no production DB, tokens, docs or model calls."""
import json,secrets,tempfile,unittest,sqlite3
from pathlib import Path
import httpx
from starlette.testclient import TestClient
from central_owner import SessionStore,create_gateway,ORIGIN,HOST,COOKIE,IDLE,ABSOLUTE

class Body(httpx.AsyncByteStream):
 def __init__(self,data):self.data=data
 async def __aiter__(self):yield self.data

class Tests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.store=SessionStore(str(Path(self.tmp.name)/'synthetic.sqlite')); self.store.grant('jartosdto',{'read','chat','index','history'});self.secret=secrets.token_urlsafe(48);self.calls=[];self.headers={'Origin':ORIGIN,'Sec-Fetch-Site':'same-site'}
  def fake(req):
   self.calls.append(req)
   if req.url.path.endswith('chat/completions'):return httpx.Response(200,headers={'content-type':'text/event-stream'},stream=Body(b'data: {"type":"text","content":"synthetic response"}\n\n'))
   return httpx.Response(200,headers={'content-type':'application/json'},stream=Body(b'{"owner":true,"rag":true}'))
  self.client=TestClient(create_gateway(self.store,'http://127.0.0.1:18110',self.secret,'synthetic-owner@example.invalid','http://127.0.0.1:11434',lambda **kw:httpx.AsyncClient(transport=httpx.MockTransport(fake),**kw)),base_url='https://'+HOST)
 def tearDown(self):self.client.close();self.tmp.cleanup()
 def rpc(self,d,headers=None):return self.client.post('/msb-owner/v1/session',json=d,headers=headers or self.headers)
 def claim(self):
  token=self.store.issue('synthetic-device');r=self.rpc({'action':'claim','token':token});self.assertEqual(r.status_code,200);self.assertEqual(r.json(),{'authenticated':True});return token,r
 def test_visitor_no_session_no_route(self):
  self.assertFalse(self.rpc({'action':'status','app':'jartosdto'}).json()['authenticated']);self.assertEqual(self.client.get('/msb-owner/v1/jartosdto/status',headers=self.headers).status_code,401);self.assertEqual(self.calls,[])
 def test_claim_once_cookie_no_js_token(self):
  token,r=self.claim();c=r.headers['set-cookie'];self.assertIn(COOKIE+'=',c);self.assertIn('Secure',c);self.assertIn('HttpOnly',c);self.assertIn('SameSite=Strict',c);self.assertNotIn('Domain=',c);self.assertNotIn(token,r.text);self.assertEqual(self.rpc({'action':'claim','token':token}).status_code,401);s=self.rpc({'action':'status','app':'jartosdto'}).json();self.assertEqual(s['permissions'],['chat','history','index','read']);db=sqlite3.connect(self.store.path);raw=db.execute('SELECT keyhash FROM sessions').fetchone()[0];db.close();self.assertEqual(len(raw),64);self.assertNotEqual(raw,self.client.cookies.get(COOKIE))
 def test_owner_grants_and_revocation(self):
  self.claim();self.store.grant('jartosdto',{'read'});self.assertEqual(self.client.post('/msb-owner/v1/jartosdto/chat',json={},headers=self.headers).status_code,403);self.assertEqual(self.client.get('/msb-owner/v1/jartosdto/status',headers=self.headers).status_code,200);self.store.revoke_device('synthetic-device');self.assertEqual(self.client.get('/msb-owner/v1/jartosdto/status',headers=self.headers).status_code,401)
 def test_expiry_and_absolute_bound(self):
  t=self.store.issue('test',now=1);self.assertIsNone(self.store.claim(t,now=10000));t=self.store.issue('test',now=2);v=self.store.claim(t,now=3);self.assertTrue(self.store.check(v,now=3)[0]);self.assertFalse(self.store.check(v,now=3+IDLE)[0]);t=self.store.issue('test',now=4);v=self.store.claim(t,now=5);now=5
  while now+30*86400<5+ABSOLUTE:now+=30*86400;self.assertTrue(self.store.check(v,now=now)[0]);
  self.assertFalse(self.store.check(v,now=5+ABSOLUTE)[0])
 def test_cors_exact_and_routes(self):
  self.assertEqual(self.rpc({'action':'status','app':'jartosdto'},{'Origin':'https://evil.invalid'}).status_code,403);self.assertEqual(self.rpc({'action':'status','app':'jartosdto'},{**self.headers,'Host':'evil.invalid'}).status_code,403);r=self.client.options('/msb-owner/v1/jartosdto/chat',headers={**self.headers,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'});self.assertEqual(r.status_code,204);self.assertEqual(r.headers['access-control-allow-origin'],ORIGIN);self.assertEqual(r.headers['access-control-allow-credentials'],'true');self.assertEqual(self.client.options('/msb-owner/v1/jartosdto/chat',headers={**self.headers,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'x-custom-api-keys'}).status_code,403);self.assertEqual(self.client.options('/msb-owner/v1/unknown/chat',headers={**self.headers,'Access-Control-Request-Method':'POST'}).status_code,403)
 def test_local_chat_no_browser_keys_cloud_or_fake_models(self):
  self.claim();payload={'model':'ollama:fixture','text':'synthetic','use_rag':True,'consent':True};r=self.client.post('/msb-owner/v1/jartosdto/chat',json=payload,headers={**self.headers,'X-Custom-Api-Keys':'forged','X-Jartos-Owner-Token':'forged'});self.assertEqual(r.status_code,200);self.assertIn('synthetic response',r.text);req=self.calls[0];self.assertEqual(req.headers['x-jartos-owner-token'],self.secret);self.assertEqual(json.loads(req.headers['x-custom-api-keys']),{'ollama':'http://127.0.0.1:11434'});d=json.loads(req.content);self.assertTrue(d['use_rag']);self.assertFalse(d['consent_cloud_rag']);self.assertNotIn('cookie',req.headers);self.assertEqual(self.client.post('/msb-owner/v1/jartosdto/chat',json={**payload,'model':'openai:paid'},headers=self.headers).status_code,422);self.assertEqual(self.client.post('/msb-owner/v1/jartosdto/chat',json={**payload,'consent':False},headers=self.headers).status_code,422);self.assertEqual(len(self.calls),1)
 def test_index_only_owner_grant_and_bounded_form(self):
  self.claim();r=self.client.post('/msb-owner/v1/jartosdto/index',files={'file':('fixture.pdf',b'%PDF-synthetic','application/pdf')},headers=self.headers);self.assertEqual(r.status_code,200);req=self.calls[0];self.assertIn(b'%PDF-synthetic',req.content);self.assertTrue(req.headers['content-type'].startswith('multipart/form-data;'));self.assertEqual(str(req.url),'http://127.0.0.1:18110/api/v1/documents/upload');self.store.grant('jartosdto',{'read'});self.assertEqual(self.client.post('/msb-owner/v1/jartosdto/index',files={'file':('fixture.pdf',b'%PDF-synthetic','application/pdf')},headers=self.headers).status_code,403);self.assertEqual(len(self.calls),1)
 def test_history_key_authenticated_scope_and_logout(self):
  self.assertEqual(self.rpc({'action':'history-key','app':'jartosdto'}).status_code,401);self.claim();r=self.rpc({'action':'history-key','app':'jartosdto'});self.assertEqual(r.status_code,200);self.assertEqual(len(r.json()['historyKey']),43);self.assertEqual(r.json(),self.rpc({'action':'history-key','app':'jartosdto'}).json());self.assertEqual(self.rpc({'action':'logout'}).status_code,200);self.assertEqual(self.rpc({'action':'history-key','app':'jartosdto'}).status_code,401)
if __name__=='__main__':unittest.main()
