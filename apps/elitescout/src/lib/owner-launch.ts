// Build-time public navigation only. Never contains bearer tokens, API keys or credentials.
export function ownerLaunch(query?:string):string|null {
  const value=process.env.NEXT_PUBLIC_ELITESCOUT_OWNER_URL;
  if(!value)return null;
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||!url.hostname.endsWith(".ts.net")||url.username||url.password||url.search||url.hash||url.pathname!=="/app/elitescout/")return null;
    if(query?.trim()){url.pathname+="results/";url.searchParams.set("q",query.trim().slice(0,160));}
    return url.href;
  }catch{return null;}
}
