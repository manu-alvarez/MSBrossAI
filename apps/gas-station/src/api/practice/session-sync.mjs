// Anonymous capability, not a user account. No network before explicit consent.
export const SESSION_KEY='msbross:gas-station-public:sync:v1';
const API='https://gas-station-demo.manuelalvarezdianez.workers.dev/v1';
const fields={templates:['id','phase','task_name'],entries:['id','date','phase','template_id','completed','notes','template_name'],products:['id','name','category','description','unit'],batches:['id','product_id','batch_code','expiry_date','quantity','notes','product_name','days_left'],incidents:['id','category','description','status','urgency','created_at','resolved_at'],timesheet:['id','date','shift_type','start_time','end_time','break_minutes','notes']};
// Never transmit photos, identities, private configuration, credentials or unknown fields.
// Local exports retain the full original store. Free-text fields require explicit non-personal consent.
export function remoteSnapshot(data){
 if(!data||typeof data!=='object')throw Error('Datos locales no válidos');
 const out={settings:{}};
 for(const [table,keys] of Object.entries(fields)){
  if(!Array.isArray(data[table])||data[table].length>300)throw Error('La copia supera la capacidad de registros del servidor');
  out[table]=data[table].map(row=>Object.fromEntries(keys.filter(k=>row[k]!==null&&row[k]!==undefined).map(k=>[k,row[k]])));
 }
 if(new TextEncoder().encode(JSON.stringify(out)).length>128*1024)throw Error('La copia supera el límite de tamaño del servidor');return out;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function readConfig(storage){try{const c=JSON.parse(storage.getItem(SESSION_KEY)||'null');return c?.consent===true&&/^[a-f0-9]{64}$/.test(c.token)&&Number.isSafeInteger(c.revision)&&c.revision>=0?c:null}catch{return null}}
export function createSessionSync({getData,hasLocalData=()=>true,applyData,base=API,storage=localStorage,transport=fetch,onStatus=()=>{},makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}){
 let config=readConfig(storage),pending=null,running=false,blocked=false,disposed=false;
 const state=()=>({enabled:!!config,running,blocked,paused:config?.paused===true});
 const status=(msg)=>{if(!disposed)onStatus(msg,state())};
 function persist(){storage.setItem(SESSION_KEY,JSON.stringify(config))}
 async function request(method,body){if(!config)throw Error('Sesión no configurada');const r=await transport(base+'/state',{method,headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});const o=await r.json();if(!r.ok)throw Object.assign(Error(o.error||'No disponible'),{status:r.status});return o;}
 function snapshot(){return remoteSnapshot(getData())}
 async function flush(){
  if(disposed||!config||blocked||config.paused===true||running||!pending)return;
  running=true;status('Guardando copia de respaldo…');
  try{while(pending&&config&&!disposed){const data=pending;pending=null;try{const r=await request('PUT',{consent:true,revision:config.revision,data});if(!Number.isSafeInteger(r.revision)||r.revision!==config.revision+1)throw Error('Respuesta inválida');config.revision=r.revision;config.dirty=!!pending;persist()}catch(e){if(e.status===409){try{const remote=await request('GET');if(remote.revision===config.revision+1&&remote.data&&same(remote.data,data)){config.revision=remote.revision;config.dirty=!!pending;persist();continue}}catch{}blocked=true}pending=pending||data;throw e}}
   status('Copia de respaldo sincronizada. Los archivos, datos personales y ajustes privados permanecen locales.');
  }catch(e){status(blocked?'La copia remota cambió. Tus registros locales están intactos; revisa la restauración.':'No se confirmó la copia. Tus registros siguen locales; se reintentará al recuperar conexión o al guardar de nuevo.')}
  finally{running=false;statusMessage()}
 }
 function statusMessage(){if(!disposed)onStatus(null,state())}
 async function start(){if(disposed||!config||running)return;running=true;status('Comprobando copia de respaldo…');try{const r=await request('GET');if(!Number.isSafeInteger(r.revision)||r.revision<0)throw Error('Respuesta inválida');if(r.revision!==config.revision){if(config.dirty===true&&config.paused!==true&&hasLocalData()&&r.revision===config.revision+1&&r.data&&same(r.data,snapshot())){config.revision=r.revision;config.dirty=false;persist();status('Copia de respaldo recuperada tras desconexión.');return}blocked=true;status('La revisión remota cambió. Mantén tus datos locales y revisa la copia antes de sincronizar.');return}if(config.paused===true){status('Importación local pendiente de revisión antes de sincronizar.');return}if(!hasLocalData()){blocked=!!r.data;status(blocked?'Hay una copia remota; restaúrala explícitamente antes de sobrescribir.':'No hay registros locales para copiar.');return}if(config.dirty===true){const data=snapshot();if(!r.data||!same(r.data,data))pending=data;else{config.dirty=false;persist()}}status('Copia de respaldo disponible.') }catch{status('Copia no disponible. Tus registros siguen locales.')}finally{running=false;statusMessage()}if(pending&&!blocked)await flush()}
 async function enable(){if(config||running||disposed)return;try{config={token:makeToken(),revision:0,consent:true,dirty:true};if(!/^[a-f0-9]{64}$/.test(config.token))throw Error('Sesión inválida');persist();pending=snapshot()}catch{config=null;storage.removeItem(SESSION_KEY);status('No se pudo preparar copia de respaldo; modo local.');return}await flush()}
 async function syncNow(){if(!config||blocked||disposed)return;try{config.paused=false;config.dirty=true;persist();pending=snapshot();await flush()}catch{status('No se preparó la copia; tus registros completos siguen locales.') }}
 function changed(){if(!config||blocked||config.paused===true||disposed)return;try{config.dirty=true;persist();pending=snapshot();void flush()}catch{status('La copia remota no admite estos registros. Exporta la copia local completa.') }}
 async function restore(){if(!config||running||disposed)return false;running=true;status('Comprobando copia remota…');try{const r=await request('GET');if(!r.data||!Number.isSafeInteger(r.revision)||r.revision<=0)throw Error('No hay copia válida');applyData(r.data);config.revision=r.revision;config.paused=false;config.dirty=false;persist();pending=null;blocked=false;status('Copia restaurada; respaldo local anterior conservado.');return true}catch{status('No se restauró ninguna copia. Tus registros locales se conservan.');return false}finally{running=false;statusMessage()}}
 async function forget(){if(!config||running||disposed)return false;running=true;try{await request('DELETE');config=null;pending=null;blocked=false;storage.removeItem(SESSION_KEY);status('Copia del servidor eliminada; modo local.');return true}catch{status('No se confirmó la eliminación. La copia local no cambia.');return false}finally{running=false;statusMessage()}}
 return {state,start,enable,syncNow,changed,restore,forget,pauseAfterImport(){if(config){const before=config.paused;config.paused=true;try{persist()}catch(e){config.paused=before;throw e}pending=null;status("Importación local conservada; revisa antes de sincronizar.")}},online(){if(!config||blocked||disposed)return;if(pending)void flush();else void start()},dispose(){disposed=true;pending=null}};
}
