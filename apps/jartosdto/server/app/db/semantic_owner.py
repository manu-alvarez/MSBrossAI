"""Dedicated owner ONNX/SQLite semantic index. Never deserializes or migrates FAISS."""
import asyncio,heapq,json,math,os,re,sqlite3,stat,struct,subprocess,threading
from pathlib import Path

DIM=384
VEC=struct.Struct('<384f')
FORMAT='minilm-onnx-avx2-mean-l2-v1'
MAX_CHUNKS=20000


def ready():
    if os.getenv('JARTOS_OWNER_INDEX_FORMAT')!=FORMAT:return False
    try:
        index=Path(os.environ['JARTOS_OWNER_INDEX_DIR']);py=Path(os.environ['JARTOS_EMBED_PYTHON']);model=Path(os.environ['JARTOS_EMBED_MODEL_DIR'])
        return index.is_absolute() and index.is_dir() and not index.is_symlink() and index.stat().st_uid==os.getuid() and not(stat.S_IMODE(index.stat().st_mode)&0o077) and py.is_absolute() and py.is_file() and os.access(py,os.X_OK) and model.is_absolute() and (model/'onnx/model_quint8_avx2.onnx').is_file() and (model/'tokenizer.json').is_file()
    except (OSError,KeyError):return False


def worker(payload):
    if not ready():raise RuntimeError('Owner semantic index not configured')
    executable=os.environ['JARTOS_EMBED_PYTHON']; script=Path(__file__).with_name('embedding_worker.py')
    # Pass only local runtime configuration; no provider credentials, auth tokens or inherited env secrets.
    env={'PATH':os.defpath,'HOME':str(Path.home()),'JARTOS_EMBED_MODEL_DIR':os.environ['JARTOS_EMBED_MODEL_DIR'],'HF_HUB_OFFLINE':'1','TRANSFORMERS_OFFLINE':'1','HF_HUB_DISABLE_TELEMETRY':'1','DISABLE_TELEMETRY':'1','DO_NOT_TRACK':'1','OMP_NUM_THREADS':'2','OPENBLAS_NUM_THREADS':'1','VECLIB_MAXIMUM_THREADS':'1','TOKENIZERS_PARALLELISM':'false','PYTHONNOUSERSITE':'1'}
    result=subprocess.run([executable,str(script)],input=json.dumps(payload).encode(),capture_output=True,timeout=240,env=env,check=True)
    return json.loads(result.stdout)


def pack(vector):
    if not isinstance(vector,list) or len(vector)!=DIM or any(not isinstance(v,(int,float)) or not math.isfinite(v) for v in vector):raise ValueError('Invalid embedding')
    norm=math.sqrt(sum(v*v for v in vector))
    if not .98<=norm<=1.02:raise ValueError('Non-normalized embedding')
    return VEC.pack(*(v/norm for v in vector))


def open_index():
    if not ready():raise RuntimeError('Owner semantic index unavailable')
    root=Path(os.environ['JARTOS_OWNER_INDEX_DIR']);file=root/'owner-semantic.sqlite3'
    if not file.exists():
        fd=os.open(file,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600);os.close(fd)
    meta=file.lstat()
    if not stat.S_ISREG(meta.st_mode) or meta.st_uid!=os.getuid() or stat.S_IMODE(meta.st_mode)&0o077:raise RuntimeError('Index not private')
    conn=sqlite3.connect(file,timeout=5);conn.execute('PRAGMA foreign_keys=ON')
    conn.executescript('''CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS documents(digest TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS chunks(id INTEGER PRIMARY KEY,digest TEXT NOT NULL REFERENCES documents(digest),page INTEGER NOT NULL,text TEXT NOT NULL,embedding BLOB NOT NULL CHECK(length(embedding)=1536));''')
    old=conn.execute('SELECT value FROM metadata WHERE key=\'format\'').fetchone()
    if old and old[0]!=FORMAT:conn.close();raise RuntimeError('Incompatible owner index')
    conn.execute('INSERT OR IGNORE INTO metadata VALUES (?,?)',('format',FORMAT));conn.commit();return conn


class SemanticOwnerIndex:
    def __init__(self):self.lock=threading.RLock()
    def _ingest(self,path):
        with self.lock:
            data=worker({'mode':'pdf','path':path});digest=data['digest'];chunks=data['chunks'];vectors=data['vectors']
            if not isinstance(digest,str) or not re.fullmatch('[a-f0-9]{64}',digest) or not isinstance(chunks,list) or not 1<=len(chunks)<=4000 or len(chunks)!=len(vectors):raise ValueError('Invalid worker output')
            rows=[]
            for chunk,vector in zip(chunks,vectors):
                if not isinstance(chunk,dict) or not isinstance(chunk.get('page'),int) or not 1<=chunk['page']<=300 or not isinstance(chunk.get('text'),str) or not 1<=len(chunk['text'])<=1000:raise ValueError('Invalid chunk')
                rows.append((digest,chunk['page'],chunk['text'],pack(vector)))
            conn=open_index()
            try:
                with conn:
                    if conn.execute('SELECT 1 FROM documents WHERE digest=?',(digest,)).fetchone():return 'PDF ya indexado; no se duplicaron fragmentos.'
                    if conn.execute('SELECT COUNT(*) FROM chunks').fetchone()[0]+len(rows)>MAX_CHUNKS:raise ValueError('Owner index capacity reached')
                    conn.execute('INSERT INTO documents VALUES (?)',(digest,));conn.executemany('INSERT INTO chunks(digest,page,text,embedding) VALUES (?,?,?,?)',rows)
                return f'Ingestados {len(rows)} fragmentos semánticos del PDF.'
            finally:conn.close()
    async def ingest_pdf(self,path):return await asyncio.to_thread(self._ingest,path)
    def _retrieve(self,query,top_k):
        with self.lock:
            conn=open_index()
            try:
                if not conn.execute('SELECT 1 FROM chunks LIMIT 1').fetchone():return ''
                vectors=worker({'mode':'embed','texts':[query]})['vectors'];q=VEC.unpack(pack(vectors[0])); ranking=[]
                for cid,page,blob in conn.execute('SELECT id,page,embedding FROM chunks'):
                    score=sum(a*b for a,b in zip(q,VEC.unpack(blob)))
                    item=(score,cid,page)
                    if len(ranking)<min(10,max(1,top_k)):heapq.heappush(ranking,item)
                    elif item>ranking[0]:heapq.heapreplace(ranking,item)
                result=[]
                for score,cid,page in sorted(ranking,reverse=True):
                    text=conn.execute('SELECT text FROM chunks WHERE id=?',(cid,)).fetchone()[0]
                    result.append(f'[PDF propietario · página {page}]\n{text}')
                return '\n\n---\n\n'.join(result)
            finally:conn.close()
    async def retrieve_context(self,query,top_k=3):return await asyncio.to_thread(self._retrieve,query,top_k)


vector_db=SemanticOwnerIndex()
