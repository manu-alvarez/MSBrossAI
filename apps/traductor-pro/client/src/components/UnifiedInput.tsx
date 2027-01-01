import { useState, useRef, useEffect } from 'react';
import { Box, TextField, IconButton, CircularProgress, Alert, Tooltip, Stack, Typography } from '@mui/material';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import ImageIcon from '@mui/icons-material/Image';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import { extractText } from '../api';

interface Props {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  spokenLanguage?:string;
  onDerivedInput?:()=>void;
}

type SpeechResult={results:ArrayLike<ArrayLike<{transcript:string}>>};
interface Recognition{lang:string;continuous:boolean;interimResults:boolean;onresult:(e:SpeechResult)=>void;onerror:(e:{error:string})=>void;onend:()=>void;start():void;stop():void;abort():void}
type SpeechWindow=Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
export default function UnifiedInput({ value, onChange, disabled, spokenLanguage, onDerivedInput }: Props) {
  const recognition=useRef<Recognition|null>(null);const [listening,setListening]=useState(false);
  useEffect(()=>()=>{recognition.current?.abort();},[]);
  const [extracting, setExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const voice=()=>{
    if(listening){recognition.current?.stop();return;}
    const w=window as SpeechWindow;const SR=w.SpeechRecognition||w.webkitSpeechRecognition;
    if(!SR){setErrorMsg('El reconocimiento de voz no está disponible en este navegador. Escribe el texto o usa el teclado de dictado del dispositivo.');return;}
    const r=new SR();recognition.current=r;r.lang=spokenLanguage&&spokenLanguage!=='auto'?spokenLanguage:navigator.language;r.continuous=false;r.interimResults=false;
    r.onresult=e=>{const transcript=Array.from(e.results).map(x=>x[0]?.transcript||'').join(' ');if(transcript.trim()){onDerivedInput?.();onChange(value+(value?' ':'')+transcript);}};r.onerror=e=>{setErrorMsg('No se pudo reconocer voz: '+e.error);setListening(false);};r.onend=()=>setListening(false);
    try{r.start();setListening(true);setErrorMsg('Dictado activo. El navegador puede usar su servicio de reconocimiento de voz.');}catch{setErrorMsg('No se pudo iniciar el micrófono.');}
  };

  const handleDocumentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setExtracting(true);
    try {
      const texto = await extractText(file);
      if (texto.trim()) {onDerivedInput?.();onChange(texto);}
      else setErrorMsg('No se pudo extraer texto del documento.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al extraer texto');
    } finally {
      setExtracting(false);
      e.target.value = '';
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setExtracting(true);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('spa+eng', 1, { logger: () => {} });
      const { data } = await worker.recognize(file);
      await worker.terminate();
      if (data.text.trim()) {onDerivedInput?.();onChange(data.text);}
      else setErrorMsg('No se pudo extraer texto de la imagen.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error en OCR');
    } finally {
      setExtracting(false);
      e.target.value = '';
    }
  };

  return (
    <Box sx={{ position: 'relative' }}>
      <TextField
        fullWidth multiline minRows={8} maxRows={20}
        label="Texto de entrada"
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled || extracting}
        sx={{ '& .MuiOutlinedInput-root': { p: { xs: 2, md: 3 } } }}
      />

      <Stack direction="row" spacing={1} sx={{ position: 'absolute', bottom: 12, right: 12, zIndex: 1, alignItems: 'center' }}>
        {extracting && <CircularProgress size={24} />}
        <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
          {value.length} caracteres
        </Typography>
        <Tooltip title={listening?'Detener dictado':'Dictar texto con reconocimiento del navegador'}><IconButton aria-label={listening?'Detener dictado':'Dictar texto'} onClick={voice} disabled={disabled||extracting} color="primary" size="small">{listening?<StopIcon/>:<MicIcon/>}</IconButton></Tooltip>
        <Tooltip title="Subir documento (PDF, DOCX, TXT)">
          <IconButton color="primary" component="label" disabled={disabled || extracting} size="small">
            <input type="file" accept=".pdf,.docx,.txt" hidden onChange={handleDocumentChange} />
            <FileUploadIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="Subir imagen (OCR)">
          <IconButton color="secondary" component="label" disabled={disabled || extracting} size="small">
            <input type="file" accept="image/*" hidden onChange={handleImageChange} />
            <ImageIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Typography variant="caption" color="text.secondary">Documentos y OCR se procesan localmente; el dictado depende del navegador.</Typography>
      {errorMsg && <Alert severity="warning" sx={{ mt: 2 }}>{errorMsg}</Alert>}
    </Box>
  );
}
