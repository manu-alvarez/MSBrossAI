"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useChatStore } from "@/stores";
import {getOwnerStatus, uploadDocument} from "@/lib/api";
import { ComposerFrame } from "./shared/ChatWorkspace";
import DocumentLibrary from './shared/DocumentLibrary';
import {readDocument,MAX_DOCUMENT_TEXT,type LocalDocument,type DocumentHit} from '../../lib/public-chat/document-reader';
import {readAttachment} from '../../lib/public-chat/chat-core';

export default function MessageInput({
  onSend,
  disabled,
}: {
  onSend: (content: string, files?: File[]) => void;
  disabled?: boolean;
}) {
  const [input, setInput] = useState("");
  const [docs,setDocs]=useState<LocalDocument[]>([]),[query,setQuery]=useState(''),[hits,setHits]=useState<DocumentHit[]>([]),[reading,setReading]=useState(false),[notice,setNotice]=useState('');
  // Documents stay in this browser; selected excerpts are inserted into the editable message.
  async function attachLocal(files:FileList|null){if(!files||reading)return;setReading(true);try{const selected=Array.from(files);if(selected.length>8)throw Error('Selecciona hasta ocho archivos.');let total=docs.reduce((n,d)=>n+d.size,0);const parsed:LocalDocument[]=[];const plain:string[]=[];for(const f of selected){if(/\.(pdf|docx)$/i.test(f.name)){if(docs.length+parsed.length>=8)throw Error('Biblioteca local llena. Retira un documento.');const doc=await readDocument(f);total+=doc.size;if(total>4*MAX_DOCUMENT_TEXT)throw Error('Biblioteca local demasiado grande.');parsed.push(doc);}else{const a=await readAttachment(f);plain.push(`[Documento ${a.name}]\n${a.text}`);}}if(parsed.length)setDocs(d=>[...d,...parsed]);if(plain.length)setInput(x=>[x,...plain].filter(Boolean).join('\n\n'));setNotice('Archivos leídos localmente. Revisa el texto antes de enviarlo al modelo elegido.');}catch(e){setNotice(e instanceof Error?e.message:'Archivo no válido.');}finally{setReading(false);if(fileRef.current)fileRef.current.value='';}}
  function insertExcerpt(hit:DocumentHit){setInput(x=>[x,`[${hit.name} · ${hit.label}]\n${hit.excerpt}`].filter(Boolean).join('\n\n'));setNotice('Fragmento añadido al mensaje editable.');}
  const [isListening, setIsListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const { ragEnabled, setRagEnabled, selectedModel, autoSpeak, setAutoSpeak } = useChatStore();
  const [ragAvailable,setRagAvailable]=useState(false);
  const ownerFile=useRef<HTMLInputElement>(null);
  useEffect(()=>{getOwnerStatus().then(s=>setRagAvailable(s.owner&&s.rag)).catch(()=>setRagAvailable(false));},[]);
  async function indexOwnerPdf(files:FileList|null){
    if(!files||reading||disabled)return;
    const selected=Array.from(files);
    if(!selected.length)return;
    if(selected.length>5||!selected.every(f=>/\.pdf$/i.test(f.name)&&f.size>0&&f.size<=20*1024*1024)){setNotice("Selecciona hasta cinco PDF de máximo 20 MiB.");return;}
    if(!window.confirm("¿Indexar estos PDF en el índice privado de JartosDTo? No se envían a ningún modelo en nube durante la indexación."))return;
    setReading(true);let indexed=0;try{for(const f of selected){await uploadDocument(f);indexed++;}setNotice(`${indexed} PDF indexados en el índice propietario. Activa RAG para consultar.`);}catch{setNotice(`Indexados ${indexed} de ${selected.length} PDF. Revisa la disponibilidad del índice propietario.`);}finally{setReading(false);if(ownerFile.current)ownerFile.current.value='';}
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "es-ES"; // Or dynamic based on user

        recognitionRef.current.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setInput((prev) => prev + (prev.endsWith(" ") ? "" : " ") + currentTranscript);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsListening(false);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const handleSubmit = useCallback(() => {
    const text = input.trim();
    if (!text || reading || disabled) return;
    onSend(text);
    setInput("");
  }, [input, reading, disabled, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  return (
    <div style={{ padding: "12px 20px 20px", borderTop: "1px solid var(--border-subtle)" }}>
      {notice&&<p className="notice" role="status">{notice}</p>}<DocumentLibrary docs={docs} query={query} setQuery={setQuery} hits={hits} setHits={setHits} onRemove={id=>{setDocs(d=>d.filter(x=>x.id!==id));setHits(h=>h.filter(x=>x.documentId!==id));}} onExcerpt={insertExcerpt} onNotice={setNotice} disabled={reading||disabled}/>
      <ComposerFrame>
        <button disabled={reading||disabled} onClick={() => fileRef.current?.click()} title="Leer texto, PDF o DOCX localmente" style={{ background: "transparent", border: "none", color: "var(--text-tertiary)", cursor: "pointer", padding: 8, fontSize: 18, borderRadius: 8 }}>📎</button>
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,.csv,.json,.log,.xml,.yaml,.yml,.html,.js,.ts,.py,.css" multiple hidden onChange={e => void attachLocal(e.target.files)} />
        <button disabled title="Búsqueda web aún no conectada" style={{background:"transparent",border:"none",opacity:.5,padding:8}}>🌐</button>
        <button disabled={!ragAvailable||reading||disabled} onClick={()=>ownerFile.current?.click()} title="Indexar PDF propietario">Indexar RAG</button>
        <input ref={ownerFile} type="file" accept=".pdf,application/pdf" multiple hidden onChange={e=>void indexOwnerPdf(e.target.files)}/>
        <button disabled={!ragAvailable} onClick={()=>setRagEnabled(!ragEnabled)} aria-pressed={ragEnabled} title="Consultar índice privado (opcional)" style={{background:ragEnabled?"var(--accent-glow)":"transparent",border:"1px solid var(--border-subtle)",color:"var(--text-secondary)",padding:8,borderRadius:8}}>RAG</button>
        <button onClick={() => setAutoSpeak(!autoSpeak)} style={{ background: autoSpeak ? "var(--accent-glow)" : "transparent", border: autoSpeak ? "1px solid var(--border-active)" : "none", color: autoSpeak ? "var(--text-accent)" : "var(--text-tertiary)", cursor: "pointer", padding: 8, fontSize: 18, borderRadius: 8, transition: "all 0.2s" }} title={autoSpeak ? "Disable Auto-Speak" : "Enable Auto-Speak"}>🔊</button>
        <button onClick={toggleListening} style={{ background: isListening ? "rgba(255, 60, 60, 0.2)" : "transparent", border: isListening ? "1px solid rgba(255, 60, 60, 0.5)" : "none", color: isListening ? "#ff4444" : "var(--text-tertiary)", cursor: "pointer", padding: 8, fontSize: 18, borderRadius: 8, transition: "all 0.2s" }} title={isListening ? "Stop listening" : "Start dictation"}>🎙️</button>
        <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder={`Message ${selectedModel}...`} disabled={disabled} rows={1}
          style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "var(--text-primary)", fontSize: 15, fontFamily: "inherit", resize: "none", minHeight: 40, maxHeight: 160, padding: "8px 4px", lineHeight: 1.5 }}
          onInput={e => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 160) + "px"; }}
        />
        <button onClick={handleSubmit} disabled={disabled || reading || !input.trim()}
          style={{ width: 40, height: 40, borderRadius: 10, border: "none", background: input.trim() ? "linear-gradient(135deg, var(--accent-start), var(--accent-end))" : "var(--bg-tertiary)", color: input.trim() ? "white" : "var(--text-tertiary)", cursor: input.trim() ? "pointer" : "default", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>↑</button>
      </ComposerFrame>
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>Using {selectedModel}{ragEnabled ? " • RAG propietario" : ""}{autoSpeak ? " • 🔊 Auto-Speak" : ""}</span>
      </div>
    </div>
  );
}
