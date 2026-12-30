// The public app has no provider credentials. Only the internal resource broker can invoke Tavily.
export function searchConfig(env=process.env){
  const domains=(env.ELITESCOUT_MERCHANT_HOSTS||"").split(",").map(x=>x.trim().toLowerCase()).filter(x=>/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(x)).slice(0,30);
  const token=env.ELITESCOUT_BROKER_TOKEN||"";
  const enabled=env.ELITESCOUT_SEARCH_ENABLED==="true"&&env.ELITESCOUT_PROVIDER==="broker-free"&&token.length>=32&&token.length<=256&&!/\s/.test(token)&&Boolean(env.ELITESCOUT_TURNSTILE_SECRET&&env.ELITESCOUT_TURNSTILE_SITEKEY&&domains.length);
  return {enabled,domains,siteKey:enabled?env.ELITESCOUT_TURNSTILE_SITEKEY||"":""} as const;
}
// Block common sensitive patterns before any provider request. Product EAN/SKU stays usable.
export function safeProductQuery(query:string):boolean{
 if(/[\x00-\x1f\x7f]|https?:\/\/|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(query))return false;
 if(/\b(?:[XYZ]\d{7}[A-Z]|\d{8}[A-Z]|[A-Z]{2}\d{2}(?:\s?[A-Z0-9]){11,30})\b/i.test(query))return false;
 if(/\b(?:\d[ -]?){15,19}\b/.test(query))return false;
 if(/\b(?:contrase[nñ]a|password|token|api[ _-]?key|clave privada|tarjeta bancaria|historial m[eé]dico)\s*[:=]/i.test(query))return false;
 return true;
}
export function parseSearchInput(input:string){
 if(input.length>6000)return null;
 try{
  const body=JSON.parse(input),query=typeof body.query==="string"?body.query.trim():"";
  if(query.length<2||query.length>160||!safeProductQuery(query)||body.type!=="product"||body.consent!==true||body.acceptableUse!==true||!["basic","advanced"].includes(body.depth)||typeof body.turnstileToken!=="string"||body.turnstileToken.length<1||body.turnstileToken.length>2048)return null;
  return {query,depth:body.depth as "basic"|"advanced",turnstileToken:body.turnstileToken};
 }catch{return null;}
}
