export const KEY='industrialpro:workspace:v1';
export const LEGACY_KEY='msbross:industrialpro-public:v1';
const MAX=2_000_000;
const own=(x)=>x&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max=300)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const date=x=>typeof x==='string'&&x.length<=50&&Number.isFinite(Date.parse(x));
const int=x=>Number.isSafeInteger(x)&&x>0;
const val=(x,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max;
const bit=x=>x===true||x===false||x===0||x===1;
const fail=()=>{throw Error('Copia de IndustrialPro no válida. No se han modificado los registros.')};
export function parseBackup(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX)throw Error('Copia demasiado grande (máximo 2 MB).');
 let s;try{s=JSON.parse(raw)}catch{fail()}
 if(s?.format==='industrialpro-local-v1')s=s.data;
 if(!own(s)||!Array.isArray(s.products)||!Array.isArray(s.operations)||s.products.length>1000||s.operations.length>1000)fail();
 const ids=new Set(),take=x=>{if(!own(x)||!int(x.id)||ids.has(x.id)||ids.size>=20000)fail();ids.add(x.id);return x.id};
 const products=s.products.map(x=>{const id=take(x);if(!text(x.name))fail();return {id,name:x.name,category:text(x.category)?x.category:'Sin categoría',color:/^#[0-9a-f]{6}$/i.test(x.color)?x.color:'#3b82f6',...(text(x.code)?{code:x.code}:{})}});
 const pid=new Set(products.map(x=>x.id));
 const arr=(x,k)=>{if(!Array.isArray(x[k])||x[k].length>1000)fail();return x[k]};
 const operations=s.operations.map(x=>{
  const id=take(x);if(!text(x.name)||!pid.has(x.product_id)||!['running','completed','pending','stopped','paused','planned'].includes(x.status)||!date(x.created_at))fail();
  if(x.start_time!=null&&!date(x.start_time)||x.end_time!=null&&!date(x.end_time))fail();
  const timers=arr(x,'timers').map(t=>{const id=take(t);if(!text(t.name)||!val(t.duration_seconds,2592000)||t.duration_seconds<1||!val(t.elapsed_seconds??0,t.duration_seconds)||!bit(t.is_running??0))fail();const last=t.last_tick??t.started_at??null;if(last!==null&&!date(last)||t.is_running&&!last)fail();return {id,name:t.name,duration_seconds:t.duration_seconds,elapsed_seconds:t.elapsed_seconds??0,is_running:t.is_running?1:0,last_tick:last}});
  const valves=arr(x,'valves').map(t=>{const id=take(t);if(!text(t.name)||!['open','closed','maintenance'].includes(t.status))fail();return {id,name:t.name,status:t.status}});
  const pumps=arr(x,'pumps').map(t=>{const id=take(t);if(!text(t.name)||!['running','stopped','maintenance'].includes(t.status))fail();return {id,name:t.name,status:t.status,rpm:0}});
  const checklists=arr(x,'checklists').map(t=>{const id=take(t);if(!text(t.text)||!bit(t.checked??0))fail();return {id,text:t.text,checked:t.checked?1:0,...(text(t.category)?{category:t.category}:{})}});
  return {id,name:x.name,product_id:x.product_id,status:x.status,created_at:x.created_at,start_time:x.start_time??x.created_at,end_time:x.end_time??null,timers,valves,pumps,checklists};
 });
 const next=Math.max(0,...ids)+1;if(!int(next))fail();
 return {products,operations,next:Math.max(next,int(s.next)?s.next:next)};
}
export function exportBackup(storage){
 const raw=storage.getItem(KEY);const data=raw===null?{products:[],operations:[],next:1}:parseBackup(raw);
 return JSON.stringify({format:'industrialpro-local-v1',data},null,2);
}
export function installBackup(storage,raw){
 const next=parseBackup(raw); const previous=storage.getItem(KEY);
 // Prior state is preserved before any write, even if unreadable. Separate previous-copy slot.
 if(previous!==null)storage.setItem(KEY+':previous',previous);
 storage.setItem(KEY,JSON.stringify(next));return next;
}
export function recoverLegacy(storage){const raw=storage.getItem(LEGACY_KEY);if(raw===null)throw Error('No hay copia anterior en este navegador.');return raw}
