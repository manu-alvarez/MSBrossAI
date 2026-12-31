// Local estimate only. No official MAPFRE rates/records/credentials or network.
const euros = /^[0-9]{1,6}(?:[.,][0-9]{1,2})?$/;
export function cents(v) {
  const s=String(v).trim(); if(!euros.test(s))throw new Error('Introduce un importe válido (máx. 999999,99).');
  const [whole,dec='']=s.replace(',','.').split('.'); return Number(whole)*100+Number(dec.padEnd(2,'0'));
}
export function calculate(items) {
  if(!Array.isArray(items)||items.length<1||items.length>100)throw new Error('Añade entre 1 y 100 conceptos.');
  const rows=items.map(x=>{
    const description=String(x.description||'').trim();
    const quantity=Number(x.quantity);
    if(!description||description.length>100||!Number.isInteger(quantity)||quantity<1||quantity>1000)throw new Error('Concepto o cantidad no válidos.');
    const unitCents=cents(x.unitPrice); return {description,quantity,unitCents,totalCents:quantity*unitCents};
  });
  const totalCents=rows.reduce((n,r)=>n+r.totalCents,0);
  if(!Number.isSafeInteger(totalCents))throw new Error('Importe fuera de rango.');
  return {version:1,kind:'manual-local-estimate',rows,totalCents};
}
export const euro = c=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(c/100);
