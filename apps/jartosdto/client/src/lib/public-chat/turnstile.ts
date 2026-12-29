export interface Turnstile{render(el:HTMLElement,options:{sitekey:string;action:string;callback:(token:string)=>void;'expired-callback':()=>void;'error-callback':()=>void}):string;remove(id:string):void;reset(id:string):void}
let loading:Promise<Turnstile>|undefined;
export function loadTurnstile():Promise<Turnstile>{
 const w=window as Window&{turnstile?:Turnstile};if(w.turnstile)return Promise.resolve(w.turnstile);if(loading)return loading;
 loading=new Promise<Turnstile>((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;s.onload=()=>w.turnstile?resolve(w.turnstile):reject(Error('Verificación no disponible.'));s.onerror=()=>{s.remove();reject(Error('No se pudo cargar Turnstile.'));};document.head.append(s);}).catch(e=>{loading=undefined;throw e;});return loading;
}
