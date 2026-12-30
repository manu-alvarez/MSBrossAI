"use client";
import {useEffect,useRef} from "react";
type Widget={render:(node:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
declare global {interface Window{turnstile?:Widget;eliteTurnstileReady?:()=>void}}
export function SearchVerification({siteKey,onToken,attempt}:{siteKey:string;onToken:(s:string)=>void;attempt:number}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!siteKey||!ref.current)return;
    let id:string|undefined,disposed=false;
    const render=()=>{if(!disposed&&ref.current&&window.turnstile&&!id)id=window.turnstile.render(ref.current,{sitekey:siteKey,action:"elite_search",callback:onToken,"expired-callback":()=>onToken(""),"error-callback":()=>onToken("")});};
    onToken("");
    if(window.turnstile)render();
    else {
      window.eliteTurnstileReady=render;
      if(!document.getElementById("elite-turnstile")){const s=document.createElement("script");s.id="elite-turnstile";s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=eliteTurnstileReady";s.async=true;s.defer=true;document.head.appendChild(s);}
    }
    return()=>{disposed=true;if(id)window.turnstile?.remove(id);};
  },[siteKey,onToken,attempt]);
  return <div ref={ref} aria-label="Verificación de búsqueda"/>;
}
