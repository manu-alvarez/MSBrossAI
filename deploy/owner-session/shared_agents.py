"""Owner-scoped shared task adapter for the two original MSB chat frontends.
No browser keys, public account access, attachments, agent settings or history.
"""
import asyncio,hashlib,json,os,re,secrets,sqlite3,stat,time,uuid
from pathlib import Path
import httpx
from starlette.routing import Route

ALIASES={
 'harry':('Agente Harry','Investigación · OpenBot original'),
 'smith':('Agente Smith','Desarrollo · OpenBot original'),
 'deepseek':('DeepSeek 1214 Personal','Asistente OpenBot · DeepSeek Free'),
 'wolf':('WOLF','Perfil de apoyo con 8 habilidades WOLF y Gateway gratuito; no es la sesión de ChatGPT.')}
STATES={'queued','starting','running','waiting_for_person','completed','interrupted','cancelled','failed'}
TERMINAL={'completed','interrupted','cancelled','failed'}
RECEIPT=re.compile(r'^[A-Za-z0-9._:-]{1,256}$')
UUID=re.compile(r'^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$')
EXPECTED={'harry':('antigravity','gemini-4-hydrogen'),'smith':('antigravity','gemini-4-hydrogen'),'deepseek':('opencode','dl-personal/deepseek/deepseek-v4.1-flash-1214')}

def secret(path):
 p=Path(path);s=p.lstat()
 if not p.is_absolute() or not stat.S_ISREG(s.st_mode) or s.st_uid!=os.getuid() or stat.S_IMODE(s.st_mode)&0o077:raise ValueError('Private credential required')
 value=p.read_text().strip()
 if not 16<=len(value)<=4096:raise ValueError('Invalid credential')
 return value

class TaskStore:
 def __init__(self,path):
  self.path=Path(path)
  if not self.path.is_absolute() or not self.path.parent.is_dir() or self.path.parent.is_symlink() or self.path.parent.stat().st_uid!=os.getuid() or stat.S_IMODE(self.path.parent.stat().st_mode)&0o077:raise ValueError('Private data directory required')
  if not self.path.exists():os.close(os.open(self.path,os.O_CREAT|os.O_EXCL|os.O_RDWR|os.O_NOFOLLOW,0o600))
  s=self.path.lstat()
  if not stat.S_ISREG(s.st_mode) or s.st_uid!=os.getuid() or stat.S_IMODE(s.st_mode)&0o077:raise ValueError('Private task database required')
  with sqlite3.connect(self.path) as c:
   c.execute('CREATE TABLE IF NOT EXISTS tasks(receipt TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, agent TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL, upstream TEXT, text TEXT)')
   # No replay after a process crash. Existing OpenBot tasks with upstream receipts remain pollable.
   c.execute("UPDATE tasks SET state='interrupted',text='La ejecución se interrumpió. No se repite automáticamente.' WHERE upstream IS NULL AND state IN ('starting','running','queued')")
 def create(self,request_id,agent,text):
  fp=hashlib.sha256((agent+'\0'+text).encode()).hexdigest()
  with sqlite3.connect(self.path,timeout=5) as c:
   c.execute('BEGIN IMMEDIATE');r=c.execute('SELECT receipt,fingerprint FROM tasks WHERE request_id=?',(request_id,)).fetchone()
   if r:return (r[0],False) if r[1]==fp else (None,False)
   rid=uuid.uuid4().hex;c.execute('INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?)',(rid,request_id,fp,agent,int(time.time()),'starting',None,None));return rid,True
 def get(self,rid):
  with sqlite3.connect(self.path,timeout=5) as c:
   c.row_factory=sqlite3.Row;r=c.execute('SELECT receipt,agent,state,upstream,text FROM tasks WHERE receipt=?',(rid,)).fetchone();return dict(r) if r else None
 def update(self,rid,state,upstream=None,text=None):
  if state not in STATES:raise ValueError('Unknown task state')
  with sqlite3.connect(self.path,timeout=5) as c:c.execute('UPDATE tasks SET state=?,upstream=COALESCE(?,upstream),text=? WHERE receipt=?',(state,upstream,text,rid))

def wire(row):
 d={'receipt':row['receipt'],'state':row['state']}
 if row.get('text') is not None:d['text']=row['text']
 return d

def clean_text(text):return text[:50000] if isinstance(text,str) and text.strip() else None

def parse_mcp(data):
 if not isinstance(data,dict) or 'error' in data:raise ValueError('MCP request rejected')
 r=data.get('result')
 if not isinstance(r,dict) or r.get('isError'):raise ValueError('MCP tool error')
 if isinstance(r.get('structuredContent'),(dict,list)):return r['structuredContent']
 blocks=r.get('content')
 if isinstance(blocks,list) and len(blocks)==1 and isinstance(blocks[0],dict) and blocks[0].get('type')=='text':return json.loads(blocks[0]['text'])
 return r

class MCP:
 def __init__(self,endpoint,token_path):
  if not re.fullmatch(r'http://127\.0\.0\.1:[0-9]{1,5}/mcp',endpoint):raise ValueError('Only loopback MCP')
  self.endpoint=endpoint;self.token_path=token_path
 async def call(self,name,args):
  token=secret(self.token_path)
  async with httpx.AsyncClient(timeout=httpx.Timeout(30,connect=3),follow_redirects=False,trust_env=False) as client:
   headers={'Authorization':'Bearer '+token,'Accept':'application/json, text/event-stream','Content-Type':'application/json'}
   async def rpc(method,params,notify=False):
    body={'jsonrpc':'2.0','method':method,'params':params}
    if not notify:body['id']=uuid.uuid4().hex
    async with client.stream('POST',self.endpoint,headers=headers,json=body) as res:
     res.raise_for_status()
     if notify:return {}
     sid=res.headers.get('mcp-session-id')
     if sid:headers['mcp-session-id']=sid
     buf=bytearray()
     async for chunk in res.aiter_bytes():
      buf.extend(chunk)
      if len(buf)>512000:raise ValueError('MCP response too large')
     raw=bytes(buf).decode()
     if 'text/event-stream' in res.headers.get('content-type',''):
      for line in raw.splitlines():
       if line.startswith('data:'):
        event=json.loads(line[5:]);
        if event.get('id')==body['id']:return event
      raise ValueError('MCP result absent')
     return json.loads(raw)
   init=await rpc('initialize',{'protocolVersion':'2025-11-25','capabilities':{},'clientInfo':{'name':'msb-chats','version':'1.0.0'}})
   if 'error' in init:raise ValueError('MCP initialization rejected')
   await rpc('notifications/initialized',{},notify=True)
   return parse_mcp(await rpc('tools/call',{'name':name,'arguments':args}))

class AgentService:
 def __init__(self,store,mcp,agent_ids,profile_path,wolf_config):
  self.store=store;self.mcp=mcp;self.agent_ids=agent_ids;self.profile_path=profile_path;self.wolf_config=wolf_config;self.running=set()
  if not set(agent_ids)<=set(EXPECTED) or any(not re.fullmatch(r'agent-[A-Za-z0-9-]{1,100}',v) for v in agent_ids.values()):raise ValueError('Unexpected agent scope')
 def owner_model_ok(self,alias):
  try:
   with sqlite3.connect('file:'+str(self.profile_path)+'?mode=ro',uri=True) as db:
    db.execute('pragma query_only=ON');r=db.execute('SELECT model,agent_json FROM projection_agents WHERE agent_id=?',(self.agent_ids[alias],)).fetchone()
   return bool(r and (json.loads(r[1]).get('provider'),r[0])==EXPECTED[alias] and json.loads(r[1]).get('name')==ALIASES[alias][0])
  except (KeyError,ValueError,sqlite3.Error):return False
 async def discover(self):
  if not self.mcp:return set()
  try:
   x=await self.mcp.call('list_agents',{});rows=x if isinstance(x,list) else x.get('agents',[])
   return {str(a.get('id',a.get('agentId',''))) for a in rows if isinstance(a,dict) and not a.get('deleting') and a.get('available',True) is not False}
  except (ValueError,TypeError,KeyError,AttributeError,httpx.HTTPError):return set()
 async def list(self):
  visible=await self.discover();out=[]
  for alias,(name,desc) in ALIASES.items():
   ok=self.wolf_config is not None if alias=='wolf' else self.agent_ids.get(alias) in visible and self.owner_model_ok(alias)
   r={'id':alias,'name':name,'description':desc,'available':bool(ok)}
   if not ok:r['reason']='Conexión o modelo gratuito no disponible.'
   out.append(r)
  return out
 async def start(self,alias,text,request_id):
  if alias not in ALIASES:raise ValueError('Unknown agent')
  # Idempotency precedes all dispatch checks for a retry of the same request.
  rid,created=self.store.create(request_id,alias,text)
  if rid is None:raise ValueError('Request ID conflict')
  if not created:return wire(self.store.get(rid))
  if alias=='wolf':
   if self.wolf_config is None:self.store.update(rid,'failed',text='Gateway Free no disponible.');return wire(self.store.get(rid))
   self.store.update(rid,'running');task=asyncio.create_task(self.run_wolf(rid,text));self.running.add(task);task.add_done_callback(self.running.discard);return wire(self.store.get(rid))
  if not self.mcp or not self.owner_model_ok(alias) or self.agent_ids.get(alias) not in await self.discover():
   self.store.update(rid,'failed',text='Agente o proveedor gratuito no disponible.');return wire(self.store.get(rid))
  try:
   x=await self.mcp.call('start_task',{'agentId':self.agent_ids[alias],'text':text,'requestId':request_id})
   receipt=x.get('receipt');state=x.get('state',x.get('status','queued'))
   if not isinstance(receipt,str) or not RECEIPT.fullmatch(receipt) or state not in STATES:raise ValueError('Invalid MCP receipt')
   self.store.update(rid,state,receipt,clean_text(x.get('text',x.get('answer'))))
  except (httpx.HTTPError,ValueError,TypeError,KeyError,AttributeError):
   self.store.update(rid,'interrupted',text='OpenBot no confirmó el resultado de la solicitud. Comprueba OpenBot; no se reenvía automáticamente.')
  return wire(self.store.get(rid))
 async def result(self,rid):
  row=self.store.get(rid)
  if not row:return None
  if row['state'] not in TERMINAL and row['upstream'] and self.mcp:
   try:
    x=await self.mcp.call('get_task_result',{'receipt':row['upstream']});state=x.get('state',x.get('status'))
    if state not in STATES:raise ValueError('Invalid MCP state')
    self.store.update(rid,state,text=clean_text(x.get('text',x.get('answer'))))
   except (httpx.HTTPError,ValueError,TypeError,KeyError,AttributeError):return wire(row)
  return wire(self.store.get(rid))
 async def run_wolf(self,rid,text):
  try:
   cfg=self.wolf_config;key=secret(cfg['token_path']);base=cfg['base'];
   if base!='http://100.100.1.10:18080/v1':raise ValueError('Unexpected Gateway')
   async with httpx.AsyncClient(timeout=httpx.Timeout(110,connect=5),trust_env=False,follow_redirects=False) as client:
    response=await client.post(base+'/chat/completions',headers={'Authorization':'Bearer '+key},json={'model':'auto','messages':[{'role':'system','content':cfg['prompt']},{'role':'user','content':text}],'stream':False,'max_tokens':1200});response.raise_for_status();out=clean_text(response.json()['choices'][0]['message']['content'])
    if not out:raise ValueError('Empty answer')
   self.store.update(rid,'completed',text=out)
  except (httpx.HTTPError,ValueError,TypeError,KeyError,IndexError):self.store.update(rid,'failed',text='Gateway gratuito no disponible. Sin recarga ni reintento automático.')

def add_routes(app,store,service):
 from central_owner import allowed_request,reply,cookie_value,content_is,bounded,cors,cookie
 from starlette.responses import Response
 async def handler(request):
  if not allowed_request(request):return reply(403,{'error':'origin_denied'},allowed=False)
  name=request.path_params['route'];method='GET' if name=='list' else 'POST' if name in ('start','result') else None
  if not method:return reply(404,{'error':'not_found'})
  if request.method=='OPTIONS':
   h=request.headers.getlist('access-control-request-headers')
   if request.headers.getlist('access-control-request-method')!=[method] or len(h)>1 or (h and not {x.strip().lower() for x in h[0].split(',')}<={'content-type'}):return reply(403,{'error':'preflight_denied'})
   return Response(status_code=204,headers=cors({'Access-Control-Allow-Methods':method,'Access-Control-Allow-Headers':'Content-Type'}))
  if request.method!=method:return reply(405,{'error':'method_not_allowed'})
  valid,renew=store.check(cookie_value(request))
  if not valid:return reply(401,{'error':'session_expired'})
  if 'run' not in store.permissions('agents'):return reply(403,{'error':'permission_denied'})
  extra={'Set-Cookie':cookie(cookie_value(request),renew)} if renew else None
  if name=='list':return reply(200,{'agents':await service.list()},extra)
  if not content_is(request,'application/json'):return reply(400,{'error':'invalid_request'})
  try:d=json.loads(await bounded(request,16384))
  except (ValueError,TypeError):return reply(400,{'error':'invalid_request'})
  if not isinstance(d,dict):return reply(422,{'error':'invalid_request'})
  if name=='start':
   if set(d)!={'agent','text','request_id','consent'} or d['consent'] is not True or not isinstance(d['agent'],str) or d['agent'] not in ALIASES or not isinstance(d['text'],str) or not d['text'].strip() or len(d['text'].encode())>6000 or not isinstance(d['request_id'],str) or not UUID.fullmatch(d['request_id']):return reply(422,{'error':'invalid_request'})
   try:return reply(200,await service.start(d['agent'],d['text'],d['request_id']),extra)
   except ValueError:return reply(409,{'error':'request_id_conflict'})
  if set(d)!={'receipt'} or not isinstance(d['receipt'],str) or not RECEIPT.fullmatch(d['receipt']):return reply(422,{'error':'invalid_request'})
  out=await service.result(d['receipt']);return reply(200,out,extra) if out else reply(404,{'error':'receipt_not_found'})
 # Put exact agent route before the original catch-all owner proxy route.
 app.router.routes.insert(0,Route('/msb-owner/v1/agents/{route}',handler,methods=['GET','POST','OPTIONS']))
