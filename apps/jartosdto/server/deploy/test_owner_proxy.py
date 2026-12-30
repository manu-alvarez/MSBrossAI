"""Synthetic proxy tests only. No real tailnet, data, models or credentials."""
import json,os,secrets,tempfile,unittest,subprocess
from pathlib import Path
from unittest.mock import patch
import httpx
from starlette.testclient import TestClient

TMP=tempfile.TemporaryDirectory();Path(TMP.name,'index.html').write_text('<html>synthetic</html>')
TOKEN=secrets.token_urlsafe(48); LOGIN='owner@example.invalid'; HOST='owner.example.invalid:18493'; ORIGIN='https://'+HOST
with patch.dict(os.environ,{'JARTOS_OWNER_LOGIN':LOGIN,'JARTOS_OWNER_PROXY_TOKEN':TOKEN,'JARTOS_OWNER_ORIGIN':ORIGIN,'JARTOS_OWNER_BACKEND':'http://127.0.0.1:18110','JARTOS_OWNER_STATIC':TMP.name}):
 import owner_proxy as p

class ProxyTests(unittest.TestCase):
 def who(self,login=LOGIN,tags=None):
  return subprocess.CompletedProcess(args=[],returncode=0,stdout=json.dumps({'Node':{'ID':'synth','Tags':tags or []},'UserProfile':{'LoginName':login}}).encode())
 def test_peer(self):
  with patch.object(p.subprocess,'run',return_value=self.who()) as run:
   self.assertTrue(p.verify_peer('100.100.2.99'));self.assertFalse(p.verify_peer('192.168.0.1'));self.assertEqual(run.call_count,1)
  for rec in (self.who('outsider@example.invalid'),self.who(tags=['tag:server'])):
   with patch.object(p.subprocess,'run',return_value=rec):self.assertFalse(p.verify_peer('100.100.2.99'))
  with patch.object(p.subprocess,'run',side_effect=subprocess.TimeoutExpired('whois',3)):self.assertFalse(p.verify_peer('100.100.2.99'))
 def test_header_spoof_cannot_auth(self):
  with TestClient(p.app,base_url=ORIGIN,client=('192.168.0.1',99)) as c:
   r=c.get('/app/jartosdto/',headers={'Tailscale-User-Login':LOGIN,'X-Jartos-Owner-Token':TOKEN,'X-Forwarded-For':'100.100.2.99'});self.assertEqual(r.status_code,403)
 def test_host_origin_and_static(self):
  with patch.object(p,'verify_peer',return_value=True), TestClient(p.app,base_url=ORIGIN,client=('100.100.2.99',99)) as c:
   self.assertEqual(c.get('/app/jartosdto/').status_code,200);self.assertEqual(c.get('/app/jartosdto/',headers={'Host':'bad.invalid'}).status_code,403);self.assertEqual(c.get('/app/jartosdto/',headers={'Origin':'https://bad.invalid'}).status_code,403)
 def test_backend_forward_exact_capability(self):
  original=httpx.AsyncClient; seen=[]
  class Body(httpx.AsyncByteStream):
   async def __aiter__(self):yield b'{"owner":true,"rag":false}'
  def fake(req):
   seen.append(req);return httpx.Response(200,headers={'content-type':'application/json'},stream=Body())
  with patch.object(p,'verify_peer',return_value=True),patch.object(p.httpx,'AsyncClient',side_effect=lambda **kw:original(transport=httpx.MockTransport(fake),**kw)),TestClient(p.app,base_url=ORIGIN,client=('100.100.2.99',99)) as c:
   r=c.get('/_jartosdto/api/v1/owner/status',headers={'X-Jartos-Owner-Token':'forged','X-Jartos-Owner-Login':'forged','X-Forwarded-For':'192.168.0.1'});self.assertEqual(r.json()['owner'],True); req=seen[0];self.assertEqual(req.headers['x-jartos-owner-token'],TOKEN);self.assertEqual(req.headers['x-jartos-owner-login'],LOGIN);self.assertNotIn('x-forwarded-for',req.headers);self.assertEqual(str(req.url),'http://127.0.0.1:18110/api/v1/owner/status');self.assertEqual(c.post('/_jartosdto/api/v1/chat/completions',json={}).status_code,403);self.assertEqual(c.post('/_jartosdto/api/v1/sandbox/execute',json={},headers={'Origin':ORIGIN}).status_code,404);self.assertEqual(len(seen),1)
if __name__=='__main__':unittest.main();TMP.cleanup()
