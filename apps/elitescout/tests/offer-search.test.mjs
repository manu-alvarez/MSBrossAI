import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync,readFileSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {extractOffers,merchantUrl,displayedTotal} from "../src/lib/offer-evidence.ts";
import {reserveCredits,beginSearch} from "../src/lib/search-budget.ts";
import {searchConfig,tavilyBody,tavilyHeaders,ownerAuthorized} from "../src/lib/search-config.ts";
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
test("no auto mode or generated answers; caps result and credits",()=>{
  assert.equal(tavilyBody("Aurora","basic",hosts).max_results,12);
  const a=tavilyBody("Aurora","advanced",hosts);assert.equal(a.max_results,20);assert.equal(a.auto_parameters,false);assert.equal(a.include_answer,false);
  assert.equal(searchConfig({},Date.parse(date)).enabled,false);
});
test("persistent cap, absent state and stale lock fail closed",()=>{
  const dir=mkdtempSync(join(tmpdir(),"elite-budget-"));try{
    assert.equal(reserveCredits(dir,1,new Date(date)),false);
    writeFileSync(join(dir,"usage.json"),JSON.stringify({version:1,day:"2026-12-30",month:"2026-12",daily:8,monthly:998}));
    assert.equal(reserveCredits(dir,2,new Date(date)),true);
    assert.equal(reserveCredits(dir,1,new Date(date)),false);
    assert.equal(reserveCredits(dir,1,new Date("2026-12-31")),false);
    assert.equal(reserveCredits(dir,1,new Date("2027-01-01")),true);
    assert.equal(JSON.parse(readFileSync(join(dir,"usage.json"),"utf8")).monthly,1);
    mkdirSync(join(dir,"reservation.lock"));assert.equal(reserveCredits(dir,1,new Date("2027-01-01")),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test("explicit keyless light: never sends existing key, never falls back, separate lower cap",()=>{
  const header=tavilyHeaders("keyless-light","fixture-not-a-real-key");
  assert.equal(header["X-Tavily-Access-Mode"],"keyless");assert.equal(header.Authorization,undefined);
  assert.throws(()=>tavilyHeaders("keyed-free"));
  const dir=mkdtempSync(join(tmpdir(),"elite-light-"));try{
    writeFileSync(join(dir,"usage.json"),JSON.stringify({version:1,day:"2026-12-30",month:"2026-12",daily:0,monthly:8}));
    assert.equal(reserveCredits(dir,2,new Date(date),"keyless-light"),true);
    assert.equal(reserveCredits(dir,1,new Date(date),"keyless-light"),false);
    assert.equal(reserveCredits(dir,1,new Date("2026-12-31"),"keyless-light"),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test("owner mode requires exact private host+origin+identity and disallows public keyless",()=>{
  const env={ELITESCOUT_AUTH:"tailscale-owner",ELITESCOUT_OWNER_LOGIN:"owner@example.test",ELITESCOUT_OWNER_ORIGIN:"https://node.tailnet.ts.net:18493",ELITESCOUT_PROVIDER:"keyless-light",ELITESCOUT_KEYLESS_LIGHT_APPROVED:"true",ELITESCOUT_SEARCH_ENABLED:"true",ELITESCOUT_FREE_ATTESTED_UNTIL:"2027-01-03T00:00:00Z",ELITESCOUT_BUDGET_DIR:"/tmp/fixture",ELITESCOUT_MERCHANT_HOSTS:"store-a.example"};
  const cfg=searchConfig(env,Date.parse(date));assert.equal(cfg.enabled,true);assert.equal(cfg.siteKey,"");
  assert.equal(searchConfig({...env,ELITESCOUT_AUTH:"public"},Date.parse(date)).enabled,false);
  const headers=new Headers({host:"node.tailnet.ts.net:18493",origin:env.ELITESCOUT_OWNER_ORIGIN,"tailscale-user-login":env.ELITESCOUT_OWNER_LOGIN});
  assert.equal(ownerAuthorized(headers,env,true),true);headers.set("origin","https://api.msbross.me");assert.equal(ownerAuthorized(headers,env,true),false);
  headers.delete("tailscale-user-login");assert.equal(ownerAuthorized(headers,env),false);
});

test("owner keyed Free requires attested plan and credential; no public keyless",()=>{
  const env={ELITESCOUT_AUTH:"tailscale-owner",ELITESCOUT_OWNER_LOGIN:"owner@example.test",ELITESCOUT_OWNER_ORIGIN:"https://node.tailnet.ts.net:18493",ELITESCOUT_PROVIDER:"keyed-free",ELITESCOUT_TAVILY_PLAN:"free-no-payg",ELITESCOUT_TAVILY_KEY:"fixture",ELITESCOUT_SEARCH_ENABLED:"true",ELITESCOUT_FREE_ATTESTED_UNTIL:"2027-01-03T00:00:00Z",ELITESCOUT_BUDGET_DIR:"/tmp/fixture",ELITESCOUT_MERCHANT_HOSTS:"store-a.example"};
  const cfg=searchConfig(env,Date.parse(date));assert.equal(cfg.enabled,true);assert.equal(cfg.siteKey,"");
  assert.equal(searchConfig({...env,ELITESCOUT_TAVILY_PLAN:"paid"},Date.parse(date)).enabled,false);
  assert.equal(searchConfig({...env,ELITESCOUT_TAVILY_KEY:""},Date.parse(date)).enabled,false);
});

test("Free key has full monthly allowance, no artificial daily limit; one in-flight",()=>{
  const dir=mkdtempSync(join(tmpdir(),"elite-full-free-"));try{
    writeFileSync(join(dir,"usage.json"),JSON.stringify({version:1,day:"2026-12-30",month:"2026-12",daily:100,monthly:999}));
    const release=beginSearch(dir);assert.ok(release);assert.equal(beginSearch(dir),null);
    assert.equal(reserveCredits(dir,1,new Date(date),"keyed-free"),true);
    assert.equal(reserveCredits(dir,1,new Date("2026-12-30T00:01:00Z"),"keyed-free"),false);
    release();const second=beginSearch(dir);assert.ok(second);second();
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test("standalone direct price only next to matching product heading",()=>{
 const valid=hit("19,90",0,"# Aurora X100 auriculares\n**19,90 €**");
 assert.equal(extractOffers([valid],"Aurora X100",hosts,date)[0].price.current,19.9);
 const reject=hit("19,90",0,"# Aurora X100 auriculares\nDesde\n19,90 €");
 assert.deepEqual(extractOffers([reject],"Aurora X100",hosts,date),[]);
});
test("owner launch URL is navigation only and does not accept credentials or public endpoint",async()=>{
 const {ownerLaunch}=await import("../src/lib/owner-launch.ts");
 const prev=process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL;
 try{
  delete process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL;assert.equal(ownerLaunch(),null);
  process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL="https://node.tailnet.ts.net:18493/app/elitescout/";
  assert.equal(ownerLaunch("Aurora X100"),"https://node.tailnet.ts.net:18493/app/elitescout/results/?q=Aurora+X100");
  process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL="https://user:pass@node.tailnet.ts.net:18493/app/elitescout/";assert.equal(ownerLaunch(),null);
  process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL="https://public.example/app/elitescout/";assert.equal(ownerLaunch(),null);
 }finally{if(prev===undefined)delete process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL;else process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL=prev;}
});
