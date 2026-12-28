import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,neuronsFor,normalizeRequest,MODEL,getBudget} from './worker.mjs';
function env(opts={}) {
  let used=opts.used||0, calls=0, writes=0, got=[];
  const e={PUBLIC_CHAT_FREE_VERIFIED:'true',PUBLIC_CHAT_DAILY_NEURONS:'10000',TURNSTILE_SECRET:'mock-secret-only',PUBLIC_TURNSTILE_SITEKEY:'mock-public-key',
    AI:{async run(model,input){calls++;got.push({model,input});if(opts.failAI)throw Error('offline');return {response:'Respuesta simulada de prueba',usage:{prompt_tokens:100,completion_tokens:10}};}},
    QUOTAS:{prepare(sql){if(opts.failD1)throw Error('db');return {bind(day,n,cap){return {async first(){if(used+n>cap)return null;used+=n;writes++;return {used};},async run(){used=Math.max(0,used+n);writes++;}};}}}}
  };
  return {e,get calls(){return calls},get used(){return used},get writes(){return writes},got};
}
let approved=true, action='msbross_public_chat',hostname='manuelalvarez.dev';
const fetcher=async()=>new Response(JSON.stringify({success:approved,action,hostname}),{headers:{'content-type':'application/json'}});
const req=(data,origin='https://manuelalvarez.dev')=>new Request('https://worker.example/chat',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
const payload={mode:'chat',messages:[{role:'user',content:'Texto de prueba'}],consent:true,turnstileToken:'mock-one-time-token'};
test('health does not call provider; disabled flag fails closed',async()=>{
 const x=env();x.e.PUBLIC_CHAT_FREE_VERIFIED='false';
 const h=await handle(new Request('https://worker.example/health'),x.e,{fetcher});assert.equal((await h.json()).available,false);
 assert.equal((await handle(req(payload),x.e,{fetcher})).status,503);assert.equal(x.calls,0);assert.equal(x.writes,0);
});
test('strict budget, price estimator and invalid system role',()=>{
 assert.equal(getBudget({...env().e,PUBLIC_CHAT_DAILY_NEURONS:'10001'}),0);
 assert.equal(neuronsFor(1000000,1000000),231473);
 assert.throws(()=>normalizeRequest({...payload,messages:[{role:'system',content:'no'}]}));
 assert.throws(()=>normalizeRequest({...payload,consent:false}));
});
test('reject arbitrary origin before any provider or quota',async()=>{
 const x=env();assert.equal((await handle(req(payload,'https://evil.invalid'),x.e,{fetcher})).status,403);assert.equal(x.calls,0);assert.equal(x.writes,0);
});
test('requires Turnstile successful, expected hostname and action',async()=>{
 const x=env();
 for(const data of [{success:false,hostname,action},{success:true,hostname:'evil.invalid',action},{success:true,hostname,action:'other'}]){
  assert.equal((await handle(req(payload),x.e,{fetcher:async()=>new Response(JSON.stringify(data))})).status,403);
 }
 assert.equal(x.calls,0);assert.equal(x.writes,0);
});
test('success reserves before inference, returns fixed model, settles verified usage',async()=>{
 const x=env();const r=await handle(req({...payload,model:'paid-other',apiKey:'incorrect'}),x.e,{fetcher});assert.equal(r.status,200);assert.equal((await r.json()).model,MODEL);assert.equal(x.calls,1);assert.equal(x.writes,2);assert.equal(x.used,neuronsFor(100,10));assert.equal(x.got[0].model,MODEL);assert.equal(x.got[0].input.max_tokens,1024);assert(!('apiKey' in x.got[0].input));
});
test('quota exhausted: no inference or fallback',async()=>{
 const x=env({used:9999});assert.equal((await handle(req(payload),x.e,{fetcher})).status,429);assert.equal(x.calls,0);
});
test('quota DB unavailable: fail closed',async()=>{
 const x=env({failD1:true});assert.equal((await handle(req(payload),x.e,{fetcher})).status,503);assert.equal(x.calls,0);
});
test('provider failure: single request, no refund or fallback',async()=>{
 const x=env({failAI:true});assert.equal((await handle(req(payload),x.e,{fetcher})).status,503);assert.equal(x.calls,1);assert(x.used>0);assert.equal(x.writes,1);
});
test('stitch uses bounded output and fixed trusted prompt',()=>{
 const d=normalizeRequest({...payload,mode:'stitch'});assert.equal(d.maxTokens,2048);assert.match(d.messages[0].content,/HTML/);assert(d.reserve>normalizeRequest(payload).reserve);
});
