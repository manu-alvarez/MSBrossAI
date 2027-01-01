export const BASE='https://msb-public-ai.manuelalvarezdianez.workers.dev';
export const APP='jartosdto';
export const MAX_INPUT=6000;
export const STORE_KEY='jartosdto-public-history-v1';
export const bytes=(s:string)=>new TextEncoder().encode(s).length;
export type Message={id:string;role:'user'|'assistant';content:string;model?:string;createdAt:string};
export type Chat={id:string;title:string;messages:Message[];updatedAt:string};
export type Attachment={name:string;text:string};
export type WorkerStatus={enabled:true;siteKey:string;action:'msb_assist';apps:string[];models:string[];sharedRoutingConfigured?:boolean;sharedApps?:string[];sharedModels?:string[];limits:{inputBytes:number;outputTokens:number}};
export function readHistory(raw:string|null):Chat[]{
 try{const x=JSON.parse(raw||'[]');if(!Array.isArray(x))return [];return x.filter((c):c is Chat=>typeof c?.id==='string'&&typeof c.title==='string'&&typeof c.updatedAt==='string'&&Array.isArray(c.messages)&&c.messages.every((m:Message)=>typeof m?.id==='string'&&['user','assistant'].includes(m.role)&&typeof m.content==='string'&&typeof m.createdAt==='string'&&(m.model===undefined||typeof m.model==='string')));}catch{return [];}
}
/** Fail closed on damaged saved histories; never overwrite them with an empty list. */
export function readHistoryStrict(raw:string|null):Chat[]{
 if(raw===null)return [];
 let parsed:unknown;try{parsed=JSON.parse(raw)}catch{throw Error('Historial guardado no válido.');}
 if(!Array.isArray(parsed))throw Error('Historial guardado no válido.');
 const valid=readHistory(raw);if(valid.length!==parsed.length)throw Error('Historial parcialmente dañado. No se sobrescribirá.');
 return valid;
}
export function makePayload(text:string,files:Attachment[],history:Message[],withHistory:boolean,limit=MAX_INPUT){
 const query=[text.trim(),...files.map(f=>`[Documento de contexto: ${f.name.replace(/[\r\n]/g,' ')}]\n${f.text}`)].filter(Boolean).join('\n\n');
 if(!query.trim())throw Error('Escribe una consulta o adjunta un texto.');
 if(bytes(query)>limit)throw Error(`Consulta y adjuntos superan ${limit} bytes. Reduce el contenido antes de enviarlo.`);
 let result=query, included=0;
 if(withHistory){let prev='';for(const m of history.slice(-10).reverse()){
  const line=`${m.role==='user'?'Usuario':'Asistente'}: ${m.content}\n`;
  const candidate=`[Contexto de conversación anterior, sólo referencia]\n${line}${prev}\n[Consulta actual]\n${query}`;
  if(bytes(candidate)>limit)break;prev=line+prev;result=candidate;included++;
 }}
 return {query,payload:result,included};
}
export async function readAttachment(file:File):Promise<Attachment>{
 if(!/\.(txt|md|csv|json|log|xml|yaml|yml|html|js|ts|py|css)$/i.test(file.name)||file.size>MAX_INPUT)throw Error('Sólo archivos de texto de hasta 6000 bytes: TXT, MD, CSV, JSON, LOG, XML, YAML y código textual.');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)||!text.trim())throw Error('El archivo está vacío o no es texto UTF-8.');return {name:file.name.replace(/[\x00-\x1F\x7F]/g,' ').slice(0,120),text};
}
const opts:RequestInit={credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
export async function fetchStatus(fetcher:typeof fetch=fetch):Promise<WorkerStatus>{
 const r=await fetcher(`${BASE}/v1/status`,{...opts,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('No se puede comprobar la IA pública.');const j=await r.json();
 if(j?.enabled!==true||j.action!=='msb_assist'||typeof j.siteKey!=='string'||!j.siteKey||!Array.isArray(j.apps)||!j.apps.includes(APP)||!Array.isArray(j.models)||!j.models.every((x:unknown)=>typeof x==='string')||!Number.isSafeInteger(j.limits?.inputBytes)||j.limits.inputBytes<1||j.limits.inputBytes>MAX_INPUT||!Number.isSafeInteger(j.limits.outputTokens))throw Error('IA pública no disponible para JartosDTo.');return j;
}
export function verifiedGatewayModels(status:WorkerStatus):string[]{return status.sharedRoutingConfigured===true&&Array.isArray(status.sharedApps)&&status.sharedApps.includes(APP)&&Array.isArray(status.sharedModels)&&status.sharedModels.length>0&&status.sharedModels.length<=100&&status.sharedModels.every(m=>typeof m==='string'&&/^[A-Za-z0-9@._:/-]{1,160}$/.test(m))?[...new Set(status.sharedModels)]:[];}
export async function sendAssist(text:string,token:string,consent:boolean,status:WorkerStatus,fetcher:typeof fetch=fetch,sharedConsent=false){
 if(!consent||!token||!text.trim()||bytes(text)>status.limits.inputBytes||!status.enabled||!status.apps.includes(APP))throw Error('Revisa el texto, el consentimiento y la verificación humana.');
 const gatewayModels=sharedConsent===true?verifiedGatewayModels(status):[];if(sharedConsent&&!gatewayModels.length)throw Error('Gateway compartido no disponible.');
 const r=await fetcher(`${BASE}/v1/assist`,{...opts,method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),body:JSON.stringify({app:APP,task:'assist',text,consent:true,turnstileToken:token,...(sharedConsent?{sharedConsent:true}:{})})});
 const j=await r.json().catch(()=>null);if(!r.ok){const labels:Record<string,string>={model_timeout:'El modelo tardó demasiado. No se repitió la consulta.',model_capacity_unavailable:'Los modelos gratuitos están ocupados.',model_output_rejected:'La respuesta no pudo validarse.',model_upstream:'El proveedor no respondió correctamente.'};throw Error(r.status===429?'Cuota gratuita agotada. No se utilizará ningún proveedor de pago.':r.status===403?'Verificación no válida. Vuelve a verificar.':labels[j?.error]||'IA pública no disponible; no hay respuesta inventada.');}
 if(j?.ok!==true||j.app!==APP||j.task!=='assist'||typeof j.text!=='string'||!j.text.trim()||typeof j.model!=='string'||![...status.models,...gatewayModels].includes(j.model))throw Error('Respuesta inesperada del proveedor.');return {text:j.text as string,model:j.model as string};
}

/** Select an available engine before any prompt transfer. No retry after dispatch. */
export async function chooseConversationEngine({selectedModel,ownerAvailable,ownerCanChat,models,check=fetchStatus}:{selectedModel:string;ownerAvailable:boolean;ownerCanChat:boolean;models:readonly {id:string}[];check?:()=>Promise<WorkerStatus>}):Promise<{local:boolean;model:string;status:WorkerStatus|null}>{
 if(selectedModel!=='free'){
  if(!ownerAvailable||!ownerCanChat||!models.some(m=>m.id===selectedModel))throw Error('Elige un modelo conectado.');
  return {local:true,model:selectedModel,status:null};
 }
 try{return {local:false,model:'free',status:await check()};}catch(e){if(!ownerAvailable||!ownerCanChat||!models.length)throw e;return {local:true,model:models[0].id,status:null};}
}
