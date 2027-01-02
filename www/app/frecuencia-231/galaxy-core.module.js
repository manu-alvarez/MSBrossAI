import {kinInfo,kinNumber,localISO,parseDate,mod} from './core.module.js?v=1.4.0';
import {PSI} from './psi-data.module.js?v=1.4.0';
export const wrap=(v,n)=>mod(v-1,n)+1;
export const CASTLES=[['Rojo Oriental','Girar','Nacimiento y puesta en movimiento'],['Blanco Norte','Cruzar','Soltar y discernir'],['Azul Occidental','Quemar','Transformar y crear'],['Amarillo Sur','Dar','Integrar y madurar'],['Verde Central','Encantar','Reunir y trascender']];
export const ARCHETYPES=['Fuerza Primigenia','Suma Sacerdotisa','Soñador','Inocente','Iniciado Serpiente','Hierofante','Avatar','Artista','Sanadora','Compasivo','Ilusionista','Sabio','Profeta','Mago','Vidente','Descubridor','Navegante','Yogui','Cambiador de Mundos','Iluminado'];
export const GAP=Object.freeze(Object.entries(PSI).reduce((a,[,v])=>{a[v]=(a[v]||0)+1;return a},{}));
export function kinFor(seal,tone){for(let k=seal;k<=260;k+=20)if(wrap(k,13)===tone)return k;return null}
export function oracle(kin){const i=kinInfo(kin);if(!i)return null;const offsets=[0,12,4,16,8];const s=i.seal,t=i.tone;return {destino:i,guia:kinInfo(kinFor(wrap(s+offsets[(t-1)%5],20),t)),analogo:kinInfo(kinFor(wrap(19-s,20),t)),antipoda:kinInfo(kinFor(wrap(s+10,20),t)),oculto:kinInfo(261-kin)}}
export function psiFor(date){const d=parseDate(date);if(!d)return null;const key=date.slice(5);return PSI[key==='02-29'?'02-28':key]??null}
export function moonDate(date){const d=parseDate(date);if(!d)return null;if(date.slice(5)==='02-29')return {pause:true};if(date.slice(5)==='07-25')return {outOfTime:true};const y=d.getUTCFullYear(),start=parseDate(`${String(date.slice(5)>='07-26'?y:y-1).padStart(4,'0')}-07-26`);if(!start)return null;let offset=(d-start)/86400000;for(let yy=start.getUTCFullYear();yy<=d.getUTCFullYear();yy++){const leap=parseDate(`${String(yy).padStart(4,'0')}-02-29`);if(leap&&leap>=start&&leap<d)offset--}return {moon:Math.floor(offset/28)+1,day:offset%28+1,yearDay:offset+1,heptad:Math.floor(offset/7)+1,plasma:['Dali','Seli','Gamma','Kali','Alpha','Limi','Silio'][offset%7],yearStart:start.toISOString().slice(0,10)}}
export function nextReturn(kin,date=localISO(),dir=1){let d=parseDate(date);if(!kinInfo(kin)||!d||![1,-1].includes(dir))return null;for(let n=0;n<264;n++){d=new Date(d.getTime()+dir*86400000);const s=d.toISOString().slice(0,10);if(kinNumber(s)===kin)return s}return null}
export function personalYear(birth,date=localISO()){const b=parseDate(birth),d=parseDate(date);if(!b||!d||b>d||!kinNumber(birth))return null;const y=d.getUTCFullYear(),yearFor=yy=>`${String(yy).padStart(4,'0')}-${birth.slice(5)}`;let start=yearFor(y);if(start>date)start=yearFor(y-1);const kin=kinNumber(start);return {age:Number(start.slice(0,4))-b.getUTCFullYear(),start,kin,next:yearFor(Number(start.slice(0,4))+1)}}
export function birthWave(birth){let d=parseDate(birth);let n=kinNumber(birth);if(!d||!n)return null;let days=kinInfo(n).tone-1;while(days>0){d=new Date(d.getTime()-86400000);if(kinNumber(d.toISOString().slice(0,10))!==0)days--}const date=[];while(date.length<13){const s=d.toISOString().slice(0,10);if(kinNumber(s))date.push(s);d=new Date(d.getTime()+86400000)}return date}
export function digitRoot(value){const digits=String(value).replace(/\D/g,'');if(!digits)return null;const steps=[Array.from(digits).reduce((s,d)=>s+Number(d),0)];while(steps.at(-1)>9)steps.push(Array.from(String(steps.at(-1))).reduce((s,d)=>s+Number(d),0));return steps}
/** Harmonic module: 20 seals down, 13 consecutive columns left to right. */
export function matrixCell(row,column){
 if(!Number.isInteger(row)||row<1||row>20||!Number.isInteger(column)||column<1||column>13)return null;
 const kin=(column-1)*20+row;
 return {row,column,kin,tone:wrap(kin,13),portal:GAP[kin]===3,mystic:column===7,harmonic:Math.ceil(kin/4)};
}
export function toneParts(tone){
 if(!Number.isInteger(tone)||tone<1||tone>13)return null;
 return {dots:tone%5,bars:Math.floor(tone/5)};
}

// Recover the recurring annual cycle from the symbolic lunar position alone.
export function annualCycle(date=localISO()){
 const today=parseDate(date);if(!today)return null;
 const year=today.getUTCFullYear(),candidates=[];
 for(let y=year-2;y<=year+1;y++){
  for(let n=0;n<366;n++){
   const d=new Date(Date.UTC(y,0,1)+n*86400000);
   if(d.getUTCFullYear()!==y)break;
   const iso=d.toISOString().slice(0,10),m=moonDate(iso);
   if(m?.moon===11&&m.day===28){candidates.push(iso);break}
  }
 }
 const start=candidates.filter(d=>d<=date).at(-1),next=candidates.find(d=>d>date);
 return start&&next?{start,next,kin:kinNumber(start)}:null
}
