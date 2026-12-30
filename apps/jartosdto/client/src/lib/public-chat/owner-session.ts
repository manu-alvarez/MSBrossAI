import {bytes,MAX_INPUT,readHistoryStrict,type Chat} from './chat-core.ts';
const BASE='https://api.msbross.me/msb-owner/v1';
const APP='jartosdto';
const opts:RequestInit={credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
const TOKEN=/^[A-Za-z0-9_-]{43}$/;
export type OwnerSession={authenticated:boolean;permissions:string[]};
export type OwnerCapabilities={owner:boolean;rag:boolean;rag_engine?:string;web_search:boolean;sandbox:boolean};
export type OwnerModel={id:string;display_name:string;provider:string};
export type OwnerAgent={id:string;name:string;description:string};
const OFF:OwnerSession={authenticated:false,permissions:[]};
async function rpc(data:Record<string,unknown>,fetcher:typeof fetch=fetch){
 const r=await fetcher(`${BASE}/session`,{...opts,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Sesión de propietario no disponible.');return r.json();
}
export function takeAssociation(loc:Pick<Location,'hash'|'pathname'|'search'|'origin'>,replace:(path:string)=>void){
 if(!loc.hash.startsWith('#pair='))return null;
 const raw=loc.hash.slice(6);replace(loc.pathname+loc.search); // strip before any network request, always
 return loc.origin==='https://msbross.me'&&TOKEN.test(raw)?raw:null;
}
export async function getOwnerSession(pair:string|null,fetcher:typeof fetch=fetch):Promise<OwnerSession>{
 if(pair){if(!TOKEN.test(pair))throw Error('Enlace de asociación no válido.');const claimed=await rpc({action:'claim',token:pair},fetcher);if(claimed.authenticated!==true)throw Error('Enlace de asociación caducado.');}
 try{const j=await rpc({action:'status',app:APP},fetcher);if(j?.authenticated===true&&Array.isArray(j.permissions)&&j.permissions.every((p:unknown)=>typeof p==='string'))return {authenticated:true,permissions:j.permissions};return OFF;}catch(e){if(pair)throw e;return OFF;}
}
let initial:Promise<OwnerSession>|undefined;
export function startOwnerSession(){if(!initial){const pair=takeAssociation(window.location,p=>window.history.replaceState(null,'',p));initial=getOwnerSession(pair);}return initial;}
export async function disconnectOwner(fetcher:typeof fetch=fetch){await rpc({action:'logout'},fetcher);initial=Promise.resolve(OFF);}
async function ownerFetch(route:string,init:RequestInit={},fetcher:typeof fetch=fetch){const r=await fetcher(`${BASE}/${APP}/${route}`,{...opts,...init,signal:AbortSignal.timeout(init.method==='POST'?90000:12000)});if(!r.ok)throw Error(r.status===401?'La sesión ha caducado.':r.status===403?'Operación no autorizada.':'Servicio local no disponible.');return r;}
export async function ownerCapabilities(fetcher:typeof fetch=fetch):Promise<OwnerCapabilities>{const j=await (await ownerFetch('status',{},fetcher)).json();if(j?.owner!==true||typeof j.rag!=='boolean'||j.web_search!==false||j.sandbox!==false)throw Error('Estado propietario no válido.');return j;}
const LOCAL_MODEL=/^ollama:[A-Za-z0-9_./:-]{1,150}$/;
export async function ownerModels(fetcher:typeof fetch=fetch):Promise<OwnerModel[]>{const j=await(await ownerFetch('models',{},fetcher)).json();if(!Array.isArray(j))throw Error('Catálogo de modelos no disponible.');return j.filter((m):m is OwnerModel=>typeof m?.id==='string'&&LOCAL_MODEL.test(m.id)&&m.provider==='ollama'&&typeof m.display_name==='string').slice(0,200);}
export async function ownerAgents(fetcher:typeof fetch=fetch):Promise<OwnerAgent[]>{const j=await(await ownerFetch('agents',{},fetcher)).json();if(!Array.isArray(j))return [];return j.filter((m):m is OwnerAgent=>typeof m?.id==='string'&&typeof m.name==='string'&&typeof m.description==='string').map(m=>({id:m.id,name:m.name,description:m.description})).slice(0,30);}
export async function indexOwnerPdf(file:File,fetcher:typeof fetch=fetch){if(!/\.pdf$/i.test(file.name)||file.size<=0||file.size>20*1024*1024)throw Error('Sólo PDF de máximo 20 MiB.');const body=new FormData();body.append('file',file);const j=await(await ownerFetch('index',{method:'POST',body},fetcher)).json();if(j?.status!=='success')throw Error('No se pudo indexar el PDF.');return typeof j.message==='string'?j.message:'PDF indexado.';}
export async function sendOwner(text:string,model:string,useRag:boolean,consent:boolean,fetcher:typeof fetch=fetch){if(!consent||!text.trim()||bytes(text)>MAX_INPUT||!LOCAL_MODEL.test(model))throw Error('Revisa el modelo, texto y consentimiento.');const r=await ownerFetch('chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,text,use_rag:useRag,consent:true})},fetcher);if(!r.body||!r.headers.get('content-type')?.includes('text/event-stream'))throw Error('Respuesta local no disponible.');let full='',pending='';const reader=r.body.getReader(),decoder=new TextDecoder();function line(raw:string){if(!raw.startsWith('data: '))return;let item;try{item=JSON.parse(raw.slice(6));}catch{throw Error('Respuesta local incompleta.');}if(item.type==='error')throw Error('El modelo local no respondió correctamente.');if(item.type==='text'&&typeof item.content==='string'){full+=item.content;if(bytes(full)>128000)throw Error('Respuesta local demasiado larga.');}}try{while(true){const {done,value}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});const lines=pending.split('\n');pending=lines.pop()||'';for(const raw of lines)line(raw.trimEnd());}pending+=decoder.decode();if(pending.trim())line(pending.trimEnd());}finally{await reader.cancel().catch(()=>{});}if(!full.trim())throw Error('No se recibió una respuesta local.');return {text:full,model};}
export const OWNER_HISTORY_KEY='jartosdto-encrypted-owner-history-v1';
const decode=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const encode=(value:Uint8Array)=>{let binary='';for(const b of value)binary+=String.fromCharCode(b);return btoa(binary);};
export async function getOwnerHistoryKey(fetcher:typeof fetch=fetch){const j=await rpc({action:'history-key',app:APP},fetcher);if(!TOKEN.test(j?.historyKey))throw Error('Clave de historial no disponible.');return crypto.subtle.importKey('raw',decode(j.historyKey),'AES-GCM',false,['encrypt','decrypt']);}
const aad=new TextEncoder().encode('jartosdto-owner-history-v1');
export async function encryptOwnerHistory(chats:Chat[],key:CryptoKey){const iv=crypto.getRandomValues(new Uint8Array(12));const data=new TextEncoder().encode(JSON.stringify(chats));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,data);return JSON.stringify({v:1,iv:encode(iv),data:encode(new Uint8Array(encrypted))});}
export async function decryptOwnerHistory(raw:string|null,key:CryptoKey){if(!raw)return [];const j=JSON.parse(raw);if(j.v!==1||typeof j.iv!=='string'||typeof j.data!=='string')throw Error('Historial cifrado inválido.');const iv=decode(j.iv);if(iv.length!==12)throw Error('Historial cifrado inválido.');const content=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad},key,decode(j.data));return readHistoryStrict(new TextDecoder().decode(content));}
