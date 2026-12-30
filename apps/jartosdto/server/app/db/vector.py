"""Single owner FAISS store. No access to original documents before explicit configuration."""
import asyncio
import os
import stat
import threading
from pathlib import Path


class VectorDBService:
    def __init__(self):
        self._embeddings = None
        self._text_splitter = None
        self._vector_store = None
        self._initialized = False
        self._lock = threading.RLock()
        self.index_path = None

    def _ensure_initialized(self):
        if self._initialized:
            return
        raw = os.getenv('JARTOS_OWNER_INDEX_DIR')
        if not raw or not Path(raw).is_absolute():
            raise RuntimeError('Owner index directory not set')
        root = Path(raw)
        # Do not silently use the historical index. An explicitly provisioned owner directory is required.
        if not root.is_dir() or root.is_symlink() or root.stat().st_uid != os.getuid() or stat.S_IMODE(root.stat().st_mode) & 0o077:
            raise RuntimeError('Owner directory must exist and be private (0700)')
        self.index_path = root / 'index'
        if self.index_path.is_symlink():
            raise RuntimeError('Refuse symlink index')
        if self.index_path.exists():
            for name in ('index.faiss','index.pkl'):
                item=self.index_path/name
                if item.is_symlink() or not item.is_file() or item.stat().st_uid!=os.getuid() or stat.S_IMODE(item.stat().st_mode)&0o077:
                    raise RuntimeError('Index not trusted/private')
            if os.getenv('JARTOS_TRUST_EXISTING_INDEX') != '1':
                raise RuntimeError('Explicit offline provenance review required before loading FAISS pickle')
        from langchain_community.vectorstores import FAISS
        from langchain_huggingface import HuggingFaceEmbeddings
        from langchain_text_splitters import RecursiveCharacterTextSplitter
        self._embeddings = HuggingFaceEmbeddings(model_name='all-MiniLM-L6-v2', model_kwargs={'local_files_only':True})
        self._text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap=100)
        if self.index_path.exists():
            # FAISS pickles may execute code. Only an owner-approved local index is accepted.
            self._vector_store=FAISS.load_local(str(self.index_path),self._embeddings,allow_dangerous_deserialization=True)
        self._initialized=True

    def _ingest(self, file_path):
        with self._lock:
            self._ensure_initialized()
            from langchain_community.document_loaders import PyPDFLoader
            from langchain_community.vectorstores import FAISS
            pages=[]
            for page in PyPDFLoader(file_path).lazy_load():
                if len(pages)>=300: raise ValueError('PDF exceeds 300 pages')
                pages.append(page)
            docs=self._text_splitter.split_documents(pages)
            if not docs or len(docs)>4000: raise ValueError('Empty or oversized PDF')
            if self._vector_store is None:
                self._vector_store=FAISS.from_documents(docs,self._embeddings)
            else:
                self._vector_store.add_documents(docs)
            self.index_path.mkdir(mode=0o700,exist_ok=True)
            self._vector_store.save_local(str(self.index_path))
            for name in ('index.faiss','index.pkl'):
                (self.index_path/name).chmod(0o600)
            return f'Ingestados {len(docs)} fragmentos del documento.'

    async def ingest_pdf(self,file_path):
        return await asyncio.to_thread(self._ingest,file_path)

    def _retrieve(self,query,top_k):
        with self._lock:
            self._ensure_initialized()
            if self._vector_store is None: return ''
            return '\n\n---\n\n'.join(doc.page_content for doc in self._vector_store.similarity_search(query,k=top_k))

    async def retrieve_context(self,query,top_k=3):
        return await asyncio.to_thread(self._retrieve,query,top_k)


vector_db=VectorDBService()
