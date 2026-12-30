import { NextRequest, NextResponse } from "next/server";
import { extractOffers } from "@/lib/offer-evidence";
import { searchConfig,parseSearchInput } from "@/lib/search-config";
import { brokerAvailable,brokerMerchantSearch } from "@/lib/resource-broker";
import type {SearchResponse} from "@/types/schema";

export const runtime="nodejs";
const response=(status:number,error:string)=>NextResponse.json({success:false,error},{status,headers:{"Cache-Control":"no-store"}});
export async function GET(){
  const cfg=searchConfig();
  const enabled=cfg.enabled&&await brokerAvailable(process.env.ELITESCOUT_BROKER_TOKEN);
  return NextResponse.json({enabled,siteKey:enabled?cfg.siteKey:"",mode:enabled?"broker-free":"disabled",action:"elite_search",modes:["basic","advanced"]},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest){
  const cfg=searchConfig();
  if(!cfg.enabled)return response(503,"El buscador gratuito no está disponible en este momento. No se generan resultados simulados.");
  if(req.headers.get("origin")!=="https://api.msbross.me")return response(403,"Origen no permitido.");
  try {
    if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length")||0)>6000)return response(400,"Formato no válido.");
    const input=await req.text();
    if(input.length>6000)return response(413,"Consulta demasiado larga.");
    const body=parseSearchInput(input);
    if(!body)return response(400,"Se requieren consulta de producto, consentimiento, uso aceptable y verificación.");
    const verification=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:process.env.ELITESCOUT_TURNSTILE_SECRET!,response:body.turnstileToken}),signal:AbortSignal.timeout(6000),cache:"no-store",redirect:"error"});
    const verified=await verification.json();
    if(!verification.ok||verified.success!==true||verified.action!=="elite_search"||verified.hostname!=="api.msbross.me")return response(403,"Verificación no válida.");
    const start=Date.now();
    const result=await brokerMerchantSearch(body.query,body.depth,process.env.ELITESCOUT_BROKER_TOKEN);
    if(!result.ok){
      if(result.status===429)return response(429,"La cuota gratuita compartida se ha agotado o hay otra consulta en curso. No se cobra ni se repite automáticamente.");
      if(result.status===502)return response(502,"La evidencia del proveedor no se pudo validar. No se inventan precios.");
      return response(503,"El proveedor gratuito no está disponible. Sin cargos ni reintentos automáticos.");
    }
    const products=extractOffers(result.hits,body.query,cfg.domains,new Date().toISOString());
    const data:SearchResponse={products,layers:[{layer:1,status:"done",resultCount:result.hits.length},{layer:2,status:"done",resultCount:products.length},{layer:3,status:"idle",resultCount:0}],totalResults:products.length,query:body.query,searchTime:Date.now()-start,coupons:[]};
    return NextResponse.json({success:true,data},{headers:{"Cache-Control":"no-store"}});
  }catch{return response(503,"Búsqueda no disponible. No se realizó ningún reintento automático.");}
}
