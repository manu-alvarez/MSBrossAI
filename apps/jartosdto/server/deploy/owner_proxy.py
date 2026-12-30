"""TLS ingress bound to the owner's Tailscale IPs; verify actual socket peer."""
import asyncio, hmac, ipaddress, json, os, subprocess
from urllib.parse import urlsplit
from pathlib import Path
import httpx
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse, RedirectResponse, StreamingResponse
from starlette.staticfiles import StaticFiles
from starlette.routing import Route, Mount

LOGIN=os.environ['JARTOS_OWNER_LOGIN']
TOKEN=os.environ['JARTOS_OWNER_PROXY_TOKEN']
ORIGIN=os.environ['JARTOS_OWNER_ORIGIN']
BACKEND=os.environ['JARTOS_OWNER_BACKEND']
STATIC=Path(os.environ['JARTOS_OWNER_STATIC'])
if len(TOKEN.encode())<32 or not LOGIN or not ORIGIN.startswith('https://') or not BACKEND.startswith('http://127.0.0.1:'):
    raise RuntimeError('Invalid private ingress configuration')
ALLOWED={('GET','owner/status'),('GET','models/'),('GET','agents/'),('GET','conversations/'),('POST','chat/completions'),('POST','documents/upload')}
TAILSCALE=os.environ.get('JARTOS_TAILSCALE_BINARY','tailscale')
HOST=urlsplit(ORIGIN).netloc.lower()
TAILNET_RANGES=(ipaddress.ip_network('100.64.0.0/10'),ipaddress.ip_network('fd7a:115c:a1e0::/48'))

def verify_peer(peer):
    try:
        address=ipaddress.ip_address(peer)
        if not any(address in net for net in TAILNET_RANGES):return False
        result=subprocess.run([TAILSCALE,'whois','--json',str(address)],capture_output=True,check=True,timeout=3)
        record=json.loads(result.stdout)
        node=record.get('Node') or {}; profile=record.get('UserProfile') or {}
        return bool(node) and not node.get('Tags') and hmac.compare_digest(str(profile.get('LoginName','')).encode(), LOGIN.encode())
    except (ValueError,TypeError,subprocess.SubprocessError,OSError):return False

class OwnerIdentityBoundary:
    # TLS bound only to tailnet IPs; proxy headers disabled, OS socket source authoritative.
    def __init__(self, app): self.app=app
    async def __call__(self,scope,receive,send):
        if scope['type']!='http': return await self.app(scope,receive,send)
        req=Request(scope,receive)
        host=req.headers.getlist('host');origins=req.headers.getlist('origin')
        if host!=[HOST] or len(origins)>1 or (origins and origins[0]!=ORIGIN) or not req.client or not await asyncio.to_thread(verify_peer,req.client.host):
            return await JSONResponse({'detail':'Acceso propietario Tailscale requerido'},403,headers={'Cache-Control':'no-store'})(scope,receive,send)
        async def send_private(message):
            if message['type']=='http.response.start':
                headers=[(k,v) for k,v in message.get('headers',[]) if k.lower() not in (b'cache-control',b'referrer-policy',b'x-content-type-options')]
                headers += [(b'cache-control',b'no-store'),(b'referrer-policy',b'no-referrer'),(b'x-content-type-options',b'nosniff')]
                message={**message,'headers':headers}
            await send(message)
        return await self.app(scope,receive,send_private)

async def home(request):return RedirectResponse('/app/jartosdto/')

async def forward(request: Request):
    method=request.method; route=request.path_params['route']
    if (method,route) not in ALLOWED:return JSONResponse({'detail':'Ruta no disponible'},404)
    if method=='POST':
        if request.headers.getlist('origin')!=[ORIGIN]:return JSONResponse({'detail':'Origen no autorizado'},403)
        try:size=int(request.headers.get('content-length','0'))
        except ValueError:size=0
        cap=21*1024*1024 if route=='documents/upload' else 512*1024
        if size<=0 or size>cap:return JSONResponse({'detail':'Carga invalida o demasiado grande'},413)
    headers={'x-jartos-owner-token':TOKEN,'x-jartos-owner-login':LOGIN}
    for key in ('origin','content-type','content-length','x-custom-api-keys'):
        val=request.headers.getlist(key)
        if len(val)>1:return JSONResponse({'detail':'Cabecera duplicada'},400)
        if val:headers[key]=val[0]
    client=httpx.AsyncClient(timeout=httpx.Timeout(90,connect=5),trust_env=False,follow_redirects=False)
    try:
        req=client.build_request(method,BACKEND+'/api/v1/'+route,headers=headers,content=request.stream() if method=='POST' else None)
        response=await client.send(req,stream=True)
    except (httpx.HTTPError,ValueError):
        await client.aclose();return JSONResponse({'detail':'Backend propietario no disponible'},503)
    async def stream():
        try:
            async for chunk in response.aiter_raw():yield chunk
        finally:
            await response.aclose();await client.aclose()
    out={}
    if 'content-type' in response.headers:out['content-type']=response.headers['content-type']
    if 'content-encoding' in response.headers:out['content-encoding']=response.headers['content-encoding']
    return StreamingResponse(stream(),status_code=response.status_code,headers=out)

inner=Starlette(routes=[Route('/',home,methods=['GET','HEAD']),Route('/_jartosdto/api/v1/{route:path}',forward,methods=['GET','POST']),Mount('/app/jartosdto',app=StaticFiles(directory=STATIC,html=True),name='owner-static')])
app=OwnerIdentityBoundary(inner)
