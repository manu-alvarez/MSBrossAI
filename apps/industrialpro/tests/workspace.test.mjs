import test from 'node:test';import assert from 'node:assert/strict';import {createWorkspace} from '../src/api/workspace.mjs';
test('empty local workspace, CRUD and timer persistence, no private access',async()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};let now=Date.now(); let api=createWorkspace(storage,()=>now);
 assert.deepEqual((await api.get('/products')).data,[]);const p=(await api.post('/products',{name:'Fixture',category:'Zumos',color:'#112233'})).data;
 const op=(await api.post('/operations',{name:'Registro de prueba',product_id:p.id})).data;
 await api.put('/valves/'+op.valves[0].id,{status:'open'});await api.put('/pumps/'+op.pumps[0].id,{status:'running',rpm:1450});await api.put('/checklists/'+op.checklists[0].id,{checked:1});
 const t=(await api.post('/operations/'+op.id+'/timers',{name:'Minuto',duration_seconds:60})).data;await api.put('/timers/'+t.id,{is_running:1,elapsed_seconds:0});now+=61000;
 assert.equal((await api.get('/timers/check')).data.finished.length,1);api=createWorkspace(storage,()=>now);
 const r=(await api.get('/operations')).data[0];assert.equal(r.timers[0].elapsed_seconds,60);assert.equal(r.pumps[0].rpm,0);assert.equal(r.valves[0].status,'open');
 await api.put('/operations/'+op.id,{status:'completed'});assert.equal((await api.get('/operations?status=completed')).data.length,1);
 await assert.rejects(api.delete('/products/'+p.id));await assert.rejects(api.post('/auth/register',{}));await assert.rejects(api.get('/auth/me'));
});
