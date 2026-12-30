import os,subprocess,tempfile,pathlib,socket,http.client,threading,time,json,shutil
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
class Mock(BaseHTTPRequestHandler):
 def do_GET(self):
  raw=json.dumps({"path":self.path,"auth":bool(self.headers.get("Authorization")),"identity":bool(self.headers.get("Tailscale-User-Login"))}).encode()
  self.send_response(200);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(raw)));self.end_headers();self.wfile.write(raw)
 def do_POST(self):self.do_GET()
 def log_message(self,*a):pass
servers=[ThreadingHTTPServer(("127.0.0.1",0),Mock) for _ in range(2)]
for s in servers:threading.Thread(target=s.serve_forever,daemon=True).start()
with socket.socket() as sock:sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
host="fixture.tailnet.ts.net:18494";owner="fixture@example.test"
with tempfile.TemporaryDirectory() as d:
 d=pathlib.Path(d);gas=d/"gas";ind=d/"industrial";gas.mkdir();ind.mkdir();(gas/"index.html").write_text("gas-original-fixture");(ind/"index.html").write_text("industrial-original-fixture")
 env={**os.environ,"OWNER_PORT":str(port),"OWNER_LOGIN":owner,"OWNER_HOST":host,"OWNER_ORIGIN":"https://"+host,"GAS_ROOT":str(gas),"INDUSTRIAL_ROOT":str(ind),"GAS_PORT":str(servers[0].server_port),"INDUSTRIAL_PORT":str(servers[1].server_port)}
 c=subprocess.Popen([os.environ.get("CADDY_BIN") or shutil.which("caddy") or "/usr/local/opt/caddy/bin/caddy","run","--config",str(pathlib.Path(__file__).with_name("owner-access.Caddyfile")),"--adapter","caddyfile"],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 def req(path,identity=owner,request_host=host,method="GET",origin=None,auth=False):
  h={"Host":request_host}
  if identity:h["Tailscale-User-Login"]=identity
  if origin:h["Origin"]=origin
  if auth:h["Authorization"]="Bearer fixture-not-real"
  a=http.client.HTTPConnection("127.0.0.1",port,timeout=3);a.request(method,path,headers=h);r=a.getresponse();b=r.read();headers=dict(r.getheaders());a.close();return r.status,b,headers
 try:
  for _ in range(30):
   try:req("/");break
   except OSError:time.sleep(.1)
  assert req("/app/gas-station/",identity=None)[0]==403
  assert req("/app/industrialpro/",identity="other@example.test")[0]==403
  assert req("/app/gas-station/",request_host="wrong.test")[0]==403
  a=req("/app/gas-station/");assert a[:2]==(200,b"gas-original-fixture"),a[:2];assert a[2]["Cache-Control"]=="no-store"
  assert req("/app/industrialpro/")[:2]==(200,b"industrial-original-fixture")
  assert req("/_gas-station/api/products",identity=None)[0]==403
  assert req("/_industrialpro/api/auth/register",method="POST",origin="https://bad.test")[0]==403
  a=req("/_gas-station/api/products",auth=True); assert a[0]==200;assert json.loads(a[1])=={"path":"/api/products","auth":True,"identity":False}
  a=req("/_industrialpro/api/auth/register",method="POST",origin="https://"+host,auth=True);assert a[0]==200;assert json.loads(a[1])=={"path":"/api/auth/register","auth":True,"identity":False}
  assert req("/_industrialpro/api/products",method="OPTIONS")[0]==405
  assert req("/app/gas-station/unknown.db")[0]==404
  assert req("/private")[0]==404
  print("PASS 12 synthetic proxy checks: anonymous and wrong identity/host/origin blocked; original static; exact API prefixes; bearer retained and identity stripped; no-store; no real backend")
 finally:
  c.terminate();c.wait(timeout=5)
  for s in servers:s.shutdown();s.server_close()
