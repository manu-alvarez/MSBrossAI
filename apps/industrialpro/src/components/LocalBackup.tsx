import {useState,useRef} from 'react';
import {Alert,Box,Button,Card,CardContent,Typography} from '@mui/material';
import {KEY,LEGACY_KEY,parseBackup,exportBackup,installBackup,recoverLegacy} from '../api/workspace-backup.mjs';
export default function LocalBackup({onRestore}:{onRestore:()=>void}){
 const [message,setMessage]=useState(''),[error,setError]=useState(false),[candidate,setCandidate]=useState<{raw:string,products:number,operations:number}|null>(null);
 const input=useRef<HTMLInputElement>(null);
 const fail=(e:unknown)=>{setError(true);setMessage(e instanceof Error?e.message:'No se pudo completar la operación.');setCandidate(null)};
 const prepare=(raw:string)=>{try{const data=parseBackup(raw);setCandidate({raw,products:data.products.length,operations:data.operations.length});setMessage('');}catch(e){fail(e)}};
 const download=()=>{try{const blob=new Blob([exportBackup(localStorage)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='industrialpro-copia-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);setError(false);setMessage('Copia preparada para descargar.')}catch(e){fail(e)}};
 const restore=()=>{if(!candidate)return;try{installBackup(localStorage,candidate.raw);setCandidate(null);setError(false);setMessage('Registros restaurados. Se conservó la copia anterior.');onRestore()}catch(e){fail(e)}};
 const localCandidate=(key:string)=>{try{const raw=key===LEGACY_KEY?recoverLegacy(localStorage):localStorage.getItem(key);if(!raw)throw Error('No hay una copia disponible en este navegador.');prepare(raw)}catch(e){fail(e)}};
 return <Card sx={{mt:3}}><CardContent><Typography variant="h6">Copias de seguridad</Typography><Typography variant="body2" color="text.secondary" sx={{mt:1}}>Exporta o recupera tus registros.</Typography><Box sx={{display:'flex',flexWrap:'wrap',gap:1,mt:2}}>
 <Button variant="outlined" onClick={download}>Exportar JSON</Button><Button variant="outlined" onClick={()=>input.current?.click()}>Importar copia</Button><Button variant="text" onClick={()=>localCandidate(LEGACY_KEY)}>Recuperar copia de versión anterior</Button><Button variant="text" onClick={()=>localCandidate(KEY+':previous')}>Deshacer última importación</Button>
 <input ref={input} type="file" accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>2_000_000)throw Error('Copia demasiado grande (máximo 2 MB).');prepare(await file.text())}catch(e){fail(e)}}}/></Box>
 {candidate&&<Alert severity="warning" sx={{mt:2}}>La copia contiene {candidate.products} productos y {candidate.operations} operaciones. Sustituirá los registros actuales del navegador; se conservará una copia del estado anterior.<Box sx={{display:'flex',gap:1,mt:1}}><Button onClick={()=>setCandidate(null)}>Cancelar</Button><Button variant="contained" onClick={restore}>Confirmar restauración</Button></Box></Alert>}
 {message&&<Alert severity={error?'error':'success'} sx={{mt:2}}>{message}</Alert>}
 <Box component="details" sx={{mt:2}}><Typography component="summary" variant="caption" color="text.secondary" sx={{cursor:"pointer"}}>Acerca de los registros</Typography><Typography variant="caption" color="text.secondary">La copia se guarda en el dispositivo. Este espacio registra estados manuales; no controla equipos ni se conecta a sensores o a la base de producción.</Typography></Box></CardContent></Card>;
}
