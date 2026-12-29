// Standalone public MSBross chat. No personal gateway, keys, or stored conversation.
export const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
export const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ALLOWED = new Set(['https://manuelalvarez.dev','https://msbross.me']);
const ACTION = 'msbross_public_chat';
const DAILY_FREE = 10000;
const encoder = new TextEncoder();
const SYSTEM = 'Eres Adele, asistente de MSBross AI. Responde en español, con claridad y utilidad. No afirmes haber ejecutado herramientas o consultado datos externos.';
const STITCH = 'Genera exclusivamente un documento HTML autosuficiente con CSS/JS incluidos. No cargues recursos externos, no envíes datos fuera, no solicites credenciales.';
const bytes = s => encoder.encode(s).length;
export function getBudget(env) {
  // Free plan hard cap is account-wide. Deployment must remain on Workers Free.
  if (env.PUBLIC_CHAT_FREE_VERIFIED !== 'true') return 0;
  if (!/^\d+$/.test(String(env.PUBLIC_CHAT_DAILY_NEURONS || ''))) return 0;
  const n = Number(env.PUBLIC_CHAT_DAILY_NEURONS);
  return Number.isSafeInteger(n) && n > 0 && n <= DAILY_FREE ? n : 0;
}
function ready(env) { return getBudget(env)>0 && typeof env?.AI?.run==='function' && typeof env?.QUOTAS?.prepare==='function' && typeof env.TURNSTILE_SECRET==='string' && env.TURNSTILE_SECRET.length>12 && typeof env.PUBLIC_TURNSTILE_SITEKEY==='string' && env.PUBLIC_TURNSTILE_SITEKEY.length>12; }
export function neuronsFor(inputTokens,outputTokens) {
  // Official price 26668 / 204805 neurons per million tokens.
  return Math.ceil((26668*inputTokens+204805*outputTokens)/1000000);
}
export function normalizeRequest(v) {
  if (!v || typeof v!=='object' || v.consent!==true || !['chat','stitch'].includes(v.mode) || typeof v.turnstileToken!=='string' || v.turnstileToken.length<1 || v.turnstileToken.length>2048 || !Array.isArray(v.messages) || v.messages.length<1 || v.messages.length>24) throw Error('Solicitud inválida.');
  const messages = v.messages.map(m=>{
    if (!m || !['user','assistant'].includes(m.role) || typeof m.content!=='string' || !m.content.trim()) throw Error('Mensajes no válidos.');
    return {role:m.role,content:m.content};
  });
  if (messages.at(-1).role!=='user') throw Error('Falta el mensaje del usuario.');
  const payload = [{role:'system',content:v.mode==='stitch'?STITCH:SYSTEM},...messages];
  const size=payload.reduce((n,m)=>n+bytes(m.content)+bytes(m.role),0);
  if(size>24000) throw Error('El contexto supera 24 KB; acorta la conversación.');
  const maxTokens = v.mode==='stitch'?2048:1024;
  // Upper bound: one token per UTF-8 byte plus template overhead; never trust a client estimate.
  const inputBound=size+1024+64*payload.length;
  return {messages:payload,maxTokens,reserve:neuronsFor(inputBound,maxTokens),token:v.turnstileToken};
}
const today=()=>new Date().toISOString().slice(0,10);
function headers(origin) {
  const h={'content-type':'application/json; charset=utf-8','cache-control':'no-store','vary':'Origin','x-content-type-options':'nosniff'};
  if(ALLOWED.has(origin)) Object.assign(h,{'access-control-allow-origin':origin,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'});
  return h;
}
function respond(code,body,origin) { return new Response(JSON.stringify(body),{status:code,headers:headers(origin)}); }
export async function reserve(env,day,needed) {
  const budget=getBudget(env);
  if(!budget || needed <= 0 || needed>budget) return false;
  const q=await env.QUOTAS.prepare('INSERT INTO public_chat_neurons (day, used) VALUES (?1,?2) ON CONFLICT(day) DO UPDATE SET used=used+excluded.used WHERE used+excluded.used<=?3 RETURNING used').bind(day,needed,budget).first();
  return Number.isFinite(q?.used);
}
export async function settle(env,day,reserved,usage) {
  const input=usage?.prompt_tokens,output=usage?.completion_tokens;
  if(!Number.isSafeInteger(input)||input<=0||!Number.isSafeInteger(output)||output<=0) return;
  const used=neuronsFor(input,output);
  if(used===reserved) return;
  // No refund based on provider errors or missing/ambiguous usage.
  await env.QUOTAS.prepare('UPDATE public_chat_neurons SET used=MAX(0, used+?2) WHERE day=?1').bind(day,used-reserved).run();
}
async function boundedBody(request,max=65536) {
  const reader=request.body?.getReader();
  if(!reader) throw Error('Sin contenido.');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let result='',size=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>max) { await reader.cancel(); throw Error('Solicitud demasiado grande.'); }
      result+=decoder.decode(value,{stream:true});
    }
    return result+decoder.decode();
  } finally { reader.releaseLock(); }
}
export async function handle(request,env,{fetcher=fetch}={}) {
  const origin=request.headers.get('origin')||'', url=new URL(request.url);
  if (request.method==='GET' && url.pathname==='/health') return respond(200,{service:'msbross-public-chat',available:ready(env),model:ready(env)?MODEL:null,plan:'workers-free',dailyNeuronBudget:ready(env)?getBudget(env):null,turnstileSitekey:ready(env)?env.PUBLIC_TURNSTILE_SITEKEY:null,verification:'configuration only; no inference'},origin);
  if (!ALLOWED.has(origin)) return respond(403,{error:'Origen no autorizado.'},origin);
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers:headers(origin)});
  if(url.pathname!=='/chat'||request.method!=='POST') return respond(404,{error:'Ruta no disponible.'},origin);
  if(!ready(env)) return respond(503,{error:'Servicio gratuito aún no verificado.'},origin);
  let normalized;
  try {
    if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')) throw Error('Se requiere JSON.');
    const length=Number(request.headers.get('content-length')||0);
    if(length>65536) throw Error('Solicitud demasiado grande.');
    const text=await boundedBody(request);
    normalized=normalizeRequest(JSON.parse(text));
  } catch(e) { return respond(400,{error:'Solicitud inválida o demasiado grande.'},origin); }
  try {
    const turnstile=await fetcher(SITEVERIFY,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:normalized.token}),redirect:'error',signal:AbortSignal.timeout(6000)});
    const checked=turnstile.ok?await turnstile.json():null;
    if(!checked?.success || checked.hostname!==new URL(origin).hostname || checked.action!==ACTION) return respond(403,{error:'Verificación no válida; vuelve a intentarlo.'},origin);
  } catch { return respond(503,{error:'No se pudo verificar la solicitud.'},origin); }
  const day=today();
  try {
    if(!await reserve(env,day,normalized.reserve)) return respond(429,{error:'Cuota gratuita agotada. No se realizará un cargo ni se cambiará de proveedor.'},origin);
  }catch{return respond(503,{error:'Control de cuota no disponible; no se ha enviado ninguna inferencia.'},origin);}
  let result;
  try {
    result=await env.AI.run(MODEL,{messages:normalized.messages,max_tokens:normalized.maxTokens,stream:false,temperature:0.4});
  }catch{
    return respond(503,{error:'Modelo gratuito no disponible. No se realizará reintento de pago.'},origin);
  }
  try { await settle(env,day,normalized.reserve,result?.usage); } catch { /* retain conservative reservation */ }
  const content=result?.response ?? result?.choices?.[0]?.message?.content;
  if(typeof content!=='string'||!content.trim()||bytes(content)>65536) return respond(502,{error:'El modelo no devolvió texto válido.'},origin);
  return respond(200,{model:MODEL,content:content.trim()},origin);
}
export default {fetch(request,env){return handle(request,env);}};
