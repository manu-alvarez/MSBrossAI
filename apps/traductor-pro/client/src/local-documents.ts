export async function extractLocalText(file:File):Promise<string>{
 if(file.size>20*1024*1024)throw Error('El archivo es demasiado grande para extraerlo en este navegador (20 MB).');
 const ext=file.name.toLowerCase().split('.').pop();
 if(ext==='txt')return file.text();
 if(ext==='docx'){
  const {unzipSync,strFromU8}=await import('fflate');
  const zip=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name==='word/document.xml'&&f.originalSize<=10*1024*1024});
  if(!zip['word/document.xml'])throw Error('El documento Word no contiene texto legible.');
  const xml=new DOMParser().parseFromString(strFromU8(zip['word/document.xml']),'application/xml');
  if(xml.querySelector('parsererror'))throw Error('Documento Word inválido.');
  const namespace='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  return Array.from(xml.getElementsByTagNameNS(namespace,'p')).map(p=>Array.from(p.getElementsByTagNameNS(namespace,'t')).map(t=>t.textContent||'').join('')).join('\n');
 }
 if(ext==='pdf'){
  const pdf=await import('pdfjs-dist');const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');pdf.GlobalWorkerOptions.workerSrc=worker.default;
  const job=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  const doc=await job.promise;try{const pages:string[]=[];for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);const content=await page.getTextContent();pages.push(content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join(''));}return pages.join('\n\n');}finally{await job.destroy();}
 }
 throw Error('Formato no compatible. Usa PDF, DOCX o TXT.');
}
