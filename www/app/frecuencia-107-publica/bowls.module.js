const FREQUENCIES=[174,285,396,417,528,639,741,852,963];
const CACHE='frecuencia107-shell-1.4.0';
const n=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const file=hz=>'./assets/bowls/cuenco-'+hz+'.mp3';
export function mountBowls(root,{onPlay}={}){
 if(!root)return;
 let current=0,generation=0;const audio=n('audio');audio.controls=true;audio.preload='none';audio.hidden=true;audio.loop=true;audio.volume=.35;
 const status=n('p','muted','Elige la frecuencia que te apetezca escuchar.');status.setAttribute('role','status');
 const wheel=n('div','bowl-wheel');wheel.setAttribute('aria-hidden','true');for(let i=0;i<4;i++)wheel.append(n('i'));const centre=n('span','bowl-hz','∞');wheel.append(centre);
 const buttons=n('div','bowl-grid');const setStatus=t=>{status.textContent=t;wheel.classList.toggle('playing',!!current&&!audio.paused);for(const b of buttons.children){const a=Number(b.dataset.hz)===current&&!audio.paused;b.setAttribute('aria-pressed',String(a));b.classList.toggle('active',a)}};
 function stop(){generation++;audio.pause();audio.removeAttribute('src');audio.load();audio.hidden=true;current=0;centre.textContent='∞';setStatus('En silencio.')}
 function play(hz){const g=++generation;onPlay?.();audio.pause();current=hz;centre.textContent=hz+' Hz';audio.src=file(hz);audio.hidden=false;audio.volume=+volume.value;setStatus(`Preparando cuenco · ${hz} Hz…`);try{const p=audio.play();p?.catch(()=>{if(g===generation)setStatus('Pulsa ▶ en el reproductor para intentar iniciar el sonido.')})}catch{setStatus('Pulsa ▶ para iniciar el sonido.')}}
 for(const hz of FREQUENCIES){const b=n('button','bowl-choice');b.type='button';b.dataset.hz=String(hz);b.setAttribute('aria-pressed','false');b.append(n('strong','',String(hz)),n('small','','Hz'));b.addEventListener('click',()=>{if(current===hz&&!audio.paused)stop();else play(hz)});buttons.append(b)}
 const volume=n('input');volume.type='range';volume.min='0';volume.max='1';volume.step='.01';volume.value='.35';volume.id='bowlVolume';volume.addEventListener('input',()=>audio.volume=+volume.value);
 const label=n('label','','Volumen');label.htmlFor='bowlVolume';
 audio.addEventListener('playing',()=>setStatus(`Reproduciendo: cuenco de ${current} Hz · tono fundamental sintetizado.`));audio.addEventListener('pause',()=>{if(current)setStatus(`En pausa: ${current} Hz.`)});audio.addEventListener('error',()=>{if(current)setStatus('No se pudo cargar el sonido. Comprueba tu conexión.')});
 const silence=n('button','button ghost small','Silencio');silence.type='button';silence.addEventListener('click',stop);
 const control=n('div','wrap-actions');control.append(silence);
 const info=n('details','sound-credits');info.append(n('summary','','Origen y uso de las frecuencias'),n('p','muted fineprint','Nueve sonidos originales sintetizados con resonancia modal inspirada en cuencos de cuarzo. Cada archivo tiene un tono fundamental medido con análisis espectral; no es una grabación de un cuenco físico. El número en Hz expresa ciclos por segundo. La tradición contemporánea Solfeggio se utiliza aquí como inspiración sonora, no como tratamiento ni prueba de propiedades mágicas. Escucha al volumen que te resulte cómodo.'));
 root.append(n('p','eyebrow','CUENCOS · RESONANCIA'),n('h2','','Cuencos de luz'),n('p','muted','Un golpe suave, una resonancia que se expande y se desvanece. Explora nueve tonos fundamentales, de graves a agudos, sin melodías.'),wheel,buttons,label,volume,audio,control,status,info);return {stop};
}
