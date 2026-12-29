import { bytes,makePayload,type Attachment } from './chat-core.ts';
export const MAX_DOCUMENT_BYTES=20*1024*1024;
export const MAX_DOCUMENT_TEXT=512_000;
export const MAX_PDF_PAGES=120;
export type DocumentPart={label:string;text:string};
export type LocalDocument={id:string;name:string;parts:DocumentPart[];size:number};
export type DocumentHit={documentId:string;name:string;label:string;excerpt:string;score:number};
const normalize=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const checkParts=(parts:DocumentPart[])=>{
 const clean=parts.filter(p=>p.text.trim());const size=clean.reduce((n,p)=>n+bytes(p.text),0);
 if(!size)throw Error('El documento no contiene texto legible. Si es un PDF escaneado, necesita OCR; no se ha enviado nada.');
 if(size>MAX_DOCUMENT_TEXT)throw Error(`El texto supera ${MAX_DOCUMENT_TEXT.toLocaleString('es-ES')} bytes. Divide el documento para analizarlo localmente.`);
 return {parts:clean,size};
};
export async function docxXML(data:Uint8Array){
 const {unzipSync,strFromU8}=await import('fflate');
 const zip=unzipSync(data,{filter:f=>f.name==='word/document.xml'&&f.originalSize<=2*1024*1024});
 const xml=zip['word/document.xml'];if(!xml||xml.length>2*1024*1024)throw Error('DOCX sin contenido Word compatible o demasiado grande.');
 const raw=strFromU8(xml);if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('El documento contiene XML no permitido.');return raw;
}
export function docxParts(raw:string,parser:DOMParser=new DOMParser()):DocumentPart[]{
 const xml=parser.parseFromString(raw,'application/xml');if(xml.querySelector('parsererror'))throw Error('DOCX inválido.');
 const ns=['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main'];
 let paragraphs:Element[]=[];let selected='';for(const n of ns){paragraphs=Array.from(xml.getElementsByTagNameNS(n,'p'));if(paragraphs.length){selected=n;break;}}
 if(paragraphs.length>10000)throw Error('Documento con demasiados párrafos. Divide el archivo.');
 return paragraphs.map((p,i)=>({label:`Párrafo ${i+1}`,text:Array.from(p.getElementsByTagNameNS(selected,'t')).map(t=>t.textContent||'').join('')}));
}
export async function readPdfParts(data:Uint8Array):Promise<DocumentPart[]>{
 const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs');
 if(typeof window!=='undefined')pdf.GlobalWorkerOptions.workerSrc='/app/jartosdto/pdf.worker.min.mjs';
 const job=pdf.getDocument({data,disableAutoFetch:true,disableStream:true,disableFontFace:true,useWasm:false,stopAtErrors:true});
 try{const doc=await job.promise;if(doc.numPages>MAX_PDF_PAGES)throw Error(`El PDF supera ${MAX_PDF_PAGES} páginas. Divídelo para analizarlo localmente.`);const parts:DocumentPart[]=[];let size=0;
  for(let page=1;page<=doc.numPages;page++){const p=await doc.getPage(page);const content=await p.getTextContent();const text=content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('');size+=bytes(text);if(size>MAX_DOCUMENT_TEXT)throw Error('El texto PDF supera el límite local. Divide el documento.');parts.push({label:`Página ${page}`,text});p.cleanup();}return parts;
 }finally{await job.destroy();}
}
export async function readDocument(file:File):Promise<LocalDocument>{
 if(file.size>MAX_DOCUMENT_BYTES)throw Error('Documento demasiado grande (máximo 20 MB).');
 const ext=file.name.toLowerCase().split('.').pop();const data=new Uint8Array(await file.arrayBuffer());let parts:DocumentPart[];
 if(ext==='pdf')parts=await readPdfParts(data);else if(ext==='docx')parts=docxParts(await docxXML(data));else throw Error('Sólo se indexan documentos PDF y DOCX.');
 return {id:crypto.randomUUID(),name:file.name.replace(/[\r\n]/g,' '),...checkParts(parts)};
}
export function searchDocuments(docs:LocalDocument[],query:string,limit=8):DocumentHit[]{
 const terms=[...new Set(normalize(query).match(/[\p{L}\p{N}]{2,}/gu)||[])].slice(0,20);if(!terms.length)return [];
 const hits:DocumentHit[]=[];
 for(const doc of docs)for(const part of doc.parts){
  // Score by unique terms and matching windows, never semantic claims or invented facts.
  const step=1000;for(let start=0;start<part.text.length;start+=step){const window=part.text.slice(start,Math.min(part.text.length,start+1200));const normalized=normalize(window);const matched=terms.filter(t=>normalized.includes(t));if(!matched.length)continue;
   const first=Math.min(...matched.map(t=>normalized.indexOf(t)));const from=Math.max(0,first-160);const excerpt=window.slice(from,Math.min(window.length,from+700)).trim();if(!excerpt)continue;const score=matched.length*10+(normalize(query).length>=3&&normalized.includes(normalize(query))?5:0);
   hits.push({documentId:doc.id,name:doc.name,label:part.label,excerpt,score});
  }}
 const seen=new Set<string>();return hits.sort((a,b)=>b.score-a.score).filter(h=>{const key=`${h.documentId}|${h.label}|${h.excerpt}`;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,limit);
}

/** Local lexical retrieval with bounded, reviewable excerpts. No network or persistent index. */
export function suggestDocumentContext(docs:LocalDocument[],query:string,manual:Attachment[],limit:number){
 if(!Number.isSafeInteger(limit)||limit<1||limit>6000)throw Error('Presupuesto de consulta no válido.');
 const files=manual.slice(),selected:DocumentHit[]=[];
 if(!query.trim()||!docs.length)return {files,selected,omitted:0};
 const stop=new Set(['el','la','los','las','de','del','un','una','unos','unas','en','por','para','con','que','qué','como','cómo','the','and','for','with','what']);
 const terms=normalize(query).match(/[\p{L}\p{N}]{2,}/gu)||[];
 const filtered=terms.filter(t=>!stop.has(t));
 if(!filtered.length)return {files,selected,omitted:0};
 const hits=searchDocuments(docs,filtered.join(' '),12);let omitted=0;
 for(const hit of hits){const entry={name:hit.name+' · '+hit.label,text:hit.excerpt};if(files.some(f=>f.name===entry.name&&f.text===entry.text))continue;
  if(selected.length>=3||files.length>=8){omitted++;continue;}
  try{makePayload(query,[...files,entry],[],false,limit);files.push(entry);selected.push(hit);}catch{omitted++;}
 }
 return {files,selected,omitted};
}
