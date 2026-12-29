import React from 'react';
import { Box, Typography, Paper, TextField, Switch, FormControlLabel, Button } from '@mui/material';
import { motion } from 'framer-motion';
import { useTaskStore, playNotificationSound, type Task, type Category } from '../store/taskStore';
import { Smartphone, BellRing } from 'lucide-react';

const Settings: React.FC = () => {
  const { settings, updateSettings } = useTaskStore();
  const [backupStatus, setBackupStatus] = React.useState('');
  function exportBackup() {
    const {tasks,categories} = useTaskStore.getState();
    const blob = new Blob([JSON.stringify({version:1,tasks,categories},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='taskflow-backup.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setBackupStatus('Copia creada; guárdala en un lugar privado. No incluye teléfonos ni claves.');
  }
  async function importBackup(file?:File) {
    if(!file)return;
    try {
      if(file.size>5_000_000)throw Error('Archivo demasiado grande');
      const d=JSON.parse(await file.text());
      if(d.version!==1||!Array.isArray(d.tasks)||!Array.isArray(d.categories)||d.tasks.length>10000||d.categories.length>500)throw Error('Formato de copia no válido');
      const str=(v:unknown,n=10000):v is string=>typeof v==='string'&&v.length<=n;
      const categories:Category[]=d.categories.map((x:Category)=>{
        if(!x||!str(x.id,200)||!str(x.name,100)||!str(x.icon,25)||!/^#[0-9a-f]{6}$/i.test(x.color))throw Error('Categoría inválida');
        return {id:x.id,name:x.name,color:x.color,icon:x.icon};
      });
      const ids=new Set(categories.map(c=>c.id));
      if(ids.size!==categories.length||!ids.has('all'))throw Error('Categorías duplicadas o incompletas');
      const tasks:Task[]=d.tasks.map((x:Task)=>{
        if(!x||!str(x.id,200)||!str(x.title,500)||!str(x.description)||!ids.has(x.categoryId)||!['low','medium','high'].includes(x.priority)||!['pending','in_progress','completed'].includes(x.status)||!str(x.createdAt,50)||!str(x.updatedAt,50)||!Number.isFinite(x.order)||(x.dueDate!==undefined&&!str(x.dueDate,50))||(x.reminderTime!==undefined&&(!str(x.reminderTime,50)||!Number.isFinite(Date.parse(x.reminderTime))))||(x.reminderSent!==undefined&&typeof x.reminderSent!=='boolean'))throw Error('Tarea inválida');
        return {id:x.id,title:x.title,description:x.description,categoryId:x.categoryId,priority:x.priority,status:x.status,createdAt:x.createdAt,updatedAt:x.updatedAt,dueDate:x.dueDate,order:x.order,reminderTime:x.reminderTime,reminderSent:x.reminderSent===true||Boolean(x.reminderTime&&Date.parse(x.reminderTime)<Date.now()+60000)};
      });
      if(new Set(tasks.map(t=>t.id)).size!==tasks.length)throw Error('Tareas duplicadas');
      if(!window.confirm('¿Sustituir las tareas y categorías de este dispositivo? Puedes exportar una copia antes. Los recordatorios futuros respetarán los ajustes actuales; los vencidos no se reenviarán.'))return;
      useTaskStore.setState({tasks,categories});
      setBackupStatus('Copia restaurada en este dispositivo. Las credenciales y ajustes se conservaron.');
    }catch(error){setBackupStatus(error instanceof Error?error.message:'No se pudo importar');}
  }



  const handleSave = () => {
    // We already update in real time, but a visual save gives confidence.
    alert('Configuración de WhatsApp guardada correctamente en su dispositivo.');
  };

  return (
    <Box sx={{ flexGrow: 1, maxWidth: 800, mx: 'auto', w: '100%' }}>
      <Typography variant="h3" color="primary" sx={{ mb: 4, fontWeight: 800 }}>Ajustes</Typography>

      <Paper sx={{p:{xs:2,md:4},mb:4}}>
        <Typography variant="h5" sx={{fontWeight:700,mb:1}}>Copia local de seguridad</Typography>
        <Typography variant="body2" color="text.secondary" sx={{mb:2}}>Las tareas se guardan en este navegador. Exporta o restaura un JSON para trasladarlas a otro dispositivo. No se envían a ningún servidor.</Typography>
        <Box sx={{display:'flex',gap:2,flexWrap:'wrap'}}>
          <Button variant="contained" onClick={exportBackup}>Exportar copia</Button>
          <Button variant="outlined" component="label">Importar copia<input hidden type="file" accept=".json,application/json" onChange={e=>{void importBackup(e.target.files?.[0]);e.target.value='';}}/></Button>
        </Box>
        <Typography role="status" variant="body2" sx={{mt:2}}>{backupStatus}</Typography>
      </Paper>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Paper sx={{ p: 4, mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'primary.main', color: '#000' }}>
              <BellRing />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>Experiencia Sensorial</Typography>
          </Box>
          <FormControlLabel
            control={
              <Switch 
                color="primary" 
                checked={settings.soundEnabled} 
                onChange={(e) => {
                  const enabled = e.target.checked;
                  updateSettings({ soundEnabled: enabled });
                  if (enabled) {
                    playNotificationSound();
                  }
                }} 
              />
            }
            label="Efectos de Sonido"
          />
        </Paper>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
        <Paper sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'secondary.main', color: '#fff' }}>
              <Smartphone />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>WhatsApp & CallMeBot</Typography>
              <Typography variant="body2" color="text.secondary">Recibe notificaciones en tu móvil</Typography>
            </Box>
          </Box>

          <FormControlLabel
            control={<Switch color="secondary" checked={settings.whatsappEnabled} onChange={(e) => updateSettings({ whatsappEnabled: e.target.checked })} />}
            label="Activar Conexión CallMeBot"
            sx={{ mb: 3 }}
          />

          {settings.whatsappEnabled && (
            <Box sx={{ pl: { xs: 0, md: 3 }, borderLeft: { xs: 'none', md: '2px solid rgba(255,0,228,0.3)' } }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
                ⚠️ Importante: Los teléfonos deben llevar el prefijo +34, seguidos del número sin ningún espacio (Ej: +34651352065).
              </Typography>

              {/* Usuario 1 */}
              <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 700, mb: 2 }}>Usuario Principal</Typography>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 4 }}>
                <TextField 
                  fullWidth 
                  label="Teléfono (+34 sin espacios)" 
                  variant="outlined" 
                  value={settings.whatsappPhone1}
                  onChange={(e) => updateSettings({ whatsappPhone1: e.target.value })}
                />
                <TextField 
                  fullWidth 
                  label="API Key de CallMeBot" 
                  variant="outlined" 
                  type="password"
                  value={settings.whatsappApiKey1}
                  onChange={(e) => updateSettings({ whatsappApiKey1: e.target.value })}
                />
              </Box>

              {/* Usuario 2 */}
              <Typography variant="subtitle1" color="secondary" sx={{ fontWeight: 700, mb: 2 }}>Usuario Secundario</Typography>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 4 }}>
                <TextField 
                  fullWidth 
                  label="Teléfono (+34 sin espacios)" 
                  variant="outlined" 
                  value={settings.whatsappPhone2}
                  onChange={(e) => updateSettings({ whatsappPhone2: e.target.value })}
                />
                <TextField 
                  fullWidth 
                  label="API Key de CallMeBot" 
                  variant="outlined" 
                  type="password"
                  value={settings.whatsappApiKey2}
                  onChange={(e) => updateSettings({ whatsappApiKey2: e.target.value })}
                />
              </Box>

              <Button variant="contained" color="primary" onClick={handleSave} size="large" fullWidth>
                Guardar Configuración WhatsApp
              </Button>
            </Box>
          )}
        </Paper>
      </motion.div>
    </Box>
  );
};

export default Settings;
