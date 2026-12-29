const BASE='https://msb-public-ai.manuelalvarezdianez.workers.dev';
interface TSWidget {render(el:HTMLElement,options:Record<string,unknown>):string;remove(id:string):void}
type TSWindow=Window & {turnstile?:TSWidget};
let loader:Promise<TSWidget>|undefined;
function loadWidget():Promise<TSWidget>{
 const existing=(window as TSWindow).turnstile;if(existing)return Promise.resolve(existing);
 if(loader)return loader;
 loader=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=()=>{const t=(window as TSWindow).turnstile;if(t)resolve(t);else{loader=undefined;reject(new Error('Verificación no disponible'));}};s.onerror=()=>{loader=undefined;s.remove();reject(new Error('No se pudo cargar la verificación'));};document.head.append(s)});return loader;
}
export async function publicAssist(text:string):Promise<{text:string;model:string}>{
 if(new TextEncoder().encode(text).length>6000)throw Error('El servicio gratuito admite 6000 bytes por consulta. Divide el texto y procesa cada parte desde el editor.');
 const status=await fetch(BASE+'/v1/status',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!status.ok)throw Error('IA pública no disponible');const info=await status.json();if(!info.enabled||!info.siteKey||!info.apps?.includes('traductor-pro'))throw Error('El modelo gratuito no está disponible ahora. Conserva el texto y prueba más tarde.');
 let dialog:HTMLDialogElement|undefined;let widget:string|undefined;let ts:TSWidget|undefined;
 try{return await new Promise((resolve,reject)=>{
  const d=document.createElement('dialog');dialog=d;d.setAttribute('aria-label','Consulta al traductor gratuito');Object.assign(d.style,{maxWidth:'min(92vw,460px)',border:'1px solid #34d399',borderRadius:'16px',padding:'22px',background:'#0a1013',color:'#f0fff8',boxShadow:'0 0 42px #34d39933'});
  const title=document.createElement('h2');title.textContent='Traductor IA · Free';const desc=document.createElement('p');desc.textContent='El texto que has seleccionado se enviará al modelo para procesarlo. No incluyas documentos confidenciales, datos personales ni claves. No se envían archivos.';
  const label=document.createElement('label');label.style.display='flex';label.style.gap='8px';const consent=document.createElement('input');consent.type='checkbox';label.append(consent,'Autorizo únicamente esta consulta de texto no sensible.');
  const verify=document.createElement('div');verify.style.margin='16px 0';const send=document.createElement('button');send.textContent='Procesar con IA';send.disabled=true;const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.style.marginLeft='12px';for(const b of [send,cancel])Object.assign(b.style,{padding:'12px',border:'1px solid #34d399',borderRadius:'10px',background:'#10261d',color:'white',cursor:'pointer'});const state=document.createElement('p');state.setAttribute('role','status');state.textContent='Verificando acceso…';
  d.append(title,desc,label,verify,send,cancel,state);document.body.append(d);d.showModal();let token='',busy=false,settled=false;
  const ready=()=>{send.disabled=busy||!token||!consent.checked;};const end=(error?:Error)=>{if(!settled){settled=true;reject(error||Error('Consulta cancelada'));}};
  consent.addEventListener('change',ready);d.addEventListener('cancel',e=>{e.preventDefault();if(!busy)end();});cancel.onclick=()=>{if(!busy)end();};
  loadWidget().then(t=>{if(settled)return;ts=t;widget=t.render(verify,{sitekey:info.siteKey,action:info.action||'msb_assist',callback:(value:string)=>{token=value;state.textContent='Acceso verificado. Puedes procesar el texto.';ready();},'expired-callback':()=>{token='';state.textContent='Verificación caducada. Vuelve a abrir la consulta.';ready();},'error-callback':()=>{token='';state.textContent='Verificación no disponible.';ready();}});}).catch(e=>{state.textContent=String(e.message||e);});
  send.onclick=async()=>{if(busy||!consent.checked||!token)return;busy=true;ready();cancel.disabled=true;state.textContent='Procesando texto…';try{const r=await fetch(BASE+'/v1/assist',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(65000),body:JSON.stringify({app:'traductor-pro',task:'assist',text,consent:true,turnstileToken:token})});const out=await r.json();if(!r.ok||!out.ok||typeof out.text!=='string'||!out.text.trim())throw Error(r.status===429?'Cuota gratuita agotada. El texto sigue en el editor.':`No se recibió respuesta del modelo (${r.status}).`);settled=true;resolve({text:out.text,model:out.model||'MSB Public AI Free'});}catch(e){end(e instanceof Error?e:Error(String(e)));}};
 });}finally{if(ts&&widget!==undefined)try{ts.remove(widget);}catch{}if(dialog?.open)dialog.close();dialog?.remove();}
}
