"""One-shot local MiniLM ONNX embeddings. No network, no model download, no PyTorch."""
import hashlib,json,os,sys
from pathlib import Path

MODEL_FILE='onnx/model_quint8_avx2.onnx'
MODEL_SHA256='b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21'
TOKENIZER_SHA256='be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037'
DIM=384
BATCH=8
MAX_CHUNKS=4000
MAX_TEXT=4_000_000


def load_model(model_dir):
    import numpy as np
    import onnxruntime as ort
    from tokenizers import Tokenizer
    root=Path(model_dir); model=root/MODEL_FILE; tokenizer=root/'tokenizer.json'
    if not root.is_absolute() or not model.is_file() or not tokenizer.is_file():raise RuntimeError('Cached local model unavailable')
    for path,expected in ((model,MODEL_SHA256),(tokenizer,TOKENIZER_SHA256)):
        with path.open('rb') as stream:
            if hashlib.file_digest(stream,'sha256').hexdigest()!=expected:raise RuntimeError('Cached artifact checksum mismatch')
    ort.disable_telemetry_events()
    tok=Tokenizer.from_file(str(tokenizer)); tok.enable_truncation(max_length=256); tok.enable_padding(pad_id=0,pad_token='[PAD]')
    opts=ort.SessionOptions();opts.intra_op_num_threads=2;opts.inter_op_num_threads=1;opts.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL;opts.graph_optimization_level=ort.GraphOptimizationLevel.ORT_ENABLE_EXTENDED
    session=ort.InferenceSession(str(model),sess_options=opts,providers=['CPUExecutionProvider'])
    if session.get_providers()!=['CPUExecutionProvider']:raise RuntimeError('CPU provider required')
    return np,tok,session


def embed(items, model_dir):
    if not isinstance(items,list) or not items or len(items)>MAX_CHUNKS or any(not isinstance(x,str) or not x.strip() or len(x)>32000 for x in items) or sum(map(len,items))>MAX_TEXT:raise ValueError('Embedding input limit')
    np,tok,session=load_model(model_dir); result=[]
    for i in range(0,len(items),BATCH):
        enc=tok.encode_batch(items[i:i+BATCH]); ids=np.array([e.ids for e in enc],dtype=np.int64); mask=np.array([e.attention_mask for e in enc],dtype=np.int64); types=np.array([e.type_ids for e in enc],dtype=np.int64)
        candidates={'input_ids':ids,'attention_mask':mask,'token_type_ids':types};inputs={}
        for inp in session.get_inputs():
            if inp.name not in candidates:raise RuntimeError('Unexpected model inputs')
            inputs[inp.name]=candidates[inp.name].astype(np.int32 if inp.type=='tensor(int32)' else np.int64,copy=False)
        outputs=session.run(None,inputs)
        hidden=next((x for x in outputs if getattr(x,'ndim',0)==3 and x.shape[-1]==DIM),None)
        if hidden is None or hidden.shape[:2]!=mask.shape:raise RuntimeError('Unexpected model output; original mean pooling required')
        m=mask[:,:,None].astype(np.float32); pooled=(hidden.astype(np.float32)*m).sum(axis=1)/np.clip(m.sum(axis=1),1,None)
        norms=np.linalg.norm(pooled,axis=1,keepdims=True)
        if not np.all(np.isfinite(pooled)) or np.any(norms<=0):raise RuntimeError('Invalid embedding')
        vec=(pooled/norms).astype(np.float32)
        result.extend(vec.tolist())
    return result


def chunks_from_pdf(path):
    from pypdf import PdfReader
    p=Path(path)
    if not p.is_file() or p.stat().st_size>20*1024*1024:raise ValueError('PDF limit')
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(65536),b''):h.update(block)
    reader=PdfReader(str(p),strict=True)
    if reader.is_encrypted or len(reader.pages)>300:raise ValueError('Encrypted or oversized PDF')
    chunks=[]; total=0
    for n,page in enumerate(reader.pages,1):
        text=(page.extract_text() or '').strip();total+=len(text)
        if total>MAX_TEXT:raise ValueError('Extracted text limit')
        for start in range(0,len(text),900):
            part=text[start:start+1000].strip()
            if part: chunks.append({'page':n,'text':part})
            if len(chunks)>MAX_CHUNKS:raise ValueError('Chunk limit')
    if not chunks:raise ValueError('No extractable text')
    return h.hexdigest(),chunks


def main():
    data=json.load(sys.stdin);mode=data.get('mode');root=os.environ['JARTOS_EMBED_MODEL_DIR']
    if mode=='embed': return {'vectors':embed(data['texts'],root)}
    if mode=='pdf':
        digest,chunks=chunks_from_pdf(data['path']);vectors=embed([c['text'] for c in chunks],root)
        return {'digest':digest,'chunks':chunks,'vectors':vectors}
    raise ValueError('Unknown mode')

if __name__=='__main__':
    try:print(json.dumps(main(),separators=(',',':'),allow_nan=False))
    except Exception:
        # Do not log extracted text, PDF path or user content.
        sys.exit(1)
