"""Opt-in real local semantic smoke; generates PDF and isolated disposable index."""
import asyncio,os,tempfile,unittest,sqlite3,time,resource
from pathlib import Path
from unittest.mock import patch
from app.db import semantic_owner as m


def synthetic_pdf(dest):
 texts=['The mechanic replaces brake pads and checks engine oil during regular automobile servicing.','Garden roses need sunlight, compost and careful watering.','A baker kneads dough and bakes bread in a hot oven.']
 objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>']
 for i,t in enumerate(texts):
  stream=f'BT /F1 14 Tf 50 700 Td ({t}) Tj ET'.encode();objects.extend([f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 9 0 R >> >> /Contents {4+2*i} 0 R >>'.encode(),b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream'])
 objects.append(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
 pdf=bytearray(b'%PDF-1.4\n');offsets=[0]
 for n,obj in enumerate(objects,1):offsets.append(len(pdf));pdf+=str(n).encode()+b' 0 obj\n'+obj+b'\nendobj\n'
 xref=len(pdf);pdf+=f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode();pdf+=b''.join(f'{o:010d} 00000 n \n'.encode() for o in offsets[1:]);pdf+=f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode();dest.write_bytes(pdf)

@unittest.skipUnless(os.getenv('JARTOS_RUN_REAL_SYNTHETIC')=='1','Opt-in local model smoke only')
class RealSemantic(unittest.TestCase):
 def test_synonym_retrieval(self):
  # Override any configured production index; no real records touched.
  with tempfile.TemporaryDirectory(prefix='jartos-semantic-fixture-') as tmp:
   fixture=Path(tmp)/'synthetic.pdf';synthetic_pdf(fixture);idx=Path(tmp)/'index';idx.mkdir(mode=0o700)
   with patch.dict(os.environ,{'JARTOS_OWNER_INDEX_FORMAT':m.FORMAT,'JARTOS_OWNER_INDEX_DIR':str(idx)}):
    self.assertTrue(m.ready());index=m.SemanticOwnerIndex();start=time.monotonic();result=asyncio.run(index.ingest_pdf(str(fixture)));ingest=time.monotonic()-start;start=time.monotonic();hit=asyncio.run(index.retrieve_context('How do I maintain a vehicle?',1));elapsed=time.monotonic()-start
    self.assertIn('3 fragmentos',result);self.assertIn('automobile servicing',hit);self.assertNotIn('roses',hit);self.assertNotIn('bread',hit)
    db=idx/'owner-semantic.sqlite3';conn=sqlite3.connect(db);rows=conn.execute('SELECT embedding FROM chunks').fetchall();conn.close();self.assertEqual(len(rows),3);self.assertTrue(all(abs(sum(x*x for x in m.VEC.unpack(blob))**.5-1)<1e-5 for (blob,) in rows));self.assertEqual(db.stat().st_mode&0o777,0o600)
    print(f'Synthetic PDF 3 pages, correct semantic top hit, 384 normalized dimensions; ingest {ingest:.3f}s/query {elapsed:.3f}s, child RSS {resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss/1024**2:.1f} MiB on macOS')

if __name__=='__main__':unittest.main()
