import pathlib,re,hashlib,subprocess,json,zipfile,argparse
parser=argparse.ArgumentParser(description='Build isolated Nominalia module compatibility overlay from v19 originals');parser.add_argument('stage',type=pathlib.Path,help='directory containing release/ and catalogo.json');parser.add_argument('personal_client',type=pathlib.Path,help='exact public MSB apps/personal-ai/client.mjs');args=parser.parse_args();base=args.stage.resolve();src=base/'release';out=base/'mime-overlay';out.mkdir(exist_ok=True)
# Preserve original source bytes in the original repo; create browser-compatible build modules.
app=src/'app'
# Existing UIEP source uses this sibling module. Copy its exact public client only (no secrets or session data).
ref=args.personal_client;data=ref.read_bytes();sha=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest();assert sha=='5503fc300413f8fa8c8f2575925b655a19ed2ded';(app/'personal-ai/client.mjs').write_bytes(data)
modules=set(p for p in app.rglob('*.mjs') if 'tools' not in p.parts and 'tests' not in p.parts and not p.name.endswith('.test.mjs') and p.name!='test-local.mjs')
# Match only quoted references to existing local modules. No modification of generated code strings, external CDN paths or docs.
pat=re.compile(r'(?P<q>["\'`])(?P<ref>(?:\.{1,2}/)?[\w./-]+\.mjs)(?P<query>\?[^"\'`\s]*)?(?P=q)')
def rewrite(p,t):
 def sub(m):
  ref=m['ref']; candidate=(p.parent/ref).resolve()
  if candidate not in modules:return m[0]
  return m['q']+ref[:-4]+'.module.js'+(m['query'] or '')+m['q']
 x=pat.sub(sub,t)
 # onnxruntime's bundled loader resolves this known local filename dynamically.
 if p.name=='transformers.min.js':x=x.replace('ort-wasm-simd-threaded.jsep.mjs','ort-wasm-simd-threaded.jsep.module.js')
 if p.name=='sw.js' and p.parent.name=='multi-agent-orchestrator':x=x.replace("'orchestrator-v1.2.0'","'orchestrator-v1.2.0-nominalia-1'")
 return x
changes=[]
for p in app.rglob('*'):
 if not p.is_file() or p.suffix not in ('.html','.js','.mjs') or 'tools' in p.parts or 'tests' in p.parts or p.name.endswith('.test.mjs') or p.name=='test-local.mjs':continue
 text=p.read_text();new=rewrite(p,text)
 if p in modules: dest=out/(str(p.relative_to(src))[:-4]+'.module.js')
 elif new!=text: dest=out/p.relative_to(src)
 else:continue
 dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(new);changes.append((str(p.relative_to(src)),str(dest.relative_to(out)),hashlib.sha256(dest.read_bytes()).hexdigest()))
# Version catalog to identify the adaptation, preserve links and explain the original code stays intact.
d=json.loads((src/'catalogo.json').read_text());d['version']='2026.12.29.19.1'
for i in d['items']:
 if i['name'] in ['Agent Forge','AI Agent Builder PRO','Multi-Agent Orchestrator','Omnidev OS / MPO','UIEP']:
  i['version']='MSB ed6a9c1e · build Nominalia 19.1';i['verification']+=' Adaptación de extensión de módulos a .module.js para compatibilidad MIME de Nginx; código y Pages originales intactos.'
(out/'catalogo.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
# Copy personal client through module.js only; never publish credentials or session content; redirect remains unchanged.
files=[p for p in out.rglob('*') if p.is_file()]
with zipfile.ZipFile(base/'nominalia-v19.1-mime.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(files,key=lambda p:(0 if p.suffix in ('.js','.mjs') else 1 if p.name!='catalogo.json' else 2,str(p))):z.write(p,str(p.relative_to(out)))
(base/'mime-overlay-manifest.json').write_text(json.dumps({str(p.relative_to(out)):hashlib.sha256(p.read_bytes()).hexdigest() for p in files},indent=2));(base/'mime-changes.json').write_text(json.dumps(changes,indent=2))
print('modules',len(modules),'overlay files',len(files),'zip size',(base/'nominalia-v19.1-mime.zip').stat().st_size)
for a,b,h in changes:print(a,'->',b)
# Every modified module parses as JS module; app.js existing ES module also parse.
for p in out.rglob('*.js'):
 r=subprocess.run(['node','--input-type=module','--check'],input=p.read_bytes(),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE);assert r.returncode==0,(p,r.stderr[:300])
print('JS syntax OK')
