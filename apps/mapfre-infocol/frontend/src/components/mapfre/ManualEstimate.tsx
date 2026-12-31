"use client";
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {calculate,euro} from './manual-local.mjs';
export default function ManualEstimate(){
 const [items,setItems]=useState([{description:'',quantity:'1',unitPrice:''}]);
 const [result,setResult]=useState<ReturnType<typeof calculate>|null>(null);
 const [error,setError]=useState('');
 function download(){if(!result)return; const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='peritacion-manual.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function edit(i:number,k:'description'|'quantity'|'unitPrice',value:string){setItems(old=>old.map((r,j)=>i===j?{...r,[k]:value}:r));setResult(null);setError('')}
 return <section className="glass-card p-6 space-y-4" aria-label="Peritación manual local">
  <h2 className="text-xl font-semibold">Peritación manual</h2><p className="text-sm text-muted-foreground">Calcula una estimación con importes introducidos por ti. No consulta tarifas oficiales, expedientes ni el sistema InfoCol. Evita introducir datos personales. No se guarda ni envía información.</p>
  <form className="space-y-3" onSubmit={e=>{e.preventDefault();try{setResult(calculate(items));setError('')}catch(e){setResult(null);setError(e instanceof Error?e.message:'Entrada no válida')}}}>
  {items.map((r,i)=><fieldset key={i} className="grid gap-2 sm:grid-cols-3"><legend>Concepto {i+1}</legend><label>Descripción<input className="w-full rounded border p-2" value={r.description} maxLength={100} onChange={e=>edit(i,'description',e.target.value)} required/></label><label>Cantidad<input className="w-full rounded border p-2" type="number" min="1" max="1000" value={r.quantity} onChange={e=>edit(i,'quantity',e.target.value)} required/></label><label>Importe unitario (€)<input className="w-full rounded border p-2" inputMode="decimal" value={r.unitPrice} onChange={e=>edit(i,'unitPrice',e.target.value)} required/></label></fieldset>)}
  <div className="flex gap-2 flex-wrap"><Button type="button" variant="outline" disabled={items.length>=100} onClick={()=>{setItems(v=>[...v,{description:'',quantity:'1',unitPrice:''}]);setResult(null)}}>Añadir concepto</Button><Button type="submit">Calcular</Button><Button type="button" variant="outline" onClick={()=>{setItems([{description:'',quantity:'1',unitPrice:''}]);setResult(null);setError('')}}>Limpiar</Button></div>
  </form>{error&&<p role="alert">{error}</p>}{result&&<div aria-live="polite"><p className="font-semibold">Total estimado: {euro(result.totalCents)}</p><ul>{result.rows.map((r,i)=><li key={i}>{r.description}: {euro(r.totalCents)}</li>)}</ul><Button type="button" variant="outline" onClick={download}>Exportar estimación JSON</Button></div>}
 </section>;
}
