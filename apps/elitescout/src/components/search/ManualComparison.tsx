"use client";

import { useState, type FormEvent } from "react";

type Offer = { price: string; shipping: string; fees: string };
type Result = { winner: "" | "a" | "b"; totalA: number; totalB: number; currency: string; reason: string };
const blank: Offer = { price: "", shipping: "", fees: "" };
const currencies = ["EUR", "USD", "GBP"];
const inputClasses = "w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white focus:border-gold focus:outline-none";
const format = (n: number, currency: string) => new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(n);
function toNumber(value: string) {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function ManualComparison() {
  const [a, setA] = useState<Offer>(blank);
  const [b, setB] = useState<Offer>(blank);
  const [currency, setCurrency] = useState("EUR");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(""); setResult(null);
    const parsed = [a,b].map(o => ({price:toNumber(o.price),shipping:toNumber(o.shipping),fees:toNumber(o.fees)}));
    if (parsed.some(o => o.price === null || o.price <= 0 || o.shipping === null || o.fees === null)) {
      setError("Introduce los importes completos. Usa cero solamente cuando sepas que no hay gastos."); return;
    }
    const products = parsed.map((o,index) => ({
      id:index===0?"a":"b", price:{current:o.price!,currency}, shipping:{cost:o.shipping!,hiddenFees:o.fees!},
      ratings:{score:null,count:0},opportunityScore:0
    }));
    setBusy(true);
    try {
      const response = await fetch("/app/elitescout/api/compare/", {
        method:"POST", headers:{"content-type":"application/json"},
        body: JSON.stringify({products}), credentials:"omit", cache:"no-store", redirect:"error", referrerPolicy:"no-referrer"
      });
      if(!response.ok) throw Error("El comparador no está disponible. Inténtalo más tarde.");
      const data = await response.json();
      const winner = data?.data?.winner?.productId;
      if(data?.success!==true || !["","a","b"].includes(winner)) throw Error("No se recibió una comparación válida.");
      const [x,y] = parsed.map(o => o.price! + o.shipping! + o.fees!);
      setResult({winner,totalA:x,totalB:y,currency,reason:winner?"Menor coste total de los importes aportados.":"Los costes totales no permiten distinguir un ganador."});
    } catch (e) {setError(e instanceof Error?e.message:"No se pudo completar la comparación.");}
    finally {setBusy(false);}
  }
  const offerFields = (title: string, value: Offer, setValue: (o:Offer)=>void) => (
    <fieldset className="rounded-2xl border border-white/10 glass p-5 space-y-3">
      <legend className="px-2 text-gold font-bold">{title}</legend>
      {([
        ["price","Precio del producto"],
        ["shipping","Envío"],
        ["fees","Otros gastos conocidos"]
      ] as const).map(([field,label])=>(
        <label key={field} className="block text-sm text-text-secondary">
          <span className="block mb-1">{label}</span>
          <input required type="number" min={field==="price"?"0.01":"0"} step="0.01" value={value[field]} onChange={event=>{setValue({...value,[field]:event.target.value});setResult(null);}} className={inputClasses} disabled={busy} inputMode="decimal" />
        </label>
      ))}
    </fieldset>
  );
  return (
    <section className="w-full max-w-4xl z-10 mb-12 glass rounded-3xl p-6 md:p-8 border border-gold/20" aria-labelledby="manual-compare-title">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest text-gold font-bold mb-2">Comparador operativo · sin IA</p>
        <h2 id="manual-compare-title" className="text-2xl md:text-3xl font-bold text-white">Compara dos ofertas reales</h2>
        <p className="text-sm text-text-secondary mt-2">Introduce los precios que has encontrado. EliteScout calcula y compara sus costes totales, sin consultar tiendas ni inventar importes. No introduzcas datos personales.</p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <label className="block max-w-[12rem] text-sm text-text-secondary">Moneda de ambas ofertas
          <select className={inputClasses+" mt-1"} value={currency} disabled={busy} onChange={event=>{setCurrency(event.target.value);setResult(null);}}>
            {currencies.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <div className="grid md:grid-cols-2 gap-4">{offerFields("Oferta A",a,setA)}{offerFields("Oferta B",b,setB)}</div>
        <button type="submit" disabled={busy} className="w-full md:w-auto rounded-xl bg-gold/20 border border-gold/40 text-gold font-bold px-6 py-3 hover:bg-gold/30 disabled:opacity-50">{busy?"Comparando…":"Comparar costes"}</button>
      </form>
      {error&&<p role="alert" className="mt-4 text-red-300">{error}</p>}
      {result&&<div role="status" aria-live="polite" className="mt-5 rounded-2xl border border-gold/20 bg-gold/5 p-4">
        <p className="font-bold text-white">Total A: {format(result.totalA,result.currency)} · Total B: {format(result.totalB,result.currency)}</p>
        <p className="text-gold mt-1">{result.winner==="a"?"Oferta A":result.winner==="b"?"Oferta B":"Sin ganador"} · {result.reason}</p>
        <p className="text-xs text-text-secondary mt-2">Los importes dependen de la información introducida; no se ha verificado disponibilidad ni precio externo.</p>
      </div>}
    </section>
  );
}
