import test from "node:test";
import assert from "node:assert/strict";
import {extractOffers,merchantUrl,displayedTotal} from "../src/lib/offer-evidence.ts";
import {searchConfig,parseSearchInput} from "../src/lib/search-config.ts";
import {brokerAvailable,brokerMerchantSearch} from "../src/lib/resource-broker.ts";
const hosts=["store-a.example","store-b.example"];
const date="2026-12-30T00:00:00Z";
const hit=(price,store=0,raw)=>({title:"Aurora X100 auriculares",url:`https://${hosts[store]}/p/x100?utm_source=fixture`,raw_content:raw||`# Aurora X100 auriculares\nPrecio actual: ${price} €\n`});
test("original merchant evidence sorted, URL dedup and explicit total only",()=>{
  const results=extractOffers([hit("29,90",0),hit("24,90",1,"# Aurora X100 auriculares\nPrecio: 24,90 €\nTotal con envío e impuestos incluidos: 30,00 €"),hit("29,90",0)],"Aurora X100",hosts,date);
  assert.equal(results.length,2);assert.equal(results[0].price.current,24.9);assert.equal(displayedTotal(results[0]),30);assert.equal(displayedTotal(results[1]),null);assert.equal(results[0].source.scrapedAt,date);assert.equal(results[0].source.evidence.priceText,"Precio: 24,90 €");assert.equal(results[0].source.url,"https://store-b.example/p/x100");
});
test("reject summary, old price, financing, wrong model, ambiguity, malicious URL",()=>{
  const bad=[{...hit("10"),raw_content:null,content:"Precio: 10 €"},hit("10",0,"# Aurora X100\nPrecio antes: 10 €"),hit("10",0,"# Aurora X100\nPrecio: 10 €/mes"),hit("10",0,"# Otro Z999\nPrecio: 10 €"),hit("10",0,"# Aurora X100\nPrecio: 10 €\nPrecio: 12 €"),{...hit("10"),url:"https://store-a.example.evil.test/p/x100"}];
  assert.deepEqual(extractOffers(bad,"Aurora X100",hosts,date),[]);assert.equal(merchantUrl("http://store-a.example/p/x100",hosts),null);
  assert.deepEqual(extractOffers([hit("19"),hit("20")],"Aurora X100",hosts,date),[]);
});
test("standalone direct price only next to matching product heading",()=>{
 const valid=hit("19,90",0,"# Aurora X100 auriculares\n**19,90 €**");
 assert.equal(extractOffers([valid],"Aurora X100",hosts,date)[0].price.current,19.9);
 const reject=hit("19,90",0,"# Aurora X100 auriculares\nDesde\n19,90 €");
 assert.deepEqual(extractOffers([reject],"Aurora X100",hosts,date),[]);
});

const token="fixture-server-capability-not-a-real-secret";
const baseEnv={ELITESCOUT_PROVIDER:"broker-free",ELITESCOUT_SEARCH_ENABLED:"true",ELITESCOUT_BROKER_TOKEN:token,ELITESCOUT_TURNSTILE_SECRET:"fixture-not-a-secret",ELITESCOUT_TURNSTILE_SITEKEY:"fixture-public",ELITESCOUT_MERCHANT_HOSTS:hosts.join(",")};
test("config requires unique server capability and verification; direct key never accepted",()=>{
 assert.equal(searchConfig(baseEnv).enabled,true);
 assert.equal(searchConfig({...baseEnv,ELITESCOUT_BROKER_TOKEN:"",ELITESCOUT_TAVILY_KEY:"fixture-direct"}).enabled,false);
 assert.equal(searchConfig({...baseEnv,ELITESCOUT_PROVIDER:"keyed-free"}).enabled,false);
 assert.equal(searchConfig({...baseEnv,ELITESCOUT_SEARCH_ENABLED:"false"}).siteKey,"");
});
test("reject personal or sensitive query before provider and require explicit AUP",()=>{
 const valid={query:"Aurora X100",type:"product",depth:"basic",consent:true,acceptableUse:true,turnstileToken:"fixture"};
 assert.equal(parseSearchInput(JSON.stringify(valid)).query,"Aurora X100");
 for(const bad of [{acceptableUse:false},{consent:false},{query:"email user@example.test"},{query:"DNI 12345678Z"},{query:"4111 1111 1111 1111"},{query:"api key: secret"},{query:"https://example.test"}])assert.equal(parseSearchInput(JSON.stringify({...valid,...bad})),null);
 assert.ok(parseSearchInput(JSON.stringify({...valid,query:"EAN 1234567890123"})));
});
test("resource status metadata only and strict Free contract",async()=>{
 let calls=0;
 const mock=async(url,init)=>{calls++;assert.equal(url,"http://127.0.0.1:18112/v1/resources");assert.equal(init.method,"GET");assert.equal(init.headers.Authorization,"Bearer "+token);assert.equal(init.headers["X-MSB-App"],"elitescout");return new Response(JSON.stringify({provider:"tavily",configured:true,available:true,scopes:["search"],paid_fallback:false}));};
 assert.equal(await brokerAvailable(token,mock),true);assert.equal(calls,1);
 assert.equal(await brokerAvailable("",mock),false);assert.equal(calls,1);
 const paid=async()=>new Response(JSON.stringify({provider:"tavily",configured:true,available:true,scopes:["search"],paid_fallback:true}));
 assert.equal(await brokerAvailable(token,paid),false);
});
test("broker merchant search contract, single request, no raw provider fallback",async()=>{
 let calls=0;
 const mock=async(url,init)=>{calls++;assert.equal(url,"http://127.0.0.1:18112/v1/search");assert.equal(init.method,"POST");assert.equal(init.headers["X-MSB-App"],"elitescout");assert.equal(init.headers.Authorization,"Bearer "+token);assert.deepEqual(JSON.parse(init.body),{query:"Aurora X100",depth:"advanced",public_query_consent:true});return new Response(JSON.stringify({provider:"tavily",reserved_credits:2,results:[hit("19,90")]}));};
 const r=await brokerMerchantSearch("Aurora X100","advanced",token,mock);assert.equal(r.ok,true);assert.equal(calls,1);assert.equal(extractOffers(r.hits,"Aurora X100",hosts,date).length,1);
});
test("broker quota, malformed credit contract, failed request never retry",async()=>{
 let calls=0;
 const rate=async()=>{calls++;return new Response("",{status:429});};
 assert.deepEqual(await brokerMerchantSearch("Aurora","basic",token,rate),{ok:false,status:429});assert.equal(calls,1);
 const invalid=async()=>new Response(JSON.stringify({provider:"tavily",reserved_credits:2,results:[]}));
 assert.deepEqual(await brokerMerchantSearch("Aurora","basic",token,invalid),{ok:false,status:502});
 const unavailable=async()=>{calls++;throw Error("fixture");};assert.deepEqual(await brokerMerchantSearch("Aurora","basic",token,unavailable),{ok:false,status:503});assert.equal(calls,2);
});
