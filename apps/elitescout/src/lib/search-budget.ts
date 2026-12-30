import { mkdirSync, readFileSync, writeFileSync, renameSync, rmdirSync, existsSync } from "node:fs";
import path from "node:path";
// Lock and atomic rename: global cap shared across processes on the same persistent VPS disk.
// Missing/corrupt state or stale lock fails closed. Never auto-reset via missing file.
export function reserveCredits(dir:string, credits:number, now=new Date(),mode:"keyless-light"|"keyed-free"|"disabled"="keyed-free"):boolean {
  if(mode==="disabled")return false;
  if(!path.isAbsolute(dir)||!Number.isInteger(credits)||credits<1||credits>2)return false;
  const lock=path.join(dir,"reservation.lock"), file=path.join(dir,"usage.json");
  try{mkdirSync(lock,{mode:0o700});}catch{return false;}
  try{
    if(existsSync(path.join(dir,"blocked")))return false;
    const previous=JSON.parse(readFileSync(file,"utf8"));
    if(previous.version!==1||typeof previous.day!=="string"||typeof previous.month!=="string"||!Number.isSafeInteger(previous.daily)||!Number.isSafeInteger(previous.monthly)||previous.daily<0||previous.monthly<0)return false;
    const day=now.toISOString().slice(0,10), month=day.slice(0,7);
    if(previous.day>day||previous.month>month)return false;
    const daily=(previous.day===day?previous.daily:0)+credits, monthly=(previous.month===month?previous.monthly:0)+credits;
    if((mode==="keyless-light"&&daily>2)||monthly>(mode==="keyless-light"?10:1000))return false;
    if(mode==="keyed-free"&&Number.isFinite(previous.lastRequestMs)&&now.getTime()-previous.lastRequestMs<600)return false;
    const tmp=path.join(lock,"usage.json");
    writeFileSync(tmp,JSON.stringify({version:1,day,month,daily,monthly,lastRequestMs:now.getTime()}),{mode:0o600,flag:"wx"});
    renameSync(tmp,file);
    return true;
  }catch{return false;}
  finally{try{rmdirSync(lock);}catch{/* stale lock -> fail closed */}}
}

// Unknown upstream billing contract: stop until owner reviews evidence; no query data saved.
export function blockBudget(dir:string){
  try{writeFileSync(path.join(dir,"blocked"),"Review provider credit contract and plan before re-enabling.\n",{flag:"wx",mode:0o600});}catch{/* existing block or disk failure -> reserve fails if disk unavailable */}
}

// One in-flight provider request across all processes. No retry/refund on failure.
export function beginSearch(dir:string):(()=>void)|null{
 if(!path.isAbsolute(dir))return null;
 const lock=path.join(dir,"inflight.lock");
 try{mkdirSync(lock,{mode:0o700});return ()=>{try{rmdirSync(lock);}catch{/* stale lock -> fail closed */}};}catch{return null;}
}
