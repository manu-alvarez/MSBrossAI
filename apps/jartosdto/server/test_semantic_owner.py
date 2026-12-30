"""Synthetic index and worker protocol tests. No inference, historical files or network."""
import asyncio,hashlib,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from app.db import semantic_owner as m


def basis(i):
 return [1.0 if n==i else 0.0 for n in range(m.DIM)]

class TestSemanticOwner(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.idx=self.root/'owner';self.idx.mkdir(mode=0o700);self.model=self.root/'model';(self.model/'onnx').mkdir(parents=True);(self.model/'tokenizer.json').touch();(self.model/'onnx/model_quint8_avx2.onnx').touch();self.env=patch.dict(os.environ,{'JARTOS_OWNER_INDEX_DIR':str(self.idx),'JARTOS_OWNER_INDEX_FORMAT':m.FORMAT,'JARTOS_EMBED_PYTHON':os.path.abspath(os.sys.executable),'JARTOS_EMBED_MODEL_DIR':str(self.model)});self.env.start();self.index=m.SemanticOwnerIndex();self.digest=hashlib.sha256(b'synthetic PDF').hexdigest();self.data={'digest':self.digest,'chunks':[{'page':1,'text':'synthetic engine service'},{'page':2,'text':'synthetic flowering roses'}],'vectors':[basis(0),basis(1)]}
 def tearDown(self):self.env.stop();self.tmp.cleanup()
 def test_no_index_if_unconfigured(self):
  with patch.dict(os.environ,{'JARTOS_OWNER_INDEX_FORMAT':''}):self.assertFalse(m.ready());self.assertRaises(RuntimeError,m.open_index)
  self.assertEqual(list(self.idx.iterdir()),[])
 def test_retrieval_and_dedup(self):
  with patch.object(m,'worker',return_value=self.data) as worker:
   self.assertIn('2 fragmentos',asyncio.run(self.index.ingest_pdf('synthetic.pdf')));self.assertEqual(worker.call_count,1);self.assertIn('ya indexado',asyncio.run(self.index.ingest_pdf('synthetic.pdf')))
  with patch.object(m,'worker',return_value={'vectors':[basis(0)]}) as worker:
   hit=asyncio.run(self.index.retrieve_context('vehicle maintenance',top_k=1));self.assertIn('engine service',hit);self.assertNotIn('roses',hit);self.assertEqual(worker.call_args.args[0],{'mode':'embed','texts':['vehicle maintenance']})
  self.assertEqual((self.idx/'owner-semantic.sqlite3').stat().st_mode&0o777,0o600)
 def test_corrupt_worker_no_partial_records(self):
  bad={**self.data,'vectors':[basis(0),[float('nan')]*m.DIM]}
  with patch.object(m,'worker',return_value=bad):self.assertRaises(ValueError,self.index._ingest,'fixture.pdf')
  self.assertEqual(list(self.idx.iterdir()),[])
 def test_empty_retrieval_no_inference(self):
  with patch.object(m,'worker',side_effect=AssertionError('no embedding')):self.assertEqual(asyncio.run(self.index.retrieve_context('empty')), '')
 def test_refuse_symlink_and_public_directory(self):
  (self.idx/'owner-semantic.sqlite3').symlink_to(self.root/'not-owner')
  self.assertRaises((RuntimeError,OSError),m.open_index)
  self.idx.chmod(0o755);self.assertFalse(m.ready());self.assertRaises(RuntimeError,m.open_index)

if __name__=='__main__':unittest.main()
