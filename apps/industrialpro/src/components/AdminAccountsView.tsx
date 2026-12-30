import {useState} from 'react';
import {Alert,Box,Button,Card,Stack,TextField,Typography} from '@mui/material';
import api from '../api/client';

export default function AdminAccountsView(){
  const [name,setName]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const create=async()=>{
    if(!name.trim()||name.trim().length>100||password.length<12||password!==confirm){setError('Introduce un nombre y una contraseña de al menos 12 caracteres, confirmada.');return;}
    setBusy(true);setError('');setMessage('');
    try{
      const result=await api.post('/auth/register',{name:name.trim(),password,role:'operator'});
      if(result.data?.user?.role!=='operator')throw new Error('Respuesta inesperada');
      setMessage('Cuenta de operador creada. Tu sesión de administración no cambia.');setName('');setPassword('');setConfirm('');
    }catch(e:any){setError(typeof e.response?.data?.detail==='string'?e.response.data.detail:'No se pudo crear la cuenta.');}
    finally{setBusy(false);}
  };
  const exportData=async()=>{
    setBusy(true);setError('');setMessage('');
    try{
      const result=await api.get('/export');
      const url=URL.createObjectURL(new Blob([JSON.stringify(result.data,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='industrialpro-datos-operativos.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage('Exportación operativa descargada en este dispositivo. No incluye credenciales ni usuarios.');
    }catch{setError('No se pudo exportar. Confirma los permisos de administración.');}
    finally{setBusy(false);}
  };
  return <Stack spacing={2}><Typography variant="h4">Administración</Typography>
    {message&&<Alert severity="success">{message}</Alert>}{error&&<Alert severity="error">{error}</Alert>}
    <Card sx={{p:3}}><Stack spacing={2}><Typography variant="h6">Alta de operador</Typography>
      <Typography variant="body2" color="text.secondary">La cuenta nueva no tendrá privilegios de administración.</Typography>
      <TextField label="Nombre de operador" value={name} onChange={e=>setName(e.target.value)} autoComplete="off"/>
      <TextField label="Contraseña inicial" type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/>
      <TextField label="Confirmar contraseña" type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password"/>
      <Button variant="contained" disabled={busy} onClick={create}>Crear operador</Button>
    </Stack></Card>
    <Card sx={{p:3}}><Typography variant="h6">Exportación de datos operativos</Typography><Typography variant="body2" sx={{my:2}} color="text.secondary">Descarga explícita de datos operativos. No es una copia consistente de recuperación de toda la base; restauraciones requieren mantenimiento autorizado.</Typography><Box><Button variant="outlined" disabled={busy} onClick={exportData}>Exportar datos</Button></Box></Card>
  </Stack>;
}
