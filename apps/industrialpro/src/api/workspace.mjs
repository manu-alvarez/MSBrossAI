// Device-local operational records, no hardware or remote database access.
export function createWorkspace(storage, now=()=>Date.now()){
 const key='industrialpro:workspace:v1';
 const empty=()=>({products:[],operations:[],next:1});
 const read=()=>{const raw=storage.getItem(key);if(!raw)return empty();const s=JSON.parse(raw);if(!Array.isArray(s.products)||!Array.isArray(s.operations)||!Number.isSafeInteger(s.next))throw Error('Datos locales inválidos; no se sobrescribirán');return s;};
 const save=s=>storage.setItem(key,JSON.stringify(s));
 const name=v=>{if(typeof v!=='string'||!v.trim()||v.length>300)throw Error('Nombre no válido');return v.trim()};
 const stamp=()=>new Date(now()).toISOString();
 const get=(list,id)=>{const r=list.find(x=>x.id===Number(id));if(!r)throw Error('Registro no encontrado');return r};
 const count=(s)=>{const timers=s.operations.flatMap(x=>x.timers);return {total_operations:s.operations.length,running_operations:s.operations.filter(x=>x.status==='running').length,completed_operations:s.operations.filter(x=>x.status==='completed').length,active_timers:timers.filter(x=>x.is_running).length,total_timers:timers.length}};
 const tick=(s)=>{const finished=[];for(const op of s.operations.filter(x=>x.status==='running'))for(const t of op.timers){if(t.is_running&&t.last_tick){const elapsed=Math.max(0,Math.floor((now()-Date.parse(t.last_tick))/1000));if(elapsed){t.elapsed_seconds=Math.min(t.duration_seconds,t.elapsed_seconds+elapsed);t.last_tick=new Date(Date.parse(t.last_tick)+elapsed*1000).toISOString();if(t.elapsed_seconds>=t.duration_seconds){t.is_running=0;finished.push({timer_name:t.name,operation_name:op.name,timer_id:t.id})}}}}return finished};
 async function req(method,url,body={}){
  const u=new URL(url,'https://local.invalid');const p=u.pathname.split('/').filter(Boolean);const s=read();const next=()=>s.next++;let data;
  if(method==='GET'&&u.pathname==='/stats')return {data:count(s)};
  if(method==='GET'&&u.pathname==='/products')return {data:s.products};
  if(method==='GET'&&u.pathname==='/operations')return {data:s.operations.filter(x=>!u.searchParams.get('status')||x.status===u.searchParams.get('status')).slice().reverse().map(x=>({...x,product_name:s.products.find(y=>y.id===x.product_id)?.name||x.product_name}))};
  if(method==='GET'&&u.pathname==='/timers/check'){const finished=tick(s);save(s);return {data:{finished}}}
  if(p[0]==='products'){
   if(method==='POST'||method==='PUT'){const row={name:name(body.name),category:name(body.category),color:/^#[0-9a-f]{6}$/i.test(body.color)?body.color:'#3b82f6'};if(method==='POST'){data={...row,id:next()};s.products.push(data)}else{data=get(s.products,p[1]);Object.assign(data,row)}}
   else if(method==='DELETE'){if(s.operations.some(o=>o.product_id===Number(p[1])))throw Error('Producto con operaciones asociadas');get(s.products,p[1]);s.products=s.products.filter(x=>x.id!==Number(p[1]));data={status:'deleted'}}else throw Error('Operación no disponible');
  }else if(p[0]==='operations'&&method==='POST'&&!p[1]){
   const product=get(s.products,body.product_id);
   data={id:next(),name:name(body.name),product_id:product.id,product_name:product.name,status:'running',created_at:stamp(),start_time:stamp(),timers:[],valves:[],pumps:[],checklists:[]};
   for(const v of ['V-001 Entrada','V-002 Pasteurizador','V-003 Salida','V-004 Seguridad'])data.valves.push({id:next(),name:v,status:'closed'});
   for(const v of ['B-001 Alimentación','B-002 Transferencia'])data.pumps.push({id:next(),name:v,status:'stopped',rpm:0});
   for(const v of ['Revisar válvulas de entrada','Verificar presión de bombas','Controlar tiempos de pasteurización','Comprobar temperatura de entrada','Verificar nivel de tanques','Revisar filtros de malla','Comprobar válvulas de seguridad','Verificar bombas de transferencia','Controlar tiempos de concentración','Revisar sistema CIP'])data.checklists.push({id:next(),text:v,checked:0});
   s.operations.push(data);
  }else if(p[0]==='operations'&&method==='PUT'&&p.length===2){
   data=get(s.operations,p[1]);if(body.status!=='completed'||data.status!=='running')throw Error('Estado no válido');tick(s);data.status='completed';data.end_time=stamp();for(const t of data.timers)t.is_running=0;
  }else if(p[0]==='operations'&&method==='POST'&&p.length===3){
   const op=get(s.operations,p[1]);if(op.status!=='running')throw Error('Operación completada');
   if(p[2]==='timers'){if(!Number.isFinite(body.duration_seconds)||body.duration_seconds<1||body.duration_seconds>86400*30)throw Error('Duración no válida');data={id:next(),name:name(body.name),duration_seconds:Math.round(body.duration_seconds),elapsed_seconds:0,is_running:0,last_tick:null}}
   else if(p[2]==='valves')data={id:next(),name:name(body.name),status:'closed'};
   else if(p[2]==='pumps')data={id:next(),name:name(body.name),status:'stopped',rpm:0};
   else throw Error('Operación no disponible');
   op[p[2]].push(data);
  }else if(['timers','valves','pumps','checklists'].includes(p[0])&&method==='PUT'){
   const op=s.operations.find(x=>x[p[0]].some(y=>y.id===Number(p[1])));if(!op||op.status!=='running')throw Error('Operación no disponible');data=get(op[p[0]],p[1]);
   if(p[0]==='timers'){tick(s);if(body.elapsed_seconds===0&&!body.is_running)data.elapsed_seconds=0;else if(data.elapsed_seconds>=data.duration_seconds&&body.is_running)data.elapsed_seconds=0;data.is_running=body.is_running?1:0;data.last_tick=stamp()}
   if(p[0]==='valves'){if(!['open','closed','maintenance'].includes(body.status))throw Error('Estado no válido');data.status=body.status}
   if(p[0]==='pumps'){if(!['running','stopped'].includes(body.status))throw Error('Estado no válido');data.status=body.status;data.rpm=0}
   if(p[0]==='checklists')data.checked=body.checked?1:0;
  }else throw Error('No disponible sin sesión de gestión');
  save(s);return {data:structuredClone(data)};
 }
 return {get:url=>req('GET',url),post:(url,body)=>req('POST',url,body),put:(url,body)=>req('PUT',url,body),delete:url=>req('DELETE',url)};
}
