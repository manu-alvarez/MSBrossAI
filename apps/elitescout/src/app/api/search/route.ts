import { NextRequest, NextResponse } from "next/server";
import { extractOffers } from "@/lib/offer-evidence";
import { reserveCredits,blockBudget,beginSearch } from "@/lib/search-budget";
import { searchConfig,tavilyBody,tavilyHeaders,ownerAuthorized } from "@/lib/search-config";
import type {SearchResponse} from "@/types/schema";

export const runtime="nodejs";
const response=(status:number,error:string)=>NextResponse.json({success:false,error},{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
  const cfg=searchConfig();
  const enabled=cfg.enabled&&(!cfg.ownerMode||ownerAuthorized(req.headers));
  return NextResponse.json({enabled,siteKey:enabled?cfg.siteKey:"",owner:enabled&&cfg.ownerMode,mode:enabled?cfg.mode:"disabled",action:"elite_search",modes:["basic","advanced"]},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest){
  const cfg=searchConfig();
  if(!cfg.enabled)return response(503,"Búsqueda automática no disponible: no hay proveedor Free verificado. Puedes consultar los enlaces externos mientras se restablece el proveedor.");
  if(cfg.ownerMode?!ownerAuthorized(req.headers,process.env,true):req.headers.get("origin")!=="https://api.msbross.me")return response(403,"Origen o identidad no permitidos.");
  let finish:(()=>void)|null=null;
  try {
    if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length")||0)>6000)return response(400,"Formato no válido.");
    const input=await req.text();
    if(input.length>6000)return response(413,"Consulta demasiado larga.");
    const body=JSON.parse(input),query=typeof body.query==="string"?body.query.trim():"";
    if(query.length<2||query.length>160||body.type!=="product"||body.consent!==true||!["basic","advanced"].includes(body.depth)||(!cfg.ownerMode&&(typeof body.turnstileToken!=="string"||body.turnstileToken.length>2048)))return response(400,"Consulta, consentimiento y verificación requeridos.");
    if(!cfg.ownerMode){
    const verification=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:process.env.ELITESCOUT_TURNSTILE_SECRET!,response:body.turnstileToken}),signal:AbortSignal.timeout(6000),cache:"no-store"});
    const verified=await verification.json();
    if(!verification.ok||verified.success!==true||verified.action!=="elite_search"||verified.hostname!=="api.msbross.me")return response(403,"Verificación no válida.");
    }
    finish=beginSearch(process.env.ELITESCOUT_BUDGET_DIR!);
    if(!finish)return response(429,"Ya hay una búsqueda en curso. Espera a que termine.");
    const credits=body.depth==="advanced"?2:1;
    if(!reserveCredits(process.env.ELITESCOUT_BUDGET_DIR!,credits,new Date(),cfg.mode))return response(429,"Límite Free de EliteScout agotado o contador no disponible. Sin cobros ni reintentos.");
    const start=Date.now();
    const upstream=await fetch("https://api.tavily.com/search",{method:"POST",headers:tavilyHeaders(cfg.mode,process.env.ELITESCOUT_TAVILY_KEY),body:JSON.stringify(tavilyBody(query,body.depth,cfg.domains)),signal:AbortSignal.timeout(45000),cache:"no-store",redirect:"error"});
    if(!upstream.ok)return response(upstream.status===429||upstream.status===432?429:503,"Proveedor Free no disponible. No se repite la búsqueda ni se generan precios.");
    const result=await upstream.json();
    if(!Array.isArray(result.results)||result.usage?.credits!==credits){blockBudget(process.env.ELITESCOUT_BUDGET_DIR!);return response(502,"Contrato de créditos no verificable. Búsqueda detenida hasta revisión.");}
    const products=extractOffers(result.results,query,cfg.domains,new Date().toISOString());
    const data:SearchResponse={products,layers:[{layer:1,status:"done",resultCount:result.results.length},{layer:2,status:"done",resultCount:products.length},{layer:3,status:"idle",resultCount:0}],totalResults:products.length,query,searchTime:Date.now()-start,coupons:[]};
    return NextResponse.json({success:true,data},{headers:{"Cache-Control":"no-store"}});
  }catch{return response(503,"Búsqueda no disponible. No se realizó ningún reintento automático.");}
  finally{finish?.();}
}
