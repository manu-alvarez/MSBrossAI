import { useState, useEffect,useRef } from 'react';
import { ThemeProvider, CssBaseline, Box, AppBar, Toolbar, Typography, IconButton, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Avatar, Badge, Alert } from '@mui/material';
import { theme } from './theme';
import { api, getToken, setToken,isPractice } from './api/client';
import {practiceData,restorePractice,connectPracticeSync,practiceNotice} from './api/practice/store.mjs';
import {mountDemoSync} from './api/practice/demo-sync.mjs';
import {mountAssist} from './api/practice/public-assist.mjs';
import LoginScreen from './components/LoginScreen';
import Dashboard from './components/Dashboard';
import CheckListView from './components/CheckListView';
import ExpiryView from './components/ExpiryView';
import IncidentsView from './components/IncidentsView';
import TimesheetView from './components/TimesheetView';
import SettingsView from './components/SettingsView';

import DashboardIcon from '@mui/icons-material/Dashboard';
import ChecklistIcon from '@mui/icons-material/Checklist';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SettingsIcon from '@mui/icons-material/Settings';
import MenuIcon from '@mui/icons-material/Menu';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { id: 'checklist', label: 'Checklists', icon: <ChecklistIcon /> },
  { id: 'expiry', label: 'Caducidades', icon: <WarningAmberIcon /> },
  { id: 'incidents', label: 'Incidencias', icon: <ReportProblemIcon /> },
  { id: 'timesheet', label: 'Timesheet', icon: <AccessTimeIcon /> },
  { id: 'settings', label: 'Ajustes', icon: <SettingsIcon /> },
];

export default function App() {
  const [user, setUser] = useState<any>(isPractice?{name:'Espacio local',role:'practice'}:null);
  const [notice,setNotice]=useState(isPractice?practiceNotice():'');
  const practiceHost=useRef<HTMLDivElement>(null);
  const [view, setView] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if(isPractice){setChecking(false);return;}
    const token = getToken();
    if (token) {
      api.me().then(u => setUser(u)).catch(() => { setToken(null); }).finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []);

  useEffect(()=>{if(!isPractice||checking||!practiceHost.current)return;const host=practiceHost.current;const sync=mountDemoSync({target:host,getData:practiceData,applyData:restorePractice});connectPracticeSync(sync);const assist=mountAssist({target:host,app:'gas-station',title:'Ayuda de gestión de turno',accent:'#ff6600'});const onNotice=(event:Event)=>setNotice((event as CustomEvent<string>).detail);window.addEventListener('gasstation-notice',onNotice);return()=>{connectPracticeSync(null);sync.dispose();assist.remove();window.removeEventListener('gasstation-notice',onNotice);};},[checking]);

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <Dashboard user={user} onNavigate={v => { setView(v); setDrawerOpen(false); }} />;
      case 'checklist': return <CheckListView />;
      case 'expiry': return <ExpiryView />;
      case 'incidents': return <IncidentsView />;
      case 'timesheet': return <TimesheetView />;
      case 'settings': return <SettingsView user={user} onLogout={() => { setToken(null); setUser(null); }} />;
      default: return <Dashboard user={user} onNavigate={v => setView(v)} />;
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {checking ? null : !user ? (
        isPractice?<Alert severity="info">Abre el espacio local desde su inicio.</Alert>:<LoginScreen onLogin={u => setUser(u)} />
      ) : (
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
        <AppBar position="fixed" sx={{ bgcolor: 'background.paper', borderBottom: '1px solid rgba(255,102,0,0.2)', boxShadow: 'none' }}>
          <Toolbar>
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ flex: 1, fontWeight: 700, color: 'primary.main' }}>
              Gas Station {isPractice?'· Local':''}
            </Typography>
            <Badge overlap="circular" anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32, fontSize: 14, fontWeight: 700 }}>
                {user.name?.charAt(0).toUpperCase()}
              </Avatar>
            </Badge>
          </Toolbar>
        </AppBar>

        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} sx={{ '& .MuiDrawer-paper': { bgcolor: 'background.paper', borderRight: '1px solid rgba(255,102,0,0.1)', width: 250 } }}>
          <Toolbar>
            <Typography variant="h6" sx={{ fontWeight: 700 }} color="primary.main">Gas Station</Typography>
          </Toolbar>
          <List>
            {navItems.map(item => (
              <ListItemButton key={item.id} selected={view === item.id} onClick={() => { setView(item.id); setDrawerOpen(false); }}
                sx={{ mx: 1, borderRadius: 2, mb: 0.5, '&.Mui-selected': { bgcolor: 'rgba(255,102,0,0.12)' } }}>
                <ListItemIcon sx={{ color: view === item.id ? 'primary.main' : 'text.secondary', minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        </Drawer>

        <Box component="main" sx={{ flex: 1, mt: '64px', p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto', width: '100%' }}>
          {isPractice&&<><Alert severity="info" sx={{mb:2}}>Espacio local sin cuenta. Introduce tus propios registros; se guardan en este navegador. La base de producción no está conectada. La copia sincronizada es opcional.</Alert>{notice&&<Alert severity="warning" sx={{mb:2}}>{notice}</Alert>}<div ref={practiceHost}/></>}
          {renderView()}
        </Box>
        </Box>
      )}
    </ThemeProvider>
  );
}
