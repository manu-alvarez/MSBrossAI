"""Synthetic HTTP tests. No real index, embeddings, docs, provider, or secrets."""
import os, json, secrets, tempfile, unittest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from app.main import app
from app.api import router
from app.db.semantic_owner import vector_db

class TestOwner(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory(); from pathlib import Path; model=Path(self.tmp.name)/'synthetic-model'; (model/'onnx').mkdir(parents=True); (model/'tokenizer.json').touch(); (model/'onnx/model_quint8_avx2.onnx').touch(); self.token=secrets.token_urlsafe(48); self.origin='https://owner.example.invalid';self.headers={'X-Jartos-Owner-Token':self.token,'X-Jartos-Owner-Login':'synthetic-owner@example.invalid','Origin':self.origin};self.env=patch.dict(os.environ,{'JARTOS_OWNER_PROXY_TOKEN':self.token,'JARTOS_OWNER_LOGIN':self.headers['X-Jartos-Owner-Login'],'JARTOS_OWNER_ORIGIN':self.origin,'JARTOS_OWNER_INDEX_DIR':self.tmp.name,'JARTOS_OWNER_INDEX_FORMAT':'minilm-onnx-avx2-mean-l2-v1','JARTOS_EMBED_MODEL_DIR':str(model),'JARTOS_EMBED_PYTHON':os.path.abspath(os.sys.executable),'JARTOS_LOCAL_BASES':'["http://127.0.0.1:8123"]'});self.env.start();self.client=TestClient(app,client=('127.0.0.1',99));self.chat={'model':'ollama:fixture','messages':[{'role':'user','content':'Synthetic question'}]};self.mkeys={**self.headers,'x-custom-api-keys':json.dumps({'ollama':'http://127.0.0.1:8123'})}
 def tearDown(self): self.client.close();self.env.stop();self.tmp.cleanup()
 def test_no_access_by_default(self):
  self.assertEqual(self.client.get('/health').status_code,200)
  for path in ['/models/','/agents/','/conversations/','/owner/status']: self.assertEqual(self.client.get('/api/v1'+path).status_code,403)
  with patch.dict(os.environ,{'JARTOS_OWNER_PROXY_TOKEN':''}): self.assertEqual(self.client.get('/api/v1/owner/status',headers=self.headers).status_code,503)
 def test_owner_identity_and_origin(self):
  self.assertEqual(self.client.get('/api/v1/owner/status',headers=self.headers).json()['owner'],True)
  self.assertEqual(self.client.get('/api/v1/agents/',headers={**self.headers,'X-Jartos-Owner-Login':'another@example.invalid'}).status_code,403)
  self.assertEqual(self.client.post('/api/v1/chat/completions',json=self.chat,headers={**self.mkeys,'Origin':'https://public.example.invalid'}).status_code,403)
  with TestClient(app,client=('100.64.1.1',99)) as remote: self.assertEqual(remote.get('/api/v1/owner/status',headers=self.headers).status_code,403)
 def test_missing_rag_consent_and_web(self):
  with patch.object(vector_db,'retrieve_context',new_callable=AsyncMock) as retrieve:
   data={'model':'openai:fixture','messages':self.chat['messages'],'use_rag':True}
   hdr={**self.headers,'x-custom-api-keys':json.dumps({'openai':'synthetic'})}
   self.assertEqual(self.client.post('/api/v1/chat/completions',json=data,headers=hdr).status_code,403)
   self.assertEqual(self.client.post('/api/v1/chat/completions',json={**self.chat,'web_search':True},headers=self.mkeys).status_code,501)
   retrieve.assert_not_awaited()
 def test_no_rag_default_and_local_opt_in(self):
  called=[]
  async def fake_stream(model,messages,key,base,temperature,max_tokens):
   called.append((model,messages,base));yield 'data: {"type":"text","content":"synthetic response"}\n\n'
  with patch.object(router,'_stream_openai_compatible',fake_stream),patch.object(vector_db,'retrieve_context',new_callable=AsyncMock,return_value='synthetic local context') as retrieve:
   self.assertEqual(self.client.post('/api/v1/chat/completions',json=self.chat,headers=self.mkeys).status_code,200);retrieve.assert_not_awaited();self.assertNotIn('synthetic local context',str(called))
   self.assertEqual(self.client.post('/api/v1/chat/completions',json={**self.chat,'use_rag':True},headers=self.mkeys).status_code,200); retrieve.assert_awaited_once();self.assertIn('synthetic local context',str(called))
 def test_custom_destinations_denied(self):
  with patch.object(vector_db,'retrieve_context',new_callable=AsyncMock) as retrieve,patch.object(router,'_stream_openai_compatible',side_effect=AssertionError('No provider call')):
   got=self.client.post('/api/v1/chat/completions',json={**self.chat,'use_rag':True},headers={**self.headers,'x-custom-api-keys':json.dumps({'ollama':'http://untrusted.invalid'})})
   self.assertIn('No API Key',got.text);retrieve.assert_not_awaited()
 def test_upload_pdf_guard_and_mock_ingest(self):
  with patch.object(vector_db,'ingest_pdf',new_callable=AsyncMock,return_value='Synthetic indexed') as ingest:
   self.assertEqual(self.client.post('/api/v1/documents/upload',files={'file':('fixture.pdf',b'notpdf','application/pdf')},headers=self.headers).status_code,400);ingest.assert_not_awaited()
   r=self.client.post('/api/v1/documents/upload',files={'file':('../fixture.pdf',b'%PDF-1.4\nsynthetic','application/pdf')},headers=self.headers);self.assertEqual(r.status_code,200);ingest.assert_awaited_once();self.assertEqual(r.json()['file'],'fixture.pdf');self.assertFalse(os.path.exists(ingest.call_args.args[0]))
 def test_private_status_and_no_fake_tools(self):
  d=self.client.get('/api/v1/owner/status',headers=self.headers).json();self.assertFalse(d['web_search']);self.assertFalse(d['sandbox']);self.assertEqual(d['conversations'],'browser-local');self.assertEqual(self.client.get('/api/v1/conversations/',headers=self.headers).json(),[]);self.assertEqual(self.client.get('/api/v1/agents/',headers=self.headers).json()[0]['tools'],['rag'])
if __name__=='__main__':unittest.main()
