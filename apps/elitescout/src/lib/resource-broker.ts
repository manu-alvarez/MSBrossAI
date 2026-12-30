// Public server-to-server broker integration. No browser token, no direct-provider fallback.
const BROKER="http://127.0.0.1:18112";
export type MerchantBrokerHit={title?:string;url:string;content?:string;raw_content?:string};
function authorization(token:string|undefined){
 if(!token||token.length<32||token.length>256||/\s/.test(token))throw new Error("Resource broker token unavailable");
 return {Authorization:"Bearer "+token,"X-MSB-App":"elitescout"};
}
export async function brokerAvailable(token:string|undefined,request=fetch):Promise<boolean>{
 try{
 const res=await request(BROKER+"/v1/resources",{method:"GET",headers:authorization(token),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000)});
 if(!res.ok)return false;const x=await res.json();return x.provider==="tavily"&&x.configured===true&&x.available===true&&Array.isArray(x.scopes)&&x.scopes.includes("search")&&x.paid_fallback===false;
 }catch{return false;}
}
export async function brokerMerchantSearch(query:string,depth:"basic"|"advanced",token:string|undefined,request=fetch):Promise<{ok:true;hits:MerchantBrokerHit[]}|{ok:false;status:number}>{
 try{
 const res=await request(BROKER+"/v1/search",{method:"POST",headers:{...authorization(token),"Content-Type":"application/json"},body:JSON.stringify({query,depth,public_query_consent:true}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(50000)});
 if(!res.ok)return {ok:false,status:res.status===429?429:503};
 const value=await res.json();const expected=depth==="advanced"?2:1,limit=depth==="advanced"?20:12;
 if(value.provider!=="tavily"||value.reserved_credits!==expected||!Array.isArray(value.results)||value.results.length>limit)return {ok:false,status:502};
 const hits=value.results.filter((x:unknown):x is MerchantBrokerHit=>Boolean(x&&typeof x==="object"&&typeof (x as MerchantBrokerHit).url==="string"));
 return {ok:true,hits};
 }catch{return {ok:false,status:503};}
}
