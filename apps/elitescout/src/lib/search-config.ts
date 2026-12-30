const MAX_ATTESTATION=7*24*60*60*1000;
export function searchConfig(env=process.env,now=Date.now()){
  const expires=Date.parse(env.ELITESCOUT_FREE_ATTESTED_UNTIL||"");
  const domains=(env.ELITESCOUT_MERCHANT_HOSTS||"").split(",").map(x=>x.trim().toLowerCase()).filter(x=>/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(x)).slice(0,30);
  const mode:"keyless-light"|"keyed-free"|"disabled"=env.ELITESCOUT_PROVIDER==="keyless-light"?"keyless-light":env.ELITESCOUT_PROVIDER==="keyed-free"?"keyed-free":"disabled";
  const providerReady=mode==="keyless-light"?env.ELITESCOUT_KEYLESS_LIGHT_APPROVED==="true":mode==="keyed-free"&&env.ELITESCOUT_TAVILY_PLAN==="free-no-payg"&&Boolean(env.ELITESCOUT_TAVILY_KEY);
  const ownerMode=env.ELITESCOUT_AUTH==="tailscale-owner";
  const ownerReady=ownerMode&&(mode==="keyless-light"||mode==="keyed-free")&&Boolean(env.ELITESCOUT_OWNER_LOGIN&&env.ELITESCOUT_OWNER_ORIGIN)&&/^https:\/\/[a-z0-9.-]+\.ts\.net:\d{2,5}$/.test(env.ELITESCOUT_OWNER_ORIGIN||"");
  const authReady=ownerMode?ownerReady:mode==="keyed-free"&&Boolean(env.ELITESCOUT_TURNSTILE_SECRET&&env.ELITESCOUT_TURNSTILE_SITEKEY);
  const enabled=env.ELITESCOUT_SEARCH_ENABLED==="true"&&providerReady&&expires>now&&expires-now<=MAX_ATTESTATION&&authReady&&Boolean(env.ELITESCOUT_BUDGET_DIR&&domains.length);
  return {enabled,mode,ownerMode,domains,siteKey:enabled&&!ownerMode?env.ELITESCOUT_TURNSTILE_SITEKEY||"":""} as const;
}
export function tavilyBody(query:string,depth:"basic"|"advanced",domains:string[]){
  return {query:query+" precio actual España EUR",search_depth:depth,topic:"general",country:"spain",max_results:depth==="advanced"?20:12,chunks_per_source:3,include_domains:domains,include_domains_mode:"restrict",language:"es",include_raw_content:"markdown",include_answer:false,auto_parameters:false,include_usage:true,safe_search:true,max_age_hours:24};
}

export function tavilyHeaders(mode:"keyless-light"|"keyed-free"|"disabled",key?:string):Record<string,string>{
  if(mode==="keyless-light")return {"X-Tavily-Access-Mode":"keyless","Content-Type":"application/json"};
  if(mode==="keyed-free"&&key)return {"Authorization":"Bearer "+key,"Content-Type":"application/json"};
  throw new Error("Provider disabled");
}

// Only enabled by the dedicated private instance, listening solely on localhost behind Serve.
// Tailscale Serve replaces spoofed identity headers. Never set owner mode on a public origin.
export function ownerAuthorized(headers:Headers,env=process.env,post=false){
  if(env.ELITESCOUT_AUTH!=="tailscale-owner"||!env.ELITESCOUT_OWNER_LOGIN||!env.ELITESCOUT_OWNER_ORIGIN)return false;
  const host=new URL(env.ELITESCOUT_OWNER_ORIGIN).host;
  return headers.get("tailscale-user-login")===env.ELITESCOUT_OWNER_LOGIN&&headers.get("host")===host&&(!post||headers.get("origin")===env.ELITESCOUT_OWNER_ORIGIN);
}
