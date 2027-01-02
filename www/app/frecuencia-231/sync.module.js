import {backup,validateBackup} from "./core.module.js";
export const emptyLocal=()=>({entries:[],anchor:"",quiet:false});
export function decodeLocal(raw){
 const parsed=JSON.parse(raw);
 const data=validateBackup(backup(parsed.entries||[],String(parsed.anchor||"")));
 if(data.entries.some(e=>e.attachments?.length))throw new Error("No se admiten adjuntos en esta versión.");
 return {entries:data.entries,anchor:data.anchor,quiet:!!parsed.quiet};
}
export function snapshot(state){return {entries:state.entries,anchor:state.anchor}}
// A conflict merge retains different versions, including both existing anchors.
// It is used only after explicit user confirmation, never automatically on a 409.
export function preserveMerge(remote,local,makeId=()=>crypto.randomUUID(),now=()=>new Date().toISOString()){
 const entries=remote.entries.map(e=>({...e,tags:[...e.tags]})),seen=new Map(entries.map(e=>[e.id,e]));
 for(const e of local.entries){
  const old=seen.get(e.id);
  if(!old){const copy={...e,tags:[...e.tags]};entries.push(copy);seen.set(copy.id,copy)}
  else if(JSON.stringify(old)!==JSON.stringify(e)){
   const existing=entries.find(x=>x.title.endsWith(" · copia")&&x.date===e.date&&x.text===e.text&&x.category===e.category&&JSON.stringify(x.tags)===JSON.stringify(e.tags)&&x.favorite===e.favorite&&x.created===e.created&&x.updated===e.updated);
   if(existing)continue;
   const copy={...e,id:makeId(),title:e.title.slice(0,151)+" · copia",tags:[...e.tags]};entries.push(copy);seen.set(copy.id,copy);
  }
 }
 if(remote.anchor&&local.anchor&&remote.anchor!==local.anchor&&!entries.some(e=>e.title==="Ancla alternativa conservada"&&e.text===local.anchor)){
  const stamp=now();entries.push({id:makeId(),date:stamp.slice(0,10),title:"Ancla alternativa conservada",text:local.anchor,category:"recuerdo",tags:["ancla","sincronización"],favorite:false,created:stamp,updated:stamp});
 }
 return {entries,anchor:remote.anchor||local.anchor||""};
}
