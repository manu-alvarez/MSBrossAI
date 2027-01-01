const ENDPOINT='https://msb-public-ai.manuelalvarezdianez.workers.dev';
let scriptPromise;
const element=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
const modelList=(v)=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.length>0&&x.length<=160):[];
async function status(app){const res=await fetch(ENDPOINT+'/v1/status?app='+encodeURIComponent(app),{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)});if(!res.ok)throw Error('Servicio no disponible');const data=await res.json();if(data.enabled!==true||!Array.isArray(data.apps)||!data.apps.includes(app)||data.action!=='msb_assist'||typeof data.siteKey!=='string'||!/^[-\w]{6,120}$/.test(data.siteKey))throw Error('Servicio no configurado');const models=modelList(data.models);if(!models.length)throw Error('Servicio no configurado');const sharedModels=data.sharedRoutingConfigured===true&&Array.isArray(data.sharedApps)&&data.sharedApps.includes(app)?modelList(data.sharedModels):[];return {siteKey:data.siteKey,models,sharedModels}}
async function load(){if(globalThis.turnstile)return;if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('No se pudo cargar la verificación.'));document.head.append(s)}).catch(e=>{scriptPromise=null;throw e});await scriptPromise}
export function mountAssist({target,app,title,accent='#76e3ed',context='',question='',fixed=false}){
 const panel=element('details');Object.assign(panel.style,{border:'1px solid '+accent,borderRadius:'12px',padding:'12px',background:'#111820',color:'#f5f7fa',maxWidth:'460px',margin:'1rem 0',...(fixed?{position:'fixed',bottom:'12px',right:'12px',zIndex:'1200',width:'min(440px,calc(100vw - 24px))',maxHeight:'75vh',overflow:'auto'}:{})});
 const summary=element('summary',title+' · consulta opcional');summary.style.cssText='cursor:pointer;font-weight:700;color:'+accent;panel.append(summary);
 const content=element('div');content.hidden=true;panel.append(content);target.append(panel);
 let loaded=false;panel.addEventListener('toggle',async()=>{if(!panel.open||loaded)return;loaded=true;content.hidden=false;const note=element('p','Comprobando disponibilidad gratuita…');content.append(note);let availability;try{availability=await status(app)}catch{note.textContent='La ayuda IA no está disponible ahora. Las funciones locales continúan operativas.';return}
 note.textContent='Consulta orientativa. No envíes datos personales, expedientes, credenciales ni datos de operaciones reales. Solo se transmite el texto con tu consentimiento.';
 const input=element('textarea');input.maxLength=1200;input.rows=4;input.placeholder='Escribe una consulta general';input.setAttribute('aria-label','Consulta al asistente');input.style.cssText='width:100%;box-sizing:border-box;padding:.7rem;background:#0b0f14;border:1px solid #57616a;color:#fff;border-radius:8px;';if(question){input.value=question;input.readOnly=true}content.append(input);if(context){const preview=element('p','Contexto público incluido: '+context);preview.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:.85rem';content.append(preview);}
 const checkbox=element('input');checkbox.type='checkbox';const label=element('label');label.style.cssText='display:flex;align-items:flex-start;gap:.45rem;margin:.75rem 0';label.append(checkbox,document.createTextNode('Autorizo enviar esta consulta pública y su contexto no personal al servicio IA.'));content.append(label);const shared=element('input');shared.type='checkbox';const sharedLabel=element('label');sharedLabel.style.cssText='display:flex;align-items:flex-start;gap:.45rem;margin:.75rem 0';sharedLabel.append(shared,document.createTextNode('Permito también que, si no hay capacidad gratuita principal, esta misma consulta de texto no personal se envíe a modelos gratuitos compartidos de otros proveedores. No se envían archivos, datos de cuenta, historial ni registros de operaciones.'));sharedLabel.hidden=!availability.sharedModels.length;if(sharedLabel.hidden)sharedLabel.style.display='none';content.append(sharedLabel);
 const action=element('button','Consultar con IA');action.type='button';action.disabled=true;action.style.cssText='padding:.65rem .85rem;border:1px solid '+accent+';background:#101820;color:#fff;border-radius:8px;cursor:pointer';content.append(action);const challenge=element('div');const result=element('p');result.setAttribute('role','status');result.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55';content.append(challenge,result);let busy=false,id=null;
 const update=()=>action.disabled=busy||!checkbox.checked||!input.value.trim();checkbox.addEventListener('change',update);input.addEventListener('input',update);update();
 action.addEventListener('click',async()=>{
  if(action.disabled)return;
  const submitted=(context?context+'\nConsulta: ':'')+input.value.trim();
  if(new TextEncoder().encode(submitted).length>6000){result.textContent='Consulta demasiado extensa.';return;}
  const sharedConsent=shared.checked&&availability.sharedModels.length>0;
  busy=true;input.disabled=true;checkbox.disabled=true;shared.disabled=true;update();result.textContent='Preparando verificación…';
  let dispatched=false;
  const reset=()=>{busy=false;input.disabled=false;checkbox.disabled=false;shared.disabled=false;checkbox.checked=false;shared.checked=false;update();if(id!==null){globalThis.turnstile.remove(id);id=null}};
  try{
   availability=await status(app);
   if(sharedConsent&&!availability.sharedModels.length)throw Error('La ruta gratuita compartida ya no está disponible. Revisa tu consentimiento.');
   await load();if(id!==null)globalThis.turnstile.remove(id);
   id=globalThis.turnstile.render(challenge,{sitekey:availability.siteKey,action:'msb_assist',theme:'dark',callback:async token=>{
    if(!busy||dispatched)return;dispatched=true;
    try{result.textContent='Consultando…';const payload={app,task:'assist',text:submitted,consent:true,turnstileToken:token,...(sharedConsent?{sharedConsent:true}:{})};const res=await fetch(ENDPOINT+'/v1/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',redirect:'error',signal:AbortSignal.timeout(60000)});
     if(!res.ok)throw Error(res.status===429?'Cuota gratuita agotada.':res.status===403?'Verificación no válida.':'Ayuda IA no disponible ahora.');
     const data=await res.json();const allowed=[...availability.models,...(sharedConsent?availability.sharedModels:[])];if(data.ok!==true||data.app!==app||data.task!=='assist'||typeof data.text!=='string'||typeof data.model!=='string'||!allowed.includes(data.model))throw Error('Respuesta no válida.');result.textContent='Orientación IA · '+data.model+'\n'+data.text;
    }catch(e){result.textContent=e.message||'No se obtuvo una respuesta.'}finally{reset()}
   },'error-callback':()=>{if(!dispatched){result.textContent='Verificación no disponible.';reset()}},'expired-callback':()=>{if(!dispatched){result.textContent='Verificación caducada.';reset()}}});result.textContent='Completa la verificación para enviar la consulta.';
  }catch(e){result.textContent=e.message||'Ayuda IA no disponible.';reset()}
 });
 });return panel;
}
