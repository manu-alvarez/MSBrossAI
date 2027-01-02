import {toneParts} from './galaxy-core.module.js';
export function toneGlyph(tone){
 const parts=toneParts(tone),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 32 24');svg.classList.add('tone-glyph');
 svg.setAttribute('role','img');svg.setAttribute('aria-label','Tono '+tone);svg.setAttribute('fill','currentColor');
 if(!parts)return svg;
 const {dots,bars}=parts;
 const rect=(y)=>{const r=document.createElementNS(ns,'rect');r.setAttribute('x','5');r.setAttribute('y',String(y));r.setAttribute('width','22');r.setAttribute('height','3.5');r.setAttribute('rx','1');svg.append(r)};
 for(let i=0;i<dots;i++){const c=document.createElementNS(ns,'circle');c.setAttribute('cx',String(16+(i-(dots-1)/2)*5.5));c.setAttribute('cy',bars?'4':'11');c.setAttribute('r','1.75');svg.append(c)}
 for(let i=0;i<bars;i++)rect((dots?9:(bars===1?10:6))+i*6);
 return svg;
}
