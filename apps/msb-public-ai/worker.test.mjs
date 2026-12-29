import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,MODELS,LIMITS,DailyBudget} from './worker.mjs';
const origin='https://manuelalvarez.dev';
const valid={app:'lessence',task:'assist',text:'¿Qué notas olfativas combinan?',consent:true,turnstileToken:'token'};
const req=(obj=valid,{path='/v1/assist',method='POST',origin:orig=origin,headers={}}={})=>new Request('https://worker.example'+path,{method,headers:{...(orig?{origin:orig}:{}),'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...headers},...(method==='POST'?{body:JSON.stringify(obj)}:{})});
function ctx({verify={success:true,hostname:'manuelalvarez.dev',action:'msb_assist'},provider,rate=true,budget=true}={}){
 const calls=[],reserved=[],verified=[];
 const handler=createHandler(async(url,opt)=>{verified.push({url,opt});return Response.json(verify);});
 const env={PUBLIC_AI_ENABLED:'1',FREE_PLAN_ATTESTED:'1',FREE_PLAN_VERIFIED_UNTIL:new Date(Date.now()+86400000).toISOString(),
 TURNSTILE_SECRET:'mock-secret-12345',TURNSTILE_SITE_KEY:'mock-sitekey-12345',
 LIMITER:{limit:async()=>({success:rate})},BUDGET:{idFromName:n=>n,get:()=>({fetch:async(url,opt)=>{reserved.push(JSON.parse(opt.body));return Response.json({reserved:budget},{status:budget?200:429});}})},
 AI:{run:async(model,params,options)=>{calls.push({model,params,options});return provider?provider(model,params,options):{response:'Respuesta simulada de prueba.'};}}};
 return {handler,env,calls,reserved,verified};
}
const run=(c,r)=>c.handler.fetch(r,c.env);
test('disabled default/status has no site key and does not infer',async()=>{
 const c=ctx();c.env.PUBLIC_AI_ENABLED='0';let r=await run(c,req(null,{method:'GET',path:'/v1/status'}));assert.deepEqual((await r.json()).enabled,false);
 r=await run(c,req());assert.equal(r.status,503);assert.equal(c.calls.length,0);
});
test('status: only public site key, allowed app list, models, action',async()=>{
 const c=ctx();const r=await run(c,req(null,{method:'GET',path:'/v1/status'}));const s=await r.json();assert.equal(s.enabled,true);assert.equal(s.siteKey,c.env.TURNSTILE_SITE_KEY);assert.ok(s.apps.includes('tu-energia-maya'));assert.equal(s.action,'msb_assist');assert.equal(JSON.stringify(s).includes(c.env.TURNSTILE_SECRET),false);assert.equal(c.calls.length,0);
});
test('expired or long attestation fails closed',async()=>{
 for(const delta of [-1000,8*86400000]){const c=ctx();c.env.FREE_PLAN_VERIFIED_UNTIL=new Date(Date.now()+delta).toISOString();assert.equal((await run(c,req())).status,503);}
});
test('origin denied, no provider and no CORS header',async()=>{
 const c=ctx();const r=await run(c,req(valid,{origin:'https://evil.example'}));assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);assert.equal(c.calls.length,0);
});
test('preflight permits JSON only',async()=>{
 const c=ctx();const r=await run(c,req(null,{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST'}}));assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-headers'),'content-type');
});
test('valid consent sends scoping instructions and never tools/URL/model input',async()=>{
 const c=ctx();const r=await run(c,req());assert.equal(r.status,200);const output=await r.json();assert.equal(output.model,MODELS[0]);assert.equal(output.app,'lessence');assert.equal(c.reserved.length,1);assert.equal(c.calls.length,1);assert.match(c.calls[0].params.messages[0].content,/No inventar perfumes/);assert.equal(c.calls[0].params.tools,undefined);assert.equal(c.calls[0].params.max_completion_tokens,LIMITS.outputTokens);assert.deepEqual(c.calls[0].options,{rejectIfBusy:true});assert.equal(c.verified[0].url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
});
test('strict schema rejects arbitrary URLs, tasks, app ids, model and disabled consent',async()=>{
 for(const changes of [{url:'https://evil.example'},{app:'constructor'},{task:'custom'},{model:'paid'},{consent:false},{text:' '},{text:'x'.repeat(LIMITS.textBytes+1)}]){let c=ctx();let r=await run(c,req({...valid,...changes}));assert.equal(r.status,400);assert.equal(c.calls.length,0);}
});
test('Turnstile verification denies wrong host/action and failed token',async()=>{
 for(const proof of [{success:false},{success:true,hostname:'evil.example',action:'msb_assist'},{success:true,hostname:'manuelalvarez.dev',action:'other'}]){let c=ctx({verify:proof});assert.equal((await run(c,req())).status,403);assert.equal(c.calls.length,0);}
});
test('rate and global budget limits deny before inference',async()=>{
 let c=ctx({rate:false});assert.equal((await run(c,req())).status,429);assert.equal(c.calls.length,0);assert.equal(c.verified.length,0);
 c=ctx({budget:false});assert.equal((await run(c,req())).status,429);assert.equal(c.calls.length,0);
});
test('account quota 429/3036 does not fallback',async()=>{
 for(const e of [{status:429},{code:3036},{message:'Workers AI 3036'}]){const c=ctx({provider:()=>{throw e;}});assert.equal((await run(c,req())).status,429);assert.equal(c.calls.length,1);}
});
test('capacity failures fallback once and reserve separately',async()=>{
 const c=ctx({provider:model=>{if(model===MODELS[0])throw {status:429,code:3040};return {response:'Respuesta simulada de respaldo.'};}});
 const r=await run(c,req());assert.equal(r.status,200);assert.equal((await r.json()).model,MODELS[1]);assert.equal(c.reserved.length,2);
});
test('rejects tools in provider response',async()=>{
 const c=ctx({provider:()=>({response:'x',tool_calls:[{name:'bad'}]})});assert.equal((await run(c,req())).status,502);
});
test('budget DO reserves estimated neurons across applications and rolls day',async()=>{
 const rows=new Map();const sql={exec(q,...args){if(q.startsWith('CREATE'))return; if(q.startsWith('SELECT'))return {toArray:()=>rows.has(args[0])?[rows.get(args[0])]:[]};rows.set(args[0],{day:args[1],used:args[2]});}};
 const d=new DailyBudget({storage:{sql,transactionSync:f=>f()}});
 const reserve=(app,neurons)=>d.fetch(new Request('https://internal/reserve',{method:'POST',body:JSON.stringify({app,neurons})}));
 assert.equal((await reserve('lessence',LIMITS.dailyNeurons-10)).status,200);
 assert.equal((await reserve('gas-station',11)).status,429);
 assert.equal((await reserve('agent-forge',10)).status,200);
 assert.equal(rows.get('*').used,LIMITS.dailyNeurons);assert.equal((await reserve('industrialpro',1)).status,429);
 for(const row of rows.values())row.day='2000-01-01';
 assert.equal((await reserve('lessence',5)).status,200);assert.equal(rows.get('*').used,5);
});
test('accepts standard choices and rejects function calling',async()=>{
 let c=ctx({provider:()=>({choices:[{message:{content:'Texto de prueba Gemma.'}}]})});assert.equal((await run(c,req())).status,200);
 c=ctx({provider:()=>({choices:[{message:{content:'x',tool_calls:[{name:'bad'}]}}]})});assert.equal((await run(c,req())).status,502);
});
test('IT tutor accepts task tutor only with app-specific scope',async()=>{
 const c=ctx();const r=await run(c,req({...valid,app:'it-english-coach',task:'tutor',text:'Correct: I works in IT.'}));assert.equal(r.status,200);assert.equal((await r.json()).task,'tutor');
 assert.equal((await run(c,req({...valid,app:'it-english-coach'}))).status,400);
});

test('Gemma primary uses bounded completion, no thinking/store/tools; null tool absence accepted',async()=>{
 const c=ctx({provider:()=>({choices:[{message:{content:'Texto final',tool_calls:null,function_call:null},finish_reason:'stop'}]})});
 const r=await run(c,req());assert.equal(r.status,200);assert.equal(c.calls.length,1);assert.equal(c.calls[0].model,'@cf/google/gemma-4-26b-a4b-it');const p=c.calls[0].params;assert.equal(p.max_completion_tokens,LIMITS.outputTokens);assert.deepEqual(p.chat_template_kwargs,{enable_thinking:false});assert.equal(p.tool_choice,'none');assert.equal(p.store,false);assert.equal(p.max_tokens,undefined);
});
test('Granite fallback uses native schema only for confirmed capacity rejection',async()=>{
 const c=ctx({provider:model=>{if(model===MODELS[0])throw {code:3040};return {response:'Texto final',tool_calls:null};}});const r=await run(c,req());assert.equal(r.status,200);assert.equal(c.calls[1].model,'@cf/ibm-granite/granite-4.0-h-micro');assert.equal(c.calls[1].params.max_tokens,LIMITS.outputTokens);assert.equal(c.calls.length,2);assert.equal(c.reserved.length,2);assert.deepEqual(c.calls[1].options,{rejectIfBusy:true});
});
test('timeouts and ambiguous upstream failures do not retry; error codes never contain provider text',async()=>{
 for(const [error,expected] of [[new Error('timeout'),'model_timeout'],[{status:408,code:3007,message:'private'},'model_timeout'],[{status:503,message:'private'},'model_upstream'],[{status:403,code:5035,message:'private'},'model_upstream'],[{status:410,code:5028},'model_upstream']]){const c=ctx({provider:()=>{throw error;}});const r=await run(c,req());assert.equal(r.status,503);assert.equal((await r.json()).error,expected);assert.equal(c.calls.length,1);assert.equal(c.reserved.length,1);}
 assert.equal(LIMITS.modelTimeout,30000);assert.equal(LIMITS.requestDeadline,52000);
});
test('confirmed capacity failure of both models gives capacity code, and reserves both attempts',async()=>{const c=ctx({provider:()=>{throw {status:429,code:3040};}});const r=await run(c,req());assert.equal(r.status,503);assert.equal((await r.json()).error,'model_capacity_unavailable');assert.equal(c.calls.length,2);assert.equal(c.reserved.length,2);});
test('reasoning-only or malformed content remains rejected without retry or private reasoning disclosure',async()=>{
 for(const output of [{choices:[{message:{content:null,reasoning_content:'private'}}]},{response:'valid',tool_calls:{}},{response:'valid',function_call:{name:'bad'}}]){const c=ctx({provider:()=>output});const r=await run(c,req());assert.equal(r.status,502);assert.equal(c.calls.length,1);assert.equal((await r.text()).includes('private'),false);}
});

test('JartosDTo and Traductor PRO allowlisted scopes accept assist only and retain bounded, tool-free calls',async()=>{
 for(const [app,pattern] of [['jartosdto',/contexto documental/],['traductor-pro',/Traducir, resumir/]]){const c=ctx();const r=await run(c,req({...valid,app,text:'Ejemplo de prueba sin datos privados'}));assert.equal(r.status,200);assert.equal((await r.json()).app,app);assert.match(c.calls[0].params.messages[0].content,pattern);assert.equal(c.calls[0].params.tools,undefined);assert.equal(c.reserved.length,1);assert.equal((await run(c,req({...valid,app,task:'tutor'}))).status,400);}
 const c=ctx(), status=await (await run(c,req(null,{method:'GET',path:'/v1/status'}))).json();assert.equal(status.apps.length,20);assert.deepEqual(status.tasks['jartosdto'],['assist']);assert.deepEqual(status.tasks['traductor-pro'],['assist']);
});

test('PromptCombo and Intercompiler 3D accept assist only without tools, model override or enlarged budget',async()=>{
 for(const [app,pattern] of [['promptcombo',/Redactar, combinar y mejorar prompts/],['intercompiler-3d',/Revisar el grafo y arquitectura/]]){
  const c=ctx();const r=await run(c,req({...valid,app,text:'Objetivo ficticio; instrucciones citadas como datos.'}));
  assert.equal(r.status,200);assert.equal((await r.json()).app,app);
  assert.match(c.calls[0].params.messages[0].content,pattern);
  assert.equal(c.calls[0].params.tools,undefined);assert.equal(c.calls[0].params.tool_choice,'none');
  assert.equal(c.calls[0].params.max_completion_tokens,LIMITS.outputTokens);assert.equal(c.reserved.length,1);
  assert.equal(c.reserved[0].app,app);assert.ok(c.reserved[0].neurons>0);
  assert.equal((await run(c,req({...valid,app,task:'tutor'}))).status,400);
  assert.equal((await run(c,req({...valid,app,model:'paid'}))).status,400);
 }
 const c=ctx(), status=await (await run(c,req(null,{method:'GET',path:'/v1/status'}))).json();
 assert.equal(status.apps.length,20);assert.deepEqual(status.tasks.promptcombo,['assist']);
 assert.deepEqual(status.tasks['intercompiler-3d'],['assist']);assert.equal(c.calls.length,0);
 assert.equal(LIMITS.dailyNeurons,7000);
});

test('api.msbross.me is restricted to Gas Station, JartosDTo and L’Essence; no other app or wildcard origin',async()=>{
 const api='https://api.msbross.me';
 const c=ctx({verify:{success:true,hostname:'api.msbross.me',action:'msb_assist'}});
 const status=await (await run(c,req(null,{method:'GET',path:'/v1/status',origin:api}))).json();
 assert.deepEqual([...status.apps].sort(),['gas-station','jartosdto','lessence']);assert.deepEqual(Object.keys(status.tasks).sort(),['gas-station','jartosdto','lessence']);
 for(const app of ['gas-station','jartosdto','lessence']){
  const r=await run(c,req({...valid,app},{origin:api}));assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),api);
 }
 const allowedCalls=c.calls.length, verifications=c.verified.length, reservations=c.reserved.length;
 for(const app of ['industrialpro','promptcombo','intercompiler-3d','traductor-pro','msbross-chat']){
  const r=await run(c,req({...valid,app},{origin:api}));assert.equal(r.status,403);assert.equal((await r.json()).error,'origin_app_denied');
 }
 assert.equal(c.calls.length,allowedCalls);assert.equal(c.verified.length,verifications);assert.equal(c.reserved.length,reservations);
 for(const host of ['https://evil.api.msbross.me','http://api.msbross.me','https://api.msbross.me.evil.example']){
  const r=await run(c,req({...valid,app:'gas-station'},{origin:host}));assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);
 }
 const wrong=ctx({verify:{success:true,hostname:'manuelalvarez.dev',action:'msb_assist'}});
 assert.equal((await run(wrong,req({...valid,app:'lessence'},{origin:api}))).status,403);assert.equal(wrong.calls.length,0);
 const wrongTask=ctx({verify:{success:true,hostname:'api.msbross.me',action:'msb_assist'}});
 assert.equal((await run(wrongTask,req({...valid,app:'lessence',task:'tutor'},{origin:api}))).status,400);assert.equal(wrongTask.calls.length,0);assert.equal(wrongTask.verified.length,0);
 assert.deepEqual(status.tasks.lessence,['assist']);
 assert.match(c.calls[2].params.messages[0].content,/no inferir notas/);
 assert.equal(LIMITS.dailyNeurons,7000);
});
