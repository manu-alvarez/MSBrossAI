import {mountPersonalMusic} from "./personal-music.module.js";
import {mountGalaxy} from "./galaxy.module.js";
import {mountPlasmas} from "./plasma.module.js";
import {mountCosmos} from "./cosmos.module.js";
import {mountBowls} from "./bowls.module.js";
import {matrixCell,moonDate,psiFor,GAP} from "./galaxy-core.module.js";
import {toneGlyph} from "./tone.module.js";
import {personalDaily} from "./daily-reflection.module.js";
import {SEALS,TONES,MOODS,NEEDS,STEPS,QUESTIONS,localISO,kinNumber,kinInfo,dailyQuestion} from "./core.module.js";
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)],on=(id,event,fn)=>$(id).addEventListener(event,fn),node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
let state={quiet:false},bowlControl=null,plasmaControl=null,publicMusic=null;
let toastTimer;
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),3800)}
const views=["umbral","brujula","atlas","frecuencia","sincronario","cristales","custodia"];
const currentTab=()=>location.hash.replace(/^#/,"");
function go(view){location.hash=views.includes(view)?view:"umbral"}
function showView(){
 const active=views.includes(currentTab())?currentTab():"umbral";
 $$("[data-view]").forEach(el=>{el.hidden=el.dataset.view!==active});
 $$("[data-nav]").forEach(el=>{const selected=el.dataset.nav===active||(active==="cristales"&&el.dataset.nav==="sincronario");el.classList.toggle("active",selected);if(selected)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current")});
 if(active==="sincronario"){galaxy?.refresh();plasmaControl?.refresh()}
 if(active==="frecuencia"&&!drawReady)resetCanvas();
 if(active!=="frecuencia"){stopSound();bowlControl?.stop();pauseBreathing()}
 window.scrollTo({top:0,behavior:"instant"});
}
window.addEventListener("hashchange",showView);
function revealSection(id,view){if(view&&views.includes(view)&&currentTab()!==view)go(view);const target=$(id);if(!target)return;for(let el=target;el;el=el.parentElement){if(el.tagName==="DETAILS")el.open=true}setTimeout(()=>{if(!target.closest("[data-view]")?.hidden)target.scrollIntoView({block:"start",behavior:state.quiet||prefersReduced.matches?"instant":"smooth"})},80)}
$$("[data-reveal]").forEach(x=>x.addEventListener("click",e=>{const target=$(x.dataset.reveal);if(!target)return;e.preventDefault();revealSection(target.id,target.closest("[data-view]")?.dataset.view)}));
document.querySelector(".skip").addEventListener("click",e=>{e.preventDefault();$("main").focus();$("main").scrollIntoView()});
$$("[data-go]").forEach(x=>x.addEventListener("click",()=>go(x.dataset.go)));
$$("[data-close]").forEach(x=>x.addEventListener("click",()=>$(x.dataset.close).close()));
$$("[data-open-help]").forEach(x=>x.addEventListener("click",()=>$("helpDialog").showModal()));
const prefersReduced=matchMedia("(prefers-reduced-motion: reduce)");
function updateMotion(){document.body.classList.toggle("quiet-mode",state.quiet||prefersReduced.matches);$("quietMode").checked=state.quiet;$("motionToggle").setAttribute("aria-pressed",String(state.quiet))}
function setQuiet(v){state.quiet=v;updateMotion()}
on("motionToggle","click",()=>setQuiet(!state.quiet));on("quietMode","change",e=>setQuiet(e.target.checked));prefersReduced.addEventListener?.("change",updateMotion);updateMotion();
let dailyProfileKin=107;
function refreshToday(){
 const date=localISO(),kin=kinNumber(date),info=kinInfo(kin);
 $("todayDate").textContent=new Date(date+"T12:00:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase();
 $("dailyKinName").textContent=info?`Kin ${kin} · ${info.name}`:"Día 0.0 · Fuera de la cuenta";
 $("dailyKinMeta").textContent=info?`Onda ${info.wave} · Tono ${info.tone}${GAP[kin]===3?" · Portal de Activación Galáctica":""} · Dreamspell`:"29 de febrero en la convención Dreamspell";
 $("dailyQuestion").textContent=info?info.prompt:dailyQuestion(date);
 const reflection=personalDaily(dailyProfileKin,kin);$("personalDailyContext").textContent=reflection?.context||"";$("personalDailyText").textContent=reflection?.text||"";
 const moon=moonDate(date),psi=psiFor(date);$("dailyDetails").textContent=[moon?.pause?'Día 0.0':moon?.outOfTime?'Día fuera del tiempo':moon?`Luna ${moon.moon} · día ${moon.day} · ${moon.plasma}`:'',psi?`Psi Crono ${psi}`:''].filter(Boolean).join(' · ');
 $("dailyTone").replaceChildren(...(info?[toneGlyph(info.tone)]:[]));
}
refreshToday();setInterval(refreshToday,60000);window.addEventListener("focus",refreshToday);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshToday()});
// Decorative stars, made with device-native canvas; no remote assets.
const stars=$("stars"),sc=stars.getContext("2d");let bgStars=[],cw=0,ch=0;
function resizeStars(){cw=innerWidth;ch=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);stars.width=Math.round(cw*dpr);stars.height=Math.round(ch*dpr);sc.setTransform(dpr,0,0,dpr,0,0);bgStars=Array.from({length:Math.min(140,Math.ceil(cw*ch/10500))},()=>({x:Math.random()*cw,y:Math.random()*ch,r:Math.random()*1.25+.25,phase:Math.random()*Math.PI*2,a:Math.random()*.55+.08}));}
resizeStars();addEventListener("resize",resizeStars);let lastFrame=0;
function renderStars(t){if(!state.quiet&&!prefersReduced.matches&&!document.hidden&&t-lastFrame>45){sc.clearRect(0,0,cw,ch);for(const s of bgStars){const alpha=s.a*(.78+.22*Math.sin(t/1450+s.phase));sc.fillStyle=`rgba(183,220,255,${alpha})`;sc.beginPath();sc.arc(s.x,s.y,s.r,0,Math.PI*2);sc.fill()}lastFrame=t}requestAnimationFrame(renderStars)}
requestAnimationFrame(renderStars);
// Brújula
let step=0,mood="",need="",promptIndex=0;
function createChips(target,options,get,set){for(const value of options){const b=node("button","chip",value);b.type="button";b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{set(get()===value?"":value);[...$(target).children].forEach(ch=>ch.setAttribute("aria-pressed",String(ch.textContent===get())));renderStep()});$(target).append(b)}}
createChips("moods",MOODS,()=>mood,v=>mood=v);
createChips("needs",NEEDS,()=>need,v=>need=v);
function renderStep(){
 $$("[data-compass-stage]").forEach(x=>x.hidden=Number(x.dataset.compassStage)!==step);
 $$("[data-step]").forEach(x=>{x.classList.toggle("active",Number(x.dataset.step)===step);if(Number(x.dataset.step)===step)x.setAttribute("aria-current","step");else x.removeAttribute("aria-current")});
 $("prevStep").disabled=step===0;$("nextStep").hidden=step===2;$("saveReflection").hidden=step!==2;
 $("stepSuggestion").textContent=STEPS[need]||"Tomar un momento para decidir qué necesito, sin obligarme a dar un paso antes de estar preparado.";
}
$$("[data-step]").forEach(x=>x.addEventListener("click",()=>{step=Number(x.dataset.step);renderStep()}));
on("prevStep","click",()=>{step=Math.max(0,step-1);renderStep()});on("nextStep","click",()=>{step=Math.min(2,step+1);renderStep()});
on("reflectionPrompt","click",()=>{const q=QUESTIONS[promptIndex++%QUESTIONS.length];toast(q)});
on("useSuggestion","click",()=>{toast($("stepSuggestion").textContent)});
function resetReflection(){step=0;mood="";need="";$("compassForm").reset();$$(".chip").forEach(x=>x.setAttribute("aria-pressed","false"));renderStep()}
on("restartReflection","click",resetReflection);
on("compassForm","submit",e=>{e.preventDefault();toast("Gracias por detenerte un instante. No se guarda ningún dato.");resetReflection()});
// Frecuencia: optional comfortable breathing timer
let breathRunning=false,remaining=+($("breathDuration").value)*1000,breathStarted=0,elapsed=0,breathRAF=0;
function breathRender(){
 const secs=Math.max(0,Math.ceil(remaining/1000));$("breathTime").textContent=`${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}`;
}
function breatheFrame(t){if(!breathRunning)return;const delta=t-breathStarted;remaining=Math.max(0,Number($("breathDuration").value)*1000-elapsed-delta);const [inn,out]=$("breathPace").value.split(",").map(Number),cycle=((elapsed+delta)/1000)%(inn+out);const inhale=cycle<inn,scale=inhale?.86+.30*cycle/inn:1.16-.30*(cycle-inn)/out;$("breathOrb").style.transform=state.quiet||prefersReduced.matches?"none":`scale(${scale})`;$("breathPhase").textContent=inhale?"Inspira":"Suelta";breathRender();
 if(remaining<=0){breathRunning=false;elapsed=Number($("breathDuration").value)*1000;$("breathPhase").textContent="Aquí";$("breathOrb").style.transform="none";$("breathStart").textContent="Repetir";$("breathDuration").disabled=false;$("breathPace").disabled=false;toast("Has reservado este instante para ti.");return}
 breathRAF=requestAnimationFrame(breatheFrame)
}
function pauseBreathing(){if(!breathRunning)return;breathRunning=false;elapsed+=performance.now()-breathStarted;cancelAnimationFrame(breathRAF);$("breathPhase").textContent="Pausa";$("breathOrb").style.transform="none";$("breathStart").textContent="Continuar"}
function resetBreathing(){pauseBreathing();elapsed=0;remaining=Number($("breathDuration").value)*1000;$("breathPhase").textContent="Aquí";$("breathOrb").style.transform="none";$("breathStart").textContent="Comenzar";$("breathDuration").disabled=false;$("breathPace").disabled=false;breathRender()}
on("breathStart","click",()=>{if(breathRunning){pauseBreathing();return}if(remaining<=0)resetBreathing();breathRunning=true;breathStarted=performance.now();$("breathDuration").disabled=true;$("breathPace").disabled=true;$("breathStart").textContent="Pausar";breathRAF=requestAnimationFrame(breatheFrame)});
on("breathReset","click",resetBreathing);on("breathDuration","change",resetBreathing);on("breathPace","change",resetBreathing);breathRender();
// Real field recordings (CC0), credits in UI and docs. Direct user-triggered native HTML audio for Safari/iOS.
const ambient=$("ambientPlayer"),soundNames={ocean:"Océano · olas de Whidbey Island",rain:"Lluvia · gotas entre hojas",wind:"Viento · bosque y aves"};
let noisemode="",soundGeneration=0;
function soundState(label){$("soundStatus").textContent=label;$("soundVisual").classList.toggle("playing",!ambient.paused&&!!noisemode);$$("[data-sound]").forEach(b=>{const active=b.dataset.sound===noisemode&&!ambient.paused;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))})}
function startSound(mode){publicMusic?.pause();
 bowlControl?.stop();
 const generation=++soundGeneration;noisemode=mode;ambient.pause();ambient.src=new URL(`./assets/sound/${mode}.mp3`,location.href).href;ambient.hidden=false;ambient.volume=Number($("soundVolume").value);soundState("Preparando "+soundNames[mode]+"…");
 // Call play directly within click handler, before any async task consumes Safari user activation.
 try{const playing=ambient.play();playing?.catch(()=>{if(generation===soundGeneration)soundState("El navegador no ha iniciado el sonido. Pulsa ▶ en el reproductor.")})}catch{soundState("Pulsa ▶ en el reproductor para intentar iniciar el sonido.")}
}
function stopSound(){soundGeneration++;ambient.pause();noisemode="";ambient.removeAttribute("src");ambient.load();ambient.hidden=true;soundState("En silencio.")}
ambient.addEventListener("playing",()=>soundState("Reproduciendo: "+soundNames[noisemode]+"."));
ambient.addEventListener("pause",()=>{if(noisemode)soundState("En pausa: "+soundNames[noisemode]+".")});
ambient.addEventListener("waiting",()=>{if(noisemode)soundState("Cargando sonido…")});
ambient.addEventListener("error",()=>{if(noisemode)soundState("No se pudo cargar el sonido. Comprueba tu conexión o prueba otro ambiente.")});
$$("[data-sound]").forEach(b=>b.addEventListener("click",()=>{if(noisemode===b.dataset.sound&&!ambient.paused)stopSound();else startSound(b.dataset.sound)}));
on("soundStop","click",stopSound);on("soundVolume","input",()=>{ambient.volume=Number($("soundVolume").value)});
// Radial mandala drawing
const canvas=$("mandalaCanvas"),dc=canvas.getContext("2d");let drawReady=false,strokes=[],currentStroke=null;
function resetCanvas(){const size=600;dc.fillStyle="#060d20";dc.fillRect(0,0,size,size);const glow=dc.createRadialGradient(300,300,0,300,300,300);glow.addColorStop(0,"#193454");glow.addColorStop(1,"#040b1e");dc.fillStyle=glow;dc.fillRect(0,0,size,size);dc.save();dc.translate(300,300);dc.strokeStyle="#749dc02d";dc.lineWidth=1;for(let r=50;r<300;r+=50){dc.beginPath();dc.arc(0,0,r,0,Math.PI*2);dc.stroke()}for(let i=0;i<12;i++){dc.beginPath();dc.moveTo(0,0);dc.lineTo(Math.cos(i*Math.PI/6)*300,Math.sin(i*Math.PI/6)*300);dc.stroke()}dc.restore();drawReady=true}
function drawSegment(a,b,stroke){dc.save();dc.translate(300,300);dc.lineWidth=2.5;dc.strokeStyle=stroke.color;dc.lineCap="round";dc.shadowColor=stroke.color;dc.shadowBlur=9;for(let i=0;i<stroke.sym;i++){dc.save();dc.rotate(i*Math.PI*2/stroke.sym);dc.beginPath();dc.moveTo(a.x,a.y);dc.lineTo(b.x,b.y);dc.stroke();dc.restore()}dc.restore()}
function renderDrawing(){resetCanvas();for(const s of strokes){for(let i=1;i<s.points.length;i++)drawSegment(s.points[i-1],s.points[i],s)}}
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*600/r.width-300,y:(e.clientY-r.top)*600/r.height-300}}
function begin(e){if(e.button!==undefined&&e.button!==0)return;e.preventDefault();const p=point(e);currentStroke={color:$("drawColor").value,sym:Number($("drawSym").value),points:[p,{x:p.x+.3,y:p.y+.3}]};strokes.push(currentStroke);drawSegment(...currentStroke.points,currentStroke);canvas.setPointerCapture?.(e.pointerId)}
canvas.addEventListener("pointerdown",begin);canvas.addEventListener("pointermove",e=>{if(!currentStroke)return;const p=point(e),last=currentStroke.points.at(-1);currentStroke.points.push(p);drawSegment(last,p,currentStroke)});for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,()=>currentStroke=null);
on("addStroke","click",()=>{const offset=Math.random()*Math.PI*2,r=35+Math.random()*175;const s={color:$("drawColor").value,sym:Number($("drawSym").value),points:[]};for(let i=0;i<30;i++){const a=offset+i*.025;const v=r+Math.sin(i/29*Math.PI)*42;s.points.push({x:Math.cos(a)*v,y:Math.sin(a)*v})}strokes.push(s);renderDrawing()});
on("undoStroke","click",()=>{if(strokes.length){strokes.pop();renderDrawing()}});
on("clearDrawing","click",()=>{if(strokes.length&&!confirm("¿Limpiar el mandala actual?"))return;strokes=[];renderDrawing()});
function download(blob,name){const url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
on("saveDrawing","click",()=>{canvas.toBlob(blob=>{if(blob){download(blob,"Frecuencia107-mandala-"+localISO()+".png");toast("Mandala preparado para descargar.")}else toast("No se pudo exportar el dibujo.")},"image/png")});
let card=null;
on("drawCard","click",()=>{const n=Math.floor(Math.random()*33);if(n<20){const s=SEALS[n];card={title:`${s[0]} ${s[1]} · ${s[2]}`,prompt:s[3]}}else{const t=TONES[n-20];card={title:`${t[0]} · ${t[2]}`,prompt:t[3]}}$("drawnCard").textContent=card.title;$("drawnPrompt").textContent=card.prompt;});
// Sincronario
const colorClass={Rojo:"red",Roja:"red",Blanco:"white",Blanca:"white",Azul:"blue",Amarillo:"yellow",Amarilla:"yellow"};
let selectedKin=kinNumber(localISO())||107;
const matrix=$("kinMatrix");
const legendCell=(txt,cls='matrix-label')=>node('span',cls,txt);
matrix.append(legendCell('Sello','matrix-label matrix-corner'));
for(let c=1;c<=13;c++)matrix.append(legendCell(String(c),c===7?'matrix-col mystic-label':'matrix-col'));
for(let s=1;s<=20;s++){
 const seal=SEALS[s-1],label=legendCell(seal[0],`matrix-label ${colorClass[seal[1]]}-label`);label.title=`${s} · ${seal[0]}`;matrix.append(label);
 for(let c=1;c<=13;c++){
 const cell=matrixCell(s,c),n=cell.kin,info=kinInfo(n),b=node('button',`${colorClass[info.color]}${cell.portal?' pag':''}${cell.mystic?' mystic':''}`);
 b.type='button';b.dataset.kin=n;b.title=`Kin ${n} · ${info.name}${cell.portal?' · Portal de Activación Galáctica':''}${cell.mystic?' · Columna Mística':''}`;
 b.setAttribute('aria-label',b.title);b.append(toneGlyph(cell.tone),node('span','matrix-number',String(n)));if(cell.portal)b.append(node('span','matrix-portal-marker','✦'));
 b.addEventListener('click',()=>{selectKin(n,'Selección del mapa');$("kinResult").scrollIntoView({block:'nearest',behavior:state.quiet||prefersReduced.matches?'instant':'smooth'})});matrix.append(b);
 }
}
on('matrixCompact','click',()=>{const v=matrix.classList.toggle('compact');$('matrixCompact').setAttribute('aria-pressed',String(v));$('matrixCompact').textContent=v?'Ampliar símbolos':'Ver mapa completo'});
function selectKin(n,context=""){
 const info=kinInfo(n),res=$("kinResult"),wave=$("waveGrid");selectedKin=n;res.replaceChildren();wave.replaceChildren();
 if(!info){res.append(node("h3","","Día 0.0"),node("p","muted","En la convención Dreamspell el 29 de febrero no recibe Kin. Explora el día anterior o el siguiente."));$("waveName").textContent="Sin onda asignada para 0.0.";return}
 res.append(node("div","kin-n",`KIN ${n} · ${context||"EXPLORACIÓN"}`),node("h3","",info.name),toneGlyph(info.tone),node("p","muted",`Sello ${info.seal} · ${info.quality} · Tono ${info.tone} · ${info.stage}`),node("p","",info.prompt),node("p","gold",info.tonePrompt));
 const col=Math.floor((n-1)/20)+1, attributes=[`Armónico ${Math.ceil(n/4)} · Columna ${col} · Fila ${info.seal}`];
 if(GAP[n]===3)attributes.push('Portal de Activación Galáctica');if(col===7)attributes.push('Columna Mística');if(n===130||n===131)attributes.push('Centro del Tzolk’in');
 res.append(node('p','matrix-context',attributes.join(' · ')));
 for(let i=0;i<13;i++){const k=info.waveStart+i,b=node("button",k===n?"active":"");b.append(node("span","",String(i+1)),node("b","",String(k)));b.setAttribute("aria-label",`Día ${i+1}, Kin ${k}`);b.addEventListener("click",()=>selectKin(k,"Selección de la onda"));wave.append(b)}$("waveName").textContent=`Onda ${info.wave} · ${kinInfo(info.waveStart).name} · ${info.waveStart}–${info.waveStart+12}`;
 $$("[data-kin]").forEach(b=>{b.classList.toggle("selected",+b.dataset.kin===n);b.classList.toggle("today",+b.dataset.kin===kinNumber(localISO()));b.setAttribute("aria-pressed",String(+b.dataset.kin===n))});
}
$("kinDate").value=localISO();selectKin(selectedKin,"HOY");
let lastCycleDate=localISO();
function refreshDailyCycle(){const now=localISO();if(now===lastCycleDate)return;const wasToday=$('kinDate').value===lastCycleDate&&selectedKin===kinNumber(lastCycleDate);lastCycleDate=now;if(wasToday){$('kinDate').value=now;selectKin(kinNumber(now),'HOY')}else $$('[data-kin]').forEach(b=>b.classList.toggle('today',+b.dataset.kin===kinNumber(now)));galaxy?.refresh()}
setInterval(refreshDailyCycle,60000);window.addEventListener('focus',refreshDailyCycle);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDailyCycle()});
on("kinDate","change",()=>{const n=kinNumber($("kinDate").value);if(n===null){toast("Elige una fecha válida.");return}selectKin(n,$("kinDate").value.split("-").reverse().join("/"))});
on("kinToday","click",()=>{$("kinDate").value=localISO();selectKin(kinNumber(localISO()),"HOY")});
on("birthKin","click",()=>{selectKin(107,"KIN 107");$("kinResult").scrollIntoView({block:"nearest",behavior:state.quiet||prefersReduced.matches?"instant":"smooth"})});
function renderSymbols(tones=false){const lib=$("symbolLibrary");lib.replaceChildren();(tones?TONES:SEALS).forEach((a,i)=>{const article=node("article");article.append(node("p","symbol-num",(tones?"TONO ":"SELLO ")+(i+1)),...(tones?[toneGlyph(i+1)]:[]),node("h3","",tones?a[0]:a[0]+" "+a[1]),node("p","gold",a[2]),node("p","",a[3]));lib.append(article)});$("showSeals").classList.toggle("active",!tones);$("showTones").classList.toggle("active",tones)}
on("showSeals","click",()=>renderSymbols(false));on("showTones","click",()=>renderSymbols(true));renderSymbols();

const reflect=()=>toast("Puedes contemplar esta pregunta a tu ritmo. Esta edición no guarda reflexiones.");
const galaxy=mountGalaxy($("galaxyRoot"),{onReflect:reflect,onExplore:n=>{selectKin(n,"MAPA GALÁCTICO");$("kinResult").scrollIntoView({block:"nearest",behavior:state.quiet||prefersReduced.matches?"instant":"smooth"})}});
mountCosmos($("cosmosGallery"),{onReflect:reflect});
plasmaControl=mountPlasmas($("plasmaRoot"),{getBirth:()=>"",onReflect:reflect});
bowlControl=mountBowls($("bowlRoot"),{onPlay:()=>{stopSound();publicMusic?.pause()}});
publicMusic=mountPersonalMusic({audio:$("publicMusicPlayer"),input:$("publicMusicFile"),volume:$("publicMusicVolume"),play:$("publicMusicPlay"),stop:$("publicMusicStop"),remember:$("publicMusicRemember"),forget:$("publicMusicForget"),status:$("publicMusicStatus"),toggle:$("publicMusicToggle"),onPick:()=>revealSection("publicMusicPanel","frecuencia"),onNotice:toast});
void publicMusic.setScope("device");
$("publicMusicPlayer").addEventListener("playing",()=>{stopSound();bowlControl?.stop()});
window.addEventListener("pagehide",e=>{publicMusic?.pause();if(!e.persisted)publicMusic?.dispose()});
on("explorePlasma","click",()=>revealSection("plasmaRoot","sincronario"));
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopSound();bowlControl?.stop();pauseBreathing();publicMusic?.pause()}});
showView();
