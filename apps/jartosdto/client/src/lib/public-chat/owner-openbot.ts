const base='https://api.msbross.me/msb-owner/v1/agents';
const ids=['harry','smith','deepseek','wolf'] as const;
export type AgentId=typeof ids[number];
export type Agent={id:AgentId;name:string;description:string;available:boolean;reason?:string};
const states=['queued','starting','running','waiting_for_person','completed','interrupted','cancelled','failed'] as const;
export type AgentState=typeof states[number];
export type AgentResult={receipt:string;state:AgentState;text?:string};
const isId=(v:unknown):v is AgentId=>typeof v==='string'&&ids.includes(v as AgentId);
const receiptOk=(v:unknown):v is string=>typeof v==='string'&&v.length>=1&&v.length<=256&&/^[A-Za-z0-9._:-]+$/.test(v);
const stateOk=(v:unknown):v is AgentState=>typeof v==='string'&&states.includes(v as AgentState);
const bytes=(s:string)=>new TextEncoder().encode(s).length;
export const terminal=(s:AgentState)=>['completed','interrupted','cancelled','failed'].includes(s);
export const labels:Record<AgentState,string>={queued:'En cola',starting:'Iniciando',running:'En ejecución',waiting_for_person:'Espera una acción de la persona',completed:'Completado',interrupted:'Interrumpido',cancelled:'Cancelado',failed:'Error'};
async function request(path:string,body:object|undefined,fetcher:typeof fetch){
 const r=await fetcher(base+'/'+path,{method:body?'POST':'GET',credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000),...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error(r.status===401||r.status===403?'La sesión no está autorizada para estos agentes.':r.status===429?'Servicio temporalmente ocupado. No se repitió la petición.':'OpenBot no disponible. Comprueba el estado antes de volver a enviar.');
 return await r.json();
}
export async function listAgents(fetcher:typeof fetch=fetch):Promise<Agent[]>{const j=await request('list',undefined,fetcher);if(!Array.isArray(j?.agents)||j.agents.length>4)throw Error('Catálogo de agentes no válido.');const seen=new Set<string>();return j.agents.map((a:Agent)=>{if(!isId(a?.id)||seen.has(a.id)||typeof a.name!=='string'||a.name.length>150||typeof a.description!=='string'||a.description.length>1000||typeof a.available!=='boolean'||(a.reason!==undefined&&(typeof a.reason!=='string'||a.reason.length>1000)))throw Error('Agente no válido.');seen.add(a.id);return {id:a.id,name:a.name,description:a.description,available:a.available,reason:a.reason};});}
function validate(j:unknown):AgentResult{const r=j as AgentResult;if(!receiptOk(r?.receipt)||!stateOk(r?.state)||(r.text!==undefined&&(typeof r.text!=='string'||r.text.length>200000)))throw Error('Respuesta de OpenBot no válida.');return {receipt:r.receipt,state:r.state,text:r.text};}
export async function startAgent(agent:AgentId,text:string,requestId:string,consent:boolean,fetcher:typeof fetch=fetch){if(!isId(agent)||!consent||!text.trim()||bytes(text)>6000||!receiptOk(requestId))throw Error('Selecciona el agente, escribe hasta 6000 bytes y confirma el envío.');return validate(await request('start',{agent,text,request_id:requestId,consent:true},fetcher));}
export async function getAgentResult(receipt:string,fetcher:typeof fetch=fetch){if(!receiptOk(receipt))throw Error('Recibo no válido.');const r=validate(await request('result',{receipt},fetcher));if(r.receipt!==receipt)throw Error('Recibo de ejecución inesperado.');return r;}
