import json,secrets,sqlite3,tempfile,unittest,uuid
from pathlib import Path
import httpx
from starlette.testclient import TestClient
from central_owner import SessionStore,create_gateway,ORIGIN,HOST
from shared_agents import AgentService,TaskStore,add_routes,EXPECTED,ALIASES,parse_mcp

class FakeMCP:
 def __init__(self):self.calls=[]
 async def call(self,n,a):
  self.calls.append((n,a))
  if n=='list_agents':return {'agents':[{'id':'agent-harry'},{'id':'agent-smith'},{'id':'agent-excluded'}]}
  if n=='start_task':return {'receipt':'test-receipt','state':'queued'}
  if n=='get_task_result':return {'state':'completed','text':'Respuesta de prueba'}
  raise AssertionError(n)
class Tests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();p=Path(self.tmp.name)
  self.sessions=SessionStore(str(p/'sessions.sqlite'));self.sessions.grant('jartosdto',{'read','chat','index','history'});self.sessions.grant('agents',{'run'})
  self.tasks=TaskStore(str(p/'tasks.sqlite'));self.mcp=FakeMCP()
  profile=p/'profile.db'
  with sqlite3.connect(profile) as c:
   c.execute('CREATE TABLE projection_agents(agent_id TEXT,model TEXT,agent_json TEXT)')
   for a in ('harry','smith','deepseek'):
    provider,model=EXPECTED[a];c.execute('INSERT INTO projection_agents VALUES (?,?,?)',('agent-'+a,model,json.dumps({'provider':provider,'name':ALIASES[a][0]})))
  self.service=AgentService(self.tasks,self.mcp,{a:'agent-'+a for a in ('harry','smith','deepseek')},profile,None)
  app=create_gateway(self.sessions,'http://127.0.0.1:18110',secrets.token_urlsafe(48),'test','http://127.0.0.1:11434');add_routes(app,self.sessions,self.service)
  self.c=TestClient(app,base_url='https://'+HOST);self.h={'Origin':ORIGIN,'Sec-Fetch-Site':'same-site'}
 def tearDown(self):self.c.close();self.tmp.cleanup()
 def auth(self):
  r=self.c.post('/msb-owner/v1/session',headers=self.h,json={'action':'claim','token':self.sessions.issue('test')});self.assertEqual(r.status_code,200)
 def start(self,a='harry',rid=None,consent=True,text='Prueba sintética'):
  return self.c.post('/msb-owner/v1/agents/start',headers=self.h,json={'agent':a,'text':text,'request_id':rid or str(uuid.uuid4()),'consent':consent})
 def test_no_session_no_private_list_or_task(self):
  self.assertEqual(self.c.get('/msb-owner/v1/agents/list',headers=self.h).status_code,401);self.assertEqual(self.start().status_code,401);self.assertEqual(self.mcp.calls,[])
 def test_scope_and_expiry(self):
  self.auth();self.sessions.grant('agents',set());self.assertEqual(self.start().status_code,403);self.assertEqual(self.mcp.calls,[])
 def test_list_filters_existing_allowlisted(self):
  self.auth();r=self.c.get('/msb-owner/v1/agents/list',headers=self.h);self.assertEqual(r.status_code,200);d=r.json()['agents'];self.assertEqual(len(d),4);self.assertEqual([a['available'] for a in d],[True,True,False,False]);self.assertNotIn('agent-excluded',r.text)
 def test_idempotent_task_and_result(self):
  self.auth();rid=str(uuid.uuid4());r=self.start(rid=rid);self.assertEqual(r.status_code,200);self.assertEqual(r.json()['state'],'queued');self.assertEqual(r.json(),self.start(rid=rid).json());self.assertEqual(len([x for x in self.mcp.calls if x[0]=='start_task']),1);self.assertEqual(self.start(rid=rid,text='different').status_code,409);result=self.c.post('/msb-owner/v1/agents/result',headers=self.h,json={'receipt':r.json()['receipt']});self.assertEqual(result.json()['text'],'Respuesta de prueba');self.assertEqual(result.json()['state'],'completed')
 def test_consent_limits_and_no_unapproved_alias(self):
  self.auth();self.assertEqual(self.start(consent=False).status_code,422);self.assertEqual(self.start(a='arantxa').status_code,422);self.assertEqual(self.start(text='a'*6001).status_code,422);self.assertEqual(self.mcp.calls,[])
 def test_cross_origin_and_preflight(self):
  self.auth();self.assertEqual(self.c.get('/msb-owner/v1/agents/list',headers={'Origin':'https://evil.invalid'}).status_code,403);self.assertEqual(self.c.options('/msb-owner/v1/agents/start',headers={**self.h,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}).status_code,204);self.assertEqual(self.c.options('/msb-owner/v1/agents/start',headers={**self.h,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization'}).status_code,403)
 def test_mcp_result_formats(self):
  self.assertEqual(parse_mcp({'result':{'structuredContent':{'x':1}}}),{'x':1});self.assertEqual(parse_mcp({'result':{'content':[{'type':'text','text':'{"x":1}'}]}}),{'x':1});self.assertRaises(ValueError,parse_mcp,{'result':{'isError':True}})
if __name__=='__main__':unittest.main()
