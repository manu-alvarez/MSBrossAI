/* Dream OS replica — optional audio selected locally by the listener. */
(function(){
"use strict";
const audio=document.getElementById("background-music");
const toggle=document.getElementById("music-toggle");
const state=document.getElementById("music-state");
const choose=document.getElementById("music-file-select");
if(!audio||!toggle||!state||!window.DreamOSLocalMusic)return;
const local=DreamOSLocalMusic.create(audio,msg=>{state.textContent=msg});
let enabled=true, voice=false, pending=false, attemptedGesture=false;
try{enabled=localStorage.getItem("dreamos-music-enabled")!=="off"}catch{}
audio.loop=true;audio.volume=.42;
function persist(){try{localStorage.setItem("dreamos-music-enabled",enabled?"on":"off")}catch{}}
function render(){
 const playing=!audio.paused&&!audio.ended;
 toggle.setAttribute("aria-pressed",String(playing));
 toggle.setAttribute("aria-label",!local.ready?"Elegir música local":playing?"Pausar música de fondo":"Reproducir música de fondo");
 toggle.title=!local.ready?"Elegir música local":(playing?"Pausar: ":"Reproducir: ")+local.name;
 if(choose)choose.hidden=!local.ready;
}
async function play(userInitiated=false){
 if(!local.ready||!enabled||voice||document.hidden||pending||!audio.paused)return;
 pending=true;
 try{await audio.play();state.textContent="Música de fondo en reproducción.";if(!enabled||voice||document.hidden)audio.pause();}
 catch{if(userInitiated)state.textContent="No se pudo reproducir el archivo local. Comprueba su formato."}
 finally{pending=false;render()}
}
function selectLocal(){local.choose(()=>{enabled=true;persist();attemptedGesture=true;render();play(true)})}
if(choose)choose.addEventListener("click",selectLocal);
toggle.addEventListener("click",()=>{
 if(!local.ready){selectLocal();return}
 if(!audio.paused||pending){enabled=false;persist();audio.pause();state.textContent="Música pausada.";render()}
 else {enabled=true;persist();attemptedGesture=true;play(true)}
});
audio.addEventListener("play",render);
audio.addEventListener("pause",render);
audio.addEventListener("error",()=>{state.textContent="Música no disponible en este momento.";render()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)audio.pause();else play()});
document.addEventListener("dreamos:voice",e=>{voice=!!e.detail;if(voice)audio.pause();else play()});
document.addEventListener("pointerdown",e=>{
 if(!local.ready||!e.isTrusted||attemptedGesture||!enabled||voice||e.target.closest("#music-toggle,#music-file-select,#dictate,#speak"))return;
 attemptedGesture=true;play();
},{capture:true,passive:true});
render();local.restore(()=>{render();play()});
})();
