import type { Product } from "../types/schema";

export type SearchDepth = "basic" | "advanced";
export type MerchantHit = { title?: unknown; url?: unknown; raw_content?: unknown; content?: unknown };
const clean = (s:string) => s.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
const tokens = (s:string) => clean(s).match(/[a-z0-9]{2,}/g)?.filter(x=>!["precio","precios","oferta","ofertas","comprar","barato","barata","baratos","baratas","mejor","mejores","espana","para","con","del","los","las","una","por","nuevo","nueva"].includes(x)) || [];
const pricePattern = /(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?\s*(?:€|EUR\b)/gi;
function amount(s:string) { const n=Number(s.replace(/(?:€|EUR)/gi,"").trim().replace(/\./g,"").replace(",",".")); return Number.isFinite(n)&&n>0&&n<=1e6?n:null; }
export function merchantUrl(input:unknown, domains:string[]): URL|null {
  if(typeof input!=="string"||input.length>2048)return null;
  try {
    const u=new URL(input);
    if(u.protocol!=="https:"||u.username||u.password||u.port||!domains.includes(u.hostname.toLowerCase())||u.pathname.length<4||/\/(?:search|buscar|busqueda|category|categoria|catalogo|blog|reviews?|noticias|ayuda|cart|checkout)(?:\/|$)/i.test(u.pathname))return null;
    u.hash="";
    for(const k of Array.from(u.searchParams.keys()))if(/^(?:utm_|gclid$|fbclid$|ref$|tag$|aff)/i.test(k))u.searchParams.delete(k);
    return u;
  }catch{return null;}
}
// Require explicit source-page text. Never interpret a search-engine summary as an offer.
export function extractOffers(hits:MerchantHit[], query:string, domains:string[], observedAt:string):Product[] {
  const qt=tokens(query); if(!qt.length)return [];
  const byUrl=new Map<string,Product>();
  const ambiguous=new Set<string>();
  for(const hit of hits.slice(0,20)) {
    const url=merchantUrl(hit.url,domains);
    if(!url||typeof hit.title!=="string"||typeof hit.raw_content!=="string")continue;
    const title=hit.title.trim().slice(0,240), titleTokens=tokens(title);
    if(!qt.every(t=>titleTokens.includes(t)))continue;
    const candidates=new Map<number,string>();
    // Price must be explicitly labelled, same-line, near product title and not a financing/discount/range/old-price row.
    const raw=hit.raw_content.slice(0,100000);
    const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,1200);
    for(let i=0;i<lines.length;i++) {
      const row=lines[i].replace(/\*\*/g,"");
      if(row.length>220)continue;
      if(/\b(?:antes|anterior|pvp|ahorra|descuento|cuota|mes|mensual|financia|desde|hasta|entre|por unidad|sin iva|sin impuestos|envio|gastos|transporte|agotado|no disponible|similar|recomendad|usad|reacondicionad|segunda mano)\b/i.test(clean(row)))continue;
      const labelled=/^(?:precio(?: actual| final| de venta| oferta)?|oferta|ahora)\s*[:–-]?\s*(?:\d)/i.test(clean(row));
      // A standalone exact amount is also direct evidence when immediately below a matching product heading.
      // Do not admit unrelated recommendations, prices starting from, strike-through or financing.
      const heading=lines.slice(Math.max(0,i-2),i).find(l=>/^#{1,2}\s/.test(l)&&qt.every(t=>tokens(l).includes(t)));
      const standalone=Boolean(heading)&&/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?\s*(?:€|EUR)\s*(?:IVA incluido)?\s*$/i.test(row);
      if(!labelled&&!standalone)continue;
      if(standalone&&lines.slice(Math.max(0,i-2),i).some(l=>/\b(?:antes|anterior|pvp|ahorra|descuento|cuota|mensual|financia|desde|hasta|agotado|no disponible)\b/i.test(clean(l))))continue;
      const matches=[...row.matchAll(pricePattern)]; if(matches.length!==1)continue;
      if(labelled&&!/^(?:precio(?: actual| final| de venta| oferta)?|oferta|ahora)\s*[:–-]?\s*(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?\s*(?:€|EUR)\s*(?:IVA incluido)?\s*$/i.test(row))continue;
      // Exact title token coverage in nearby heading: not a recommendation elsewhere on a product page.
      const adjacent=lines.slice(Math.max(0,i-5),i).join(" ");
      const adjacentTokens=tokens(adjacent);
      if(!qt.every(t=>adjacentTokens.includes(t)))continue;
      const p=amount(matches[0][0]); if(p!==null)candidates.set(p,row);
    }
    if(candidates.size!==1)continue;
    const [price,evidence]=[...candidates][0];
    const key=url.href;
    // Conflicting records are dropped rather than choosing an apparent cheaper result.
    if(byUrl.has(key)){if(byUrl.get(key)!.price.current!==price){byUrl.delete(key);ambiguous.add(key);} continue;}
    if(ambiguous.has(key))continue;
    // Only an explicit total with all shipping/taxes in nearby source copy is eligible.
    // Unknown shipping and fees remain unknown; no guessed free shipping.
    let total:number|null=null, totalEvidence:string|undefined;
    const idx=lines.findIndex(x=>x.replace(/\*\*/g,"")===evidence);
    if(idx>=0)for(const l of lines.slice(idx+1,idx+4)) {
      const match=l.replace(/\*\*/g,"").match(/^total(?: final)? con env[ií]o e impuestos incluidos\s*[:–-]?\s*((?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?\s*(?:€|EUR))$/i);
      if(match){const n=amount(match[1]); if(n!==null&&n>=price){total=n;totalEvidence=l;}}
    }
    byUrl.set(key,{id:key,title,description:evidence,price:{current:price,currency:"EUR",historical:[],lowestEver:null},
      shipping:{cost:null,estimatedDays:null,hiddenFees:null},source:{name:url.hostname,url:key,layer:2,scrapedAt:observedAt,evidence:{priceText:evidence,total,totalText:totalEvidence,confidence:"source-text"}},
      ratings:{score:null,count:0,sentiment:null},opportunityScore:0,images:[],category:"Producto",tags:[],stock:null});
  }
  return [...byUrl.values()].sort((a,b)=>a.price.current-b.price.current||a.source.url.localeCompare(b.source.url));
}
export function displayedTotal(p:Product):number|null {
  return p.source.evidence ? p.source.evidence.total : p.shipping.cost===null||p.shipping.hiddenFees===null?null:p.price.current+p.shipping.cost+p.shipping.hiddenFees;
}
