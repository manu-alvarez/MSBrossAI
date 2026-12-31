"""MSB owner session adapter: one host-only cookie, local grants, explicit app routes.
Stage only; use on a dedicated loopback listener behind the exact HTTPS ingress.
"""
import hashlib,hmac,json,os,re,secrets,sqlite3,stat,time
from contextlib import contextmanager
from http.cookies import SimpleCookie
from pathlib import Path
import httpx
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse,StreamingResponse,Response
from starlette.routing import Route

COOKIE='__Host-msb-owner'
TOKEN_RE=re.compile(r'^[A-Za-z0-9_-]{43}$')
IDLE=90*24*3600; ABSOLUTE=365*24*3600; PAIR_TTL=15*60; RENEW=24*3600
ORIGIN='https://msbross.me'; HOST='api.msbross.me'
POLICY={'jartosdto':{'read','chat','index','history'},'agents':{'run'}}
ROUTES={('GET','status'):('owner/status','read'),('GET','models'):('models/','read'),('GET','agents'):('agents/','read'),('POST','chat'):('chat/completions','chat'),('POST','index'):('documents/upload','index')}

def valid_token(x):return isinstance(x,str) and TOKEN_RE.fullmatch(x) is not None

def digest(x):return hashlib.sha256(x.encode()).hexdigest()

def new_token():return secrets.token_urlsafe(32)

def cookie_value(request):
 values=request.headers.getlist('cookie')
 if len(values)!=1 or len(re.findall(r'(?:^|;\s*)'+re.escape(COOKIE)+r'=',values[0]))!=1:return None
 try:c=SimpleCookie();c.load(values[0]);v=c[COOKIE].value
 except Exception:return None
 return v if valid_token(v) else None

def cookie(token=None,max_age=IDLE):return f'{COOKIE}={token or ""}; Path=/; Max-Age={max_age if token else 0}; Secure; HttpOnly; SameSite=Strict'

class SessionStore:
 def __init__(self,path):
  self.path=Path(path)
  if not self.path.is_absolute() or not self.path.parent.is_dir() or self.path.parent.is_symlink() or self.path.parent.stat().st_uid!=os.getuid() or stat.S_IMODE(self.path.parent.stat().st_mode)&0o077:raise RuntimeError('Private session directory required')
  if not self.path.exists():
   fd=os.open(self.path,os.O_CREAT|os.O_EXCL|os.O_RDWR|os.O_NOFOLLOW,0o600);os.close(fd)
  s=self.path.lstat()
  if not stat.S_ISREG(s.st_mode) or s.st_uid!=os.getuid() or stat.S_IMODE(s.st_mode)&0o077:raise RuntimeError('Private session database required')
  with self.connection() as c:c.executescript('''CREATE TABLE IF NOT EXISTS pairing(keyhash TEXT PRIMARY KEY,label TEXT NOT NULL,expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions(keyhash TEXT PRIMARY KEY,label TEXT NOT NULL,created INTEGER NOT NULL,used INTEGER NOT NULL,idle_expires INTEGER NOT NULL,absolute_expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS grants(app TEXT NOT NULL,permission TEXT NOT NULL,PRIMARY KEY(app,permission));
  CREATE TABLE IF NOT EXISTS history_keys(app TEXT PRIMARY KEY,key TEXT NOT NULL);''')
 @contextmanager
 def connection(self):
  c=sqlite3.connect(self.path,timeout=5)
  try:yield c;c.commit()
  except BaseException:c.rollback();raise
  finally:c.close()
 def grant(self,app,permissions):
  if app not in POLICY or not isinstance(permissions,set) or not permissions<=POLICY[app]:raise ValueError('Unknown app/permission')
  with self.connection() as c:
   c.execute('DELETE FROM grants WHERE app=?',(app,));c.executemany('INSERT INTO grants VALUES (?,?)',[(app,p) for p in sorted(permissions)])
 def permissions(self,app):
  if app not in POLICY:return set()
  with self.connection() as c:return {r[0] for r in c.execute('SELECT permission FROM grants WHERE app=?',(app,))}&POLICY[app]
 def history_key(self,app):
  if app not in POLICY or 'history' not in self.permissions(app):raise ValueError('History permission denied')
  with self.connection() as c:
   c.execute('INSERT OR IGNORE INTO history_keys VALUES (?,?)',(app,new_token()));return c.execute('SELECT key FROM history_keys WHERE app=?',(app,)).fetchone()[0]
 def issue(self,label,now=None):
  if not isinstance(label,str) or not re.fullmatch(r'[A-Za-z0-9 _.-]{1,60}',label):raise ValueError('Invalid device label')
  now=int(time.time()) if now is None else now;t=new_token()
  with self.connection() as c:
   c.execute('DELETE FROM pairing WHERE expires<=?',(now,));c.execute('DELETE FROM sessions WHERE idle_expires<=? OR absolute_expires<=?',(now,now));c.execute('INSERT INTO pairing VALUES (?,?,?)',(digest(t),label,now+PAIR_TTL))
  return t
 def claim(self,t,old=None,now=None):
  if not valid_token(t):return None
  now=int(time.time()) if now is None else now;fresh=new_token()
  with self.connection() as c:
   row=c.execute('SELECT label,expires FROM pairing WHERE keyhash=?',(digest(t),)).fetchone()
   if not row or row[1]<=now:return None
   c.execute('BEGIN IMMEDIATE');row=c.execute('SELECT label,expires FROM pairing WHERE keyhash=?',(digest(t),)).fetchone()
   if not row or row[1]<=now:return None
   if c.execute('DELETE FROM pairing WHERE keyhash=?',(digest(t),)).rowcount!=1:return None
   if valid_token(old):c.execute('DELETE FROM sessions WHERE keyhash=?',(digest(old),))
   c.execute('INSERT INTO sessions VALUES (?,?,?,?,?,?)',(digest(fresh),row[0],now,now,now+IDLE,now+ABSOLUTE))
  return fresh
 def check(self,t,now=None):
  if not valid_token(t):return False,None
  now=int(time.time()) if now is None else now
  with self.connection() as c:
   r=c.execute('SELECT used,idle_expires,absolute_expires FROM sessions WHERE keyhash=?',(digest(t),)).fetchone()
   if not r or min(r[1],r[2])<=now:return False,None
   if now-r[0]>=RENEW:
    expiry=min(now+IDLE,r[2]);updated=c.execute('UPDATE sessions SET used=?,idle_expires=? WHERE keyhash=? AND idle_expires>? AND absolute_expires>?',(now,expiry,digest(t),now,now)).rowcount
    if updated!=1:return False,None
    return True,expiry-now
  return True,None
 def revoke(self,t):
  if valid_token(t):
   with self.connection() as c:c.execute('DELETE FROM sessions WHERE keyhash=?',(digest(t),))
 def revoke_device(self,label):
  with self.connection() as c:c.execute('DELETE FROM sessions WHERE label=?',(label,));c.execute('DELETE FROM pairing WHERE label=?',(label,))


def allowed_request(request):
 hosts=request.headers.getlist('host');origins=request.headers.getlist('origin');sites=request.headers.getlist('sec-fetch-site')
 return hosts==[HOST] and origins==[ORIGIN] and len(sites)<=1 and (not sites or sites[0] in ('same-site','same-origin','none')) and not request.url.query


def cors(extra=None):
 h={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Credentials':'true','Vary':'Origin','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
 if extra:h.update(extra)
 return h


def reply(status,data,extra=None,allowed=True):return JSONResponse(data,status_code=status,headers=cors(extra) if allowed else {'Cache-Control':'no-store'})


async def bounded(request,cap):
 sizes=request.headers.getlist('content-length')
 if len(sizes)>1 or (sizes and (not sizes[0].isdigit() or int(sizes[0])>cap)):raise ValueError('invalid length')
 data=bytearray()
 async for piece in request.stream():
  data.extend(piece)
  if len(data)>cap:raise ValueError('body limit')
 if sizes and int(sizes[0])!=len(data):raise ValueError('short body')
 return bytes(data)


def content_is(request,mimetype):
 values=request.headers.getlist('content-type');return len(values)==1 and values[0].split(';',1)[0].strip().lower()==mimetype


def create_gateway(store,backend,capability,owner_login,local_base,client_factory=httpx.AsyncClient):
 # Fixed server-side local endpoint, never browser-selected URL or provider credentials.
 if not re.fullmatch(r'http://127\.0\.0\.1:[0-9]{1,5}',backend) or not re.fullmatch(r'http://127\.0\.0\.1:[0-9]{1,5}',local_base) or len(capability.encode())<32 or not owner_login:raise ValueError('Unsafe local configuration')
 async def session(request):
  if not allowed_request(request):return reply(403,{'error':'origin_denied'},allowed=False)
  if request.method=='OPTIONS':return preflight(request,{'POST'})
  if request.method!='POST' or not content_is(request,'application/json'):return reply(400,{'error':'invalid_request'})
  try:data=json.loads(await bounded(request,8192))
  except (ValueError,TypeError):return reply(400,{'error':'invalid_request'})
  if not isinstance(data,dict):return reply(400,{'error':'invalid_request'})
  action=data.get('action');tok=cookie_value(request)
  if action=='claim' and set(data)=={'action','token'}:
   fresh=store.claim(data['token'],tok)
   return reply(200,{'authenticated':True}, {'Set-Cookie':cookie(fresh)}) if fresh else reply(401,{'authenticated':False,'error':'association_expired'})
  if action=='status' and set(data)=={'action','app'} and isinstance(data['app'],str) and data['app'] in POLICY:
   ok,renew=store.check(tok);permissions=sorted(store.permissions(data['app'])) if ok else []
   return reply(200,{'authenticated':ok,'permissions':permissions}, {'Set-Cookie':cookie(tok,renew)} if ok and renew else None)
  if action=='history-key' and set(data)=={'action','app'} and isinstance(data['app'],str) and data['app'] in POLICY:
   ok,renew=store.check(tok)
   if not ok:return reply(401,{'error':'session_expired'})
   if 'history' not in store.permissions(data['app']):return reply(403,{'error':'permission_denied'})
   return reply(200,{'historyKey':store.history_key(data['app'])},{'Set-Cookie':cookie(tok,renew)} if renew else None)
  if action=='logout' and set(data)=={'action'}:
   store.revoke(tok);return reply(200,{'authenticated':False},{'Set-Cookie':cookie()})
  return reply(400,{'error':'invalid_request'})
 async def proxy(request):
  if not allowed_request(request):return reply(403,{'error':'origin_denied'},allowed=False)
  app=request.path_params['app'];route=request.path_params['route']
  allowed={m for (m,r) in ROUTES if r==route} if app=='jartosdto' else set()
  if request.method=='OPTIONS':return preflight(request,allowed)
  if app!='jartosdto' or (request.method,route) not in ROUTES:return reply(404,{'error':'not_found'})
  valid,renew=store.check(cookie_value(request));upstream,perm=ROUTES[(request.method,route)]
  if not valid:return reply(401,{'error':'session_expired'})
  if perm not in store.permissions(app):return reply(403,{'error':'permission_denied'})
  headers={'x-jartos-owner-token':capability,'x-jartos-owner-login':owner_login}
  # Internal backend's own exact origin expected; never echo caller-supplied identity/keys.
  # The unified deployment config must set this backend Origin to the public frontend origin.
  headers['origin']=ORIGIN
  body=None
  if route in ('models','chat'):headers['x-custom-api-keys']=json.dumps({'ollama':local_base})
  if route=='chat':
   if not content_is(request,'application/json'):return reply(400,{'error':'invalid_request'})
   try:d=json.loads(await bounded(request,32768))
   except (ValueError,TypeError):return reply(400,{'error':'invalid_request'})
   if not isinstance(d,dict) or set(d)!={'model','text','use_rag','consent'} or d['consent'] is not True or not isinstance(d['use_rag'],bool) or not isinstance(d['model'],str) or not re.fullmatch(r'ollama:[A-Za-z0-9_./:-]{1,150}',d['model']) or not isinstance(d['text'],str) or not d['text'].strip() or len(d['text'].encode())>6000:return reply(422,{'error':'invalid_request'})
   body=json.dumps({'model':d['model'],'messages':[{'role':'user','content':d['text']}],'use_rag':d['use_rag'],'consent_cloud_rag':False,'web_search':False,'max_tokens':1024,'temperature':0.7}).encode();headers['content-type']='application/json'
  if route=='index':
   if not content_is(request,'multipart/form-data'):return reply(400,{'error':'invalid_request'})
   try:body=await bounded(request,21*1024*1024)
   except ValueError:return reply(413,{'error':'body_limit'})
   headers['content-type']=request.headers['content-type']
  if body is not None:headers['content-length']=str(len(body))
  client=client_factory(timeout=httpx.Timeout(90,connect=5),trust_env=False,follow_redirects=False)
  try:res=await client.send(client.build_request(request.method,backend+'/api/v1/'+upstream,headers=headers,content=body),stream=True)
  except (httpx.HTTPError,ValueError):await client.aclose();return reply(503,{'error':'backend_unavailable'})
  async def chunks():
   try:
    async for b in res.aiter_raw():yield b
   finally:await res.aclose();await client.aclose()
  out=cors({'Set-Cookie':cookie(cookie_value(request),renew)} if renew else None)
  if 'content-type' in res.headers:out['Content-Type']=res.headers['content-type']
  if 'content-encoding' in res.headers:out['Content-Encoding']=res.headers['content-encoding']
  return StreamingResponse(chunks(),status_code=res.status_code,headers=out)
 def preflight(request,methods):
  requested=request.headers.getlist('access-control-request-method');hdr=request.headers.getlist('access-control-request-headers')
  if len(requested)!=1 or requested[0] not in methods or len(hdr)>1 or (hdr and not {x.strip().lower() for x in hdr[0].split(',')}<={'content-type'}):return reply(403,{'error':'preflight_denied'})
  return Response(status_code=204,headers=cors({'Access-Control-Allow-Methods':requested[0], 'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'}))
 return Starlette(routes=[Route('/msb-owner/v1/session',session,methods=['POST','OPTIONS']),Route('/msb-owner/v1/{app}/{route}',proxy,methods=['GET','POST','OPTIONS'])])
