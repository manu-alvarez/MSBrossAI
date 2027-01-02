// Original, local non-musical sound-effect synthesis. No recordings, external files,
// microphone, melodies or automatic playback. Explicit button press only.
export const MODES=Object.freeze({ocean:'Océano',rain:'Lluvia',wind:'Viento'});
export const BOWL_HZ=Object.freeze([174,285,396,417,528,639,741,852,963]);
export function volumeValue(v){const n=Number(v);return Number.isFinite(n)?Math.min(1,Math.max(0,n))*.24:0;}
export function noiseTexture(mode,rate=44100,random=Math.random){
 if(!Object.hasOwn(MODES,mode)||!Number.isInteger(rate)||rate<8000||rate>192000)throw Error('Modo de ambiente no válido');
 const count=rate*8, data=new Float32Array(count);let low=0,mid=0,prev=0;
 for(let i=0;i<count;i++){
  const white=random()*2-1;low+=(white-low)*.003;mid+=(white-mid)*.045;
  const t=i/rate, swell=.7+.3*Math.sin(2*Math.PI*t/8), fast=white-prev;prev=white;
  data[i]=mode==='rain'?(.22*white+.15*fast+.25*mid):mode==='wind'?(low*2.7+mid*.28)*swell:(low*3+mid*.45)*swell;
 }
 // Loop seam is faded to zero to avoid clicks, independent of sample rate.
 const edge=Math.min(Math.floor(rate*.015),count>>1);for(let i=0;i<edge;i++){const gain=i/edge;data[i]*=gain;data[count-1-i]*=gain;}
 return data;
}
export function mountSoundscape(root,{onSoundStart=()=>{},Context=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 if(!root)throw Error('Contenedor de sonido no encontrado');
 const status=root.querySelector('[data-sound-status]'),slider=root.querySelector('[data-sound-volume]'),stopButton=root.querySelector('[data-sound-stop]'),bowl=root.querySelector('[data-bowl-strike]'),frequency=root.querySelector('[data-bowl-frequency]'),buttons=[...root.querySelectorAll('[data-ambience]')];
 let ctx=null,master=null,current=[],generation=0,mode='',disposed=false;
 const tell=t=>{status.textContent=t;};
 const update=()=>{for(const b of buttons)b.setAttribute('aria-pressed',String(mode===b.dataset.ambience));stopButton.disabled=!mode;};
 function stop(text='En silencio.'){
  generation++;for(const node of current){try{node.stop();}catch{}try{node.disconnect();}catch{}}current=[];mode='';update();tell(text);
 }
 function gain(){if(!master||!ctx)return;const value=volumeValue(slider.value);master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(value,ctx.currentTime,.025);}
 function start(next){
  if(disposed||!Context){tell('El navegador no admite sonido local. Puedes usar tu propio archivo de audio.');return null;}
  stop();onSoundStart();try{
   if(!ctx||ctx.state==='closed'){ctx=new Context();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);}
   // Resume directly within the button event to honor Safari user activation.
   const ticket=++generation;const resumed=ctx.resume();if(resumed&&typeof resumed.catch==='function')resumed.catch(()=>{if(ticket===generation)stop('No se pudo iniciar el sonido. Pulsa de nuevo.');});
   mode=next;gain();update();return ticket;
  }catch{stop('No se pudo iniciar el sonido local.');return null;}
 }
 function ambience(next){
  if(mode===next){stop();return;}if(!Object.hasOwn(MODES,next))return;
  const ticket=start(next);if(ticket===null)return;
  try{const samples=noiseTexture(next,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(master);current=[source];source.start();tell('Ambiente sintetizado: '+MODES[next]+'.');}catch{if(generation===ticket)stop('No se pudo reproducir este ambiente.');}
 }
 function strike(){
  if(mode==='bowl'){stop();return;}const hz=Number(frequency.value);if(!BOWL_HZ.includes(hz))return;
  const ticket=start('bowl');if(ticket===null)return;
  // Single decaying resonant sound effect: no tune, beat or melody.
  try{const now=ctx.currentTime,parts=[[1,.32,4.8],[2.011,.095,3.8],[2.756,.038,2.9],[4.07,.018,1.8]];let longest=null;
   for(const [ratio,amp,duration] of parts){const osc=ctx.createOscillator(),env=ctx.createGain();osc.type='sine';osc.frequency.value=hz*ratio;env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(amp,now+.025);env.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(env);env.connect(master);osc.onended=()=>{try{osc.disconnect();env.disconnect();}catch{}};current.push(osc);osc.start(now);osc.stop(now+duration+.01);if(!longest)longest=osc;}
   const cleanup=longest.onended;longest.onended=()=>{cleanup();if(generation===ticket){current=[];mode='';update();tell('Cuenco finalizado. En silencio.');}};tell('Cuenco sintetizado · '+hz+' Hz.');
  }catch{if(generation===ticket)stop('No se pudo reproducir el cuenco.');}
 }
 const handlers=buttons.map(b=>{const f=()=>ambience(b.dataset.ambience);b.addEventListener('click',f);return[b,f];});
 stopButton.addEventListener('click',stopClick);bowl.addEventListener('click',strike);slider.addEventListener('input',gain);function stopClick(){stop();}
 function dispose(){if(disposed)return;disposed=true;stop();for(const[b,f]of handlers)b.removeEventListener('click',f);stopButton.removeEventListener('click',stopClick);bowl.removeEventListener('click',strike);slider.removeEventListener('input',gain);try{const closing=ctx?.close();closing?.catch?.(()=>{});}catch{}ctx=null;master=null;}
 update();tell(Context?'En silencio.':'Sonido sintetizado no disponible en este navegador.');return {stop,dispose};
}
