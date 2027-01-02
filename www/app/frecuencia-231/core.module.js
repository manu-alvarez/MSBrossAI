export const SEALS = [
 ["Dragón","Rojo","Nutrir","¿Qué necesito para estar suficientemente sostenido hoy?",0],
 ["Viento","Blanco","Comunicar","¿Qué verdad pequeña me gustaría poder expresar?",0],
 ["Noche","Azul","Soñar","¿Qué deseo me acompaña incluso cuando guardo silencio?",1],
 ["Semilla","Amarilla","Florecer","¿Qué posibilidad puedo cultivar sin exigirle resultados inmediatos?",1],
 ["Serpiente","Roja","Fuerza vital","¿Qué me dice el cuerpo y cómo puedo escucharlo con respeto?",1],
 ["Enlazador de Mundos","Blanco","Soltar","¿Qué cambio puedo aceptar sin olvidar lo que ha significado?",0],
 ["Mano","Azul","Conocer y realizar","¿Qué gesto concreto de cuidado puedo ofrecerme o compartir?",1],
 ["Estrella","Amarilla","Armonía","¿Dónde puedo crear belleza con lo que ya tengo?",1],
 ["Luna","Roja","Fluir","¿Qué emoción necesita espacio, sin ser juzgada?",1],
 ["Perro","Blanco","Corazón","¿Qué vínculo me importa y cómo puedo cuidarlo?",0],
 ["Mono","Azul","Magia y juego","¿Qué puedo mirar con curiosidad, ligereza o imaginación?",0],
 ["Humano","Amarillo","Libre voluntad","¿Qué decisión se acerca a mis valores, no a mis miedos?",0],
 ["Caminante del Cielo","Rojo","Explorar","¿Qué territorio de mi vida me gustaría conocer mejor?",0],
 ["Mago","Blanco","Presencia","¿Qué encuentro si dejo de intentar controlar el momento?",0],
 ["Águila","Azul","Visión","¿Cómo se ve lo que estoy viviendo desde una perspectiva más amplia?",1],
 ["Guerrero","Amarillo","Cuestionar","¿Qué pregunta sincera todavía no me he permitido hacer?",0],
 ["Tierra","Roja","Navegar","¿Qué coincidencia he observado y qué otras explicaciones pueden existir?",1],
 ["Espejo","Blanco","Reflejar","¿Qué veo con más claridad cuando separo hechos e interpretaciones?",0],
 ["Tormenta","Azul","Transformar","¿Qué transformación pequeña está a mi alcance?",1],
 ["Sol","Amarillo","Iluminar","¿Qué agradezco incluso en un día imperfecto?",0]
];
export const TONES = [
 ["Magnético","Magnética","Propósito","¿Para qué quiero estar aquí?"],
 ["Lunar","Lunar","Desafío","¿Qué dos necesidades están en tensión?"],
 ["Eléctrico","Eléctrica","Servicio","¿Qué puedo activar mediante un gesto concreto?"],
 ["Autoexistente","Autoexistente","Forma","¿Qué forma sencilla podría darle?"],
 ["Entonado","Entonada","Poder","¿Qué recurso propio puedo reconocer?"],
 ["Rítmico","Rítmica","Equilibrio","¿Qué ritmo puedo sostener sin agotarme?"],
 ["Resonante","Resonante","Inspiración","¿Qué me inspira de verdad?"],
 ["Galáctico","Galáctica","Integridad","¿Qué acción sería coherente con mis valores?"],
 ["Solar","Solar","Intención","¿Qué intención quiero cuidar?"],
 ["Planetario","Planetaria","Manifestación","¿Qué puedo llevar del pensamiento a la realidad?"],
 ["Espectral","Espectral","Liberación","¿Qué puedo dejar de cargar hoy?"],
 ["Cristal","Cristal","Cooperación","¿Con quién puedo compartir, pedir o dar apoyo?"],
 ["Cósmico","Cósmica","Presencia","¿Qué puedo apreciar justo ahora?"]
];
export const CATEGORIES = {brujula:["Brújula","#8be8ff"],recuerdo:["Recuerdo","#efcf92"],sueno:["Sueño","#c7a6fa"],simbolo:["Símbolo","#9cc5ff"],vinculo:["Vínculo","#f9bed1"],creacion:["Creación","#9de5c6"],camino:["Camino","#eeb28d"]};
export const MOODS = ["En calma","Con ilusión","Inquieto","Cansado","Triste","Confuso","Agradecido","Sin palabras"];
export const NEEDS = ["Descansar","Ser escuchado","Aclararme","Crear","Conectar","Cuidarme","Tomar aire","Celebrar"];
export const STEPS = {
 "Descansar":"Dar espacio a un descanso que me resulte posible, sin tener que justificarlo.",
 "Ser escuchado":"Preguntar a alguien de confianza si podemos hablar un momento.",
 "Aclararme":"Escribir qué sé y qué todavía no sé antes de tomar una decisión.",
 "Crear":"Dedicar unos minutos a una idea, música o dibujo que me apetezca.",
 "Conectar":"Compartir un gesto sencillo con alguien importante para mí.",
 "Cuidarme":"Elegir un cuidado que pueda realizar hoy y pedir ayuda si la necesito.",
 "Tomar aire":"Cambiar de entorno unos minutos si me resulta seguro y cómodo.",
 "Celebrar":"Recordar un instante que merezca ser guardado, por pequeño que sea."
};
export const QUESTIONS = [
 "¿Qué parte de mí necesita ser escuchada, no arreglada?",
 "¿Qué elegiría si no tuviera que demostrar nada a nadie?",
 "¿Qué me devuelve a mí mismo?",
 "¿Qué pequeño gesto de hoy me gustaría recordar mañana?",
 "¿Qué diferencia hay entre lo que siento y lo que sé?",
 "¿Qué puedo hacer con lo que tengo, sin esperar el momento perfecto?",
 "¿Con quién me gustaría compartir este momento?",
 "¿Qué es suficientemente bueno por hoy?",
 "¿Qué recuerdo me ayuda a reconocer lo que importa?",
 "¿Qué me gustaría crear solo por el placer de hacerlo?"
];
export const mod = (x,n)=>((x%n)+n)%n;
export function localISO(d=new Date()) {return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
export function parseDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;const date=new Date(s+"T00:00:00Z");return !isNaN(date)&&date.toISOString().slice(0,10)===s?date:null}
const leapYear=y=>y%4===0&&(y%100!==0||y%400===0);
function leapBefore(d){const y=d.getUTCFullYear()-1;return Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400)+(leapYear(y+1)&&d.getUTCMonth()>1?1:0)}
export function kinNumber(s){const d=parseDate(s);if(!d)return null;if(d.getUTCMonth()===1&&d.getUTCDate()===29)return 0;const anchor=parseDate("2015-07-19");const days=(d-anchor)/86400000-(leapBefore(d)-leapBefore(anchor));return mod(106+days,260)+1}
export function kinInfo(kin){if(!Number.isInteger(kin)||kin<1||kin>260) return null;const toneIndex=mod(kin-1,13),sealIndex=mod(kin-1,20),s=SEALS[sealIndex],t=TONES[toneIndex];return {kin,seal:sealIndex+1,tone:toneIndex+1,sealName:s[0],color:s[1],name:s[0]+" "+t[s[4]?1:0]+" "+s[1],quality:s[2],prompt:s[3],stage:t[2],tonePrompt:t[3],wave:Math.floor((kin-1)/13)+1,waveStart:kin-toneIndex,castle:Math.floor((kin-1)/52)+1}}
export function dailyQuestion(s){const d=parseDate(s);return QUESTIONS[mod(Math.floor((d||new Date())/86400000),QUESTIONS.length)]}
export function newEntry(input,existing){const now=new Date().toISOString();let title=String(input.title||"").trim();const text=String(input.text||"").trim();const attachments=input.attachments??existing?.attachments??[];if(!title&&!text&&!attachments.length)throw Error("Escribe unas palabras o añade un archivo antes de guardar.");if(!title)title=(text.split(/\n/)[0]||attachments[0]?.name||"Recuerdo").slice(0,80);return {id:existing?.id||globalThis.crypto?.randomUUID?.()||`e-${Date.now()}-${Math.random().toString(36).slice(2)}`,date:parseDate(input.date)?input.date:localISO(),title:title.slice(0,160),text:text.slice(0,20000),category:Object.hasOwn(CATEGORIES,input.category)?input.category:"recuerdo",tags:String(input.tags||"").split(",").map(x=>x.trim()).filter(Boolean).slice(0,12).map(x=>x.slice(0,40)),favorite:!!(input.favorite??existing?.favorite),created:existing?.created||now,updated:now,...(attachments.length?{attachments}: {})}}
export function makeReflection(mood,need,feel,understand,step){return [mood?"Cómo me siento: "+mood:"",need?"Lo que necesito: "+need:"",feel&&"Sentir\n"+feel,understand&&"Comprender\n"+understand,step&&"Mi próximo paso\n"+step].filter(Boolean).join("\n\n")}
export function searchEntries(entries,query="",category="all",onlyFav=false){const tokens=query.toLocaleLowerCase("es").trim().split(/\s+/).filter(Boolean);return entries.filter(e=>(category==="all"||e.category===category)&&(!onlyFav||e.favorite)&&tokens.every(t=>[e.title,e.text,e.tags.join(" "),CATEGORIES[e.category][0],e.date].join(" ").toLocaleLowerCase("es").includes(t))).sort((a,b)=>b.date.localeCompare(a.date)||b.updated.localeCompare(a.updated))}
export const MAX_ATTACHMENT_BYTES=12*1024*1024, MAX_ATLAS_MEDIA_BYTES=30*1024*1024;
const safeId=s=>typeof s==="string"&&/^[a-zA-Z0-9._-]{1,120}$/.test(s);
export function attachmentKey(entryId,id){return entryId+"/"+id}
function metadata(a){
 if(!a||!safeId(a.id)||typeof a.name!=="string"||!a.name||a.name.length>240||typeof a.type!=="string"||a.type.length>150||!Number.isInteger(a.size)||a.size<1||a.size>MAX_ATTACHMENT_BYTES)throw Error("Adjunto no válido o demasiado grande.");
 return {id:a.id,name:a.name,type:a.type,size:a.size};
}
export function validateBackup(raw,{metadataOnly=false}={}){
 if(!raw||raw.format!=="frecuencia231"||![1,2].includes(raw.version)||!Array.isArray(raw.entries)||raw.entries.length>20000)throw Error("La copia no tiene un formato compatible.");
 const seen=new Set(), expected=new Map();let total=0;
 const entries=raw.entries.map(e=>{
 if(!e||!safeId(e.id)||seen.has(e.id)||!parseDate(e.date)||typeof e.title!=="string"||e.title.length>160||typeof e.text!=="string"||e.text.length>20000||!Object.hasOwn(CATEGORIES,e.category)||!Array.isArray(e.tags)||e.tags.length>12||!e.tags.every(t=>typeof t==="string"&&t.length<=40)||typeof e.favorite!=="boolean"||typeof e.created!=="string"||typeof e.updated!=="string"||!Number.isFinite(Date.parse(e.created))||!Number.isFinite(Date.parse(e.updated)))throw Error("La copia contiene una entrada inválida.");
 seen.add(e.id);
 const attachments=e.attachments===undefined?[]:e.attachments;
 if(!Array.isArray(attachments)||attachments.length>40)throw Error("Lista de adjuntos inválida.");
 const normalized=attachments.map(a=>{const m=metadata(a),key=attachmentKey(e.id,m.id);if(expected.has(key))throw Error("Adjunto duplicado.");expected.set(key,m);total+=m.size;return m});
 return {id:e.id,date:e.date,title:e.title,text:e.text,category:e.category,tags:e.tags,favorite:e.favorite,created:e.created,updated:e.updated,...(normalized.length?{attachments:normalized}:{})};
 });
 if(total>MAX_ATLAS_MEDIA_BYTES)throw Error("La copia supera 30 MiB de archivos.");
 const out={entries,anchor:typeof raw.anchor==="string"?raw.anchor.slice(0,500):"",...(parseDate(raw.profileBirth)&&kinNumber(raw.profileBirth)?{profileBirth:raw.profileBirth}:{})};
 if(metadataOnly)return out;
 if(raw.version===1){if(expected.size)throw Error("Copia antigua con adjuntos incompletos.");return out;}
 if(!Array.isArray(raw.files)||raw.files.length!==expected.size)throw Error("La copia no contiene todos los archivos.");
 const files=raw.files.map(f=>{
 const key=attachmentKey(f?.entryId,f?.id),m=expected.get(key);
 if(!m||typeof f.data!=="string"||f.data.length!==4*Math.ceil(m.size/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(f.data))throw Error("Archivo inválido o ausente en la copia.");
 const bytes=from64(f.data);if(bytes.byteLength!==m.size)throw Error("Tamaño de archivo incorrecto.");expected.delete(key);
 return {entryId:f.entryId,id:f.id,data:f.data};
 });return {...out,files};
}
export function mergeEntries(existing,incoming){const m=new Map(existing.map(e=>[e.id,e]));for(const e of incoming){const old=m.get(e.id);if(!old||e.updated>old.updated)m.set(e.id,e)}return [...m.values()]}
export function backup(entries,anchor,files,profileBirth){return {format:"frecuencia231",version:files===undefined?1:2,exported:new Date().toISOString(),entries,anchor,...(files===undefined?{}:{files}),...(parseDate(profileBirth)&&kinNumber(profileBirth)?{profileBirth}:{})}}
export const to64=bytes=>{const v=new Uint8Array(bytes),size=32768,parts=[];for(let i=0;i<v.length;i+=size)parts.push(String.fromCharCode(...v.subarray(i,i+size)));return btoa(parts.join(""))};
export const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function getKey(password,salt){const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
export async function encryptBackup(data,password){if(!globalThis.crypto?.subtle)throw Error("El cifrado necesita HTTPS o localhost.");if(password.length<8)throw Error("Usa una contraseña de ocho caracteres o más.");const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await getKey(password,salt);const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(data)));return {format:"frecuencia231-encrypted",version:1,salt:to64(salt),iv:to64(iv),ciphertext:to64(cipher)}}
export async function decryptBackup(data,password){if(!globalThis.crypto?.subtle)throw Error("El cifrado necesita HTTPS o localhost.");if(data?.format!=="frecuencia231-encrypted"||data.version!==1||typeof data.ciphertext!=="string"||data.ciphertext.length>70000000)throw Error("Copia cifrada inválida.");try{const salt=from64(data.salt),iv=from64(data.iv);if(salt.length!==16||iv.length!==12)throw Error();const key=await getKey(password,salt);const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv},key,from64(data.ciphertext));return validateBackup(JSON.parse(new TextDecoder().decode(bytes)))}catch{throw Error("Contraseña incorrecta o copia dañada.")}}
