// No external pricing, model calls, fabricated values or currency conversion.
export type Observation = [string, number | null];
export function verifiedTotalDecision(entries: Observation[], sameCurrency: boolean): {winnerId:string; reasons:string[]} {
  if(!sameCurrency||entries.length<2||new Set(entries.map(([id])=>id)).size!==entries.length||
     entries.some(([id,value])=>!id||value===null||!Number.isFinite(value)||value<0))
    return {winnerId:'',reasons:['Se necesitan totales completos en la misma moneda.']};
  const sorted=[...entries].sort((a,b)=>a[1]!-b[1]!);
  if(sorted[0][1]===sorted[1][1])return {winnerId:'',reasons:['Los menores costes totales están empatados.']};
  return {winnerId:sorted[0][0],reasons:['Menor coste total de las observaciones aportadas; no se ha verificado disponibilidad ni precio externo.']};
}
