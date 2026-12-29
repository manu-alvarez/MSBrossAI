import { useRef } from 'react';
import { Box, Typography, IconButton, Tooltip, Stack, Button, Alert, Chip, Fade } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { jsPDF } from 'jspdf';
import { ProcessResult, Provider, PROVIDERS } from '../api';

interface Props {
  result: ProcessResult;
  error: string;
  provider?: string;
}

export default function ResultPanel({ result, error, provider }: Props) {
  const { traduccion, resumen } = result;
  const hasResult = !!(traduccion || resumen);
  const provInfo = PROVIDERS.find(p => p.id === provider);

  const handleCopy = async () => {
    const text = [
      traduccion ? `Traducción:\n${traduccion}` : '',
      resumen ? `Resumen:\n${resumen}` : '',
    ].filter(Boolean).join('\n\n');
    await navigator.clipboard.writeText(text);
  };

  const handleExportPDF=()=>{
    const doc=new jsPDF({orientation:'p',unit:'pt',format:'a4'});let y=48;const margin=40;
    doc.setFontSize(18);doc.text('Traductor PRO - Resultado',margin,y);y+=32;
    for(const [title,content] of [['Traducción',traduccion],['Resumen',resumen]]){
      if(!content)continue;doc.setFontSize(13);doc.setFont('helvetica','bold');if(y>760){doc.addPage();y=45;}doc.text(title,margin,y);y+=18;doc.setFont('helvetica','normal');doc.setFontSize(11);
      for(const line of doc.splitTextToSize(content,515) as string[]){if(y>790){doc.addPage();y=45;}doc.text(line,margin,y);y+=14;}y+=18;
    }doc.save('resultado.pdf');
  };
  const handleExportText=()=>{const url=URL.createObjectURL(new Blob([[traduccion,resumen].filter(Boolean).join('\n\n')],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='resultado.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};

  return (
    <Box sx={{ mt: 3 }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!hasResult && !error && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
          El resultado aparecerá aquí...
        </Typography>
      )}

      {traduccion && (
        <Fade in timeout={500}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="subtitle2" color="primary" sx={{fontWeight:700}}>Traducción</Typography>
              {provider && <Chip size="small" label={provInfo?.label||provider} sx={{ bgcolor: provInfo?.color||'#16734a', color: '#fff', fontWeight: 600 }} />}
            </Box>
            <Box sx={{ p: 3, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{traduccion}</Typography>
            </Box>
          </Box>
        </Fade>
      )}

      {resumen && (
        <Fade in timeout={500}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="subtitle2" color="secondary" sx={{fontWeight:700}}>Resumen</Typography>
              {provider && <Chip size="small" label={provInfo?.label||provider} sx={{ bgcolor: provInfo?.color||'#16734a', color: '#fff', fontWeight: 600 }} />}
            </Box>
            <Box sx={{ p: 3, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{resumen}</Typography>
            </Box>
          </Box>
        </Fade>
      )}

      {hasResult && (
        <Stack direction="row" spacing={1} sx={{justifyContent:"center",flexWrap:"wrap"}}>
          <Button size="small" onClick={()=>{const speech=new SpeechSynthesisUtterance([traduccion,resumen].filter(Boolean).join('\n'));speechSynthesis.cancel();speechSynthesis.speak(speech);}} disabled={typeof window==='undefined'||!('speechSynthesis' in window)}>Leer</Button>
          <Button size="small" onClick={()=>speechSynthesis.cancel()} disabled={typeof window==='undefined'||!('speechSynthesis' in window)}>Parar</Button>
          <Button size="small" onClick={handleExportText}>TXT</Button>
          <Tooltip title="Copiar al portapapeles">
            <IconButton onClick={handleCopy} color="primary"><ContentCopyIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Descargar PDF">
            <IconButton onClick={handleExportPDF} color="primary"><PictureAsPdfIcon /></IconButton>
          </Tooltip>
        </Stack>
      )}
    </Box>
  );
}
