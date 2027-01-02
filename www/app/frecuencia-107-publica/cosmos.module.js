const images=[
 {id:'cliffs',name:'Acantilados cósmicos',object:'Nebulosa de Carina · NGC 3324',label:'NACIMIENTO',desc:'Montañas de gas y polvo iluminadas por estrellas jóvenes. La imagen revela pequeñas regiones donde siguen formándose nuevas estrellas.',question:'¿Qué está empezando a tomar forma en mí, aunque todavía no pueda verlo por completo?',url:'https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/',credit:'NASA, ESA, CSA, STScI'},
 {id:'pillars',name:'Pilares de la Creación',object:'Nebulosa del Águila · M16',label:'TRANSFORMACIÓN',desc:'Columnas de gas y polvo donde nacen estrellas. Webb observa en infrarrojo y permite distinguir estrellas jóvenes que el polvo oculta en luz visible.',question:'¿Qué necesito sostener y qué puedo dejar que se transforme?',url:'https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/',credit:'NASA, ESA, CSA, STScI; procesado Joseph DePasquale, Anton Koekemoer y Alyssa Pagan (STScI)'},
 {id:'tarantula',name:'Nebulosa de la Tarántula',object:'30 Doradus · Gran Nube de Magallanes',label:'CONEXIÓN',desc:'Una inmensa región de formación estelar en una galaxia vecina. Los jóvenes cúmulos y las nubes de polvo dibujan un paisaje cambiante.',question:'¿Qué vínculo me ayuda a sentir que formo parte de algo más amplio?',url:'https://science.nasa.gov/asset/webb/tarantula-nebula-nircam-image/',credit:'NASA, ESA, CSA, STScI, Webb ERO Production Team'},
 {id:'orion',extension:'svg',name:'Orión',object:'Constelación · siete estrellas principales',label:'ORIENTACIÓN',desc:'El patrón de Orión une Betelgeuse, Bellatrix, Mintaka, Alnilam, Alnitak, Saiph y Rigel desde nuestra perspectiva terrestre. Las líneas son una convención visual: las estrellas se encuentran a distancias distintas.',question:'¿Qué puntos de referencia me ayudan cuando pierdo el rumbo?',url:'https://science.nasa.gov/universe/stories/quick-reads/discovering-the-universe-through-the-constellation-orion/',credit:'Esquema original, inspirado en datos educativos de NASA; no es una carta de observación.'}
];
const n=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
export function mountCosmos(root,{onReflect}={}){
 const dialog=document.getElementById('cosmosDialog'),stage=document.getElementById('cosmosStage');
 if(!root||!dialog||!stage)return;
 function open(item){
  stage.replaceChildren();
  const im=n('img','cosmos-large');im.src='./assets/cosmos/'+item.id+'.'+(item.extension||'webp');im.alt=item.name+' · '+item.object;
  const source=n('a','text-btn','Ver imagen original y créditos');source.href=item.url;source.target='_blank';source.rel='noopener noreferrer';
  const reflect=n('button','button primary','Contemplar esta lectura');reflect.type='button';reflect.addEventListener('click',()=>{dialog.close();onReflect?.(item.name,item.question+'\n\n')});
  stage.append(im,n('p','eyebrow',item.object),n('h2','',item.name),n('p','muted',item.desc),n('p','gold',item.question),n('p','fineprint muted',item.extension==='svg'?item.credit:'Imagen real: '+item.credit+'. Colores de la representación infrarroja.'),source,reflect);
  dialog.showModal();
 }
 for(const item of images){
  const btn=n('button','cosmos-card');btn.type='button';btn.setAttribute('aria-label','Explorar '+item.name);
  const img=n('img');img.src='./assets/cosmos/'+item.id+'.'+(item.extension||'webp');img.alt=item.name;img.loading='lazy';img.decoding='async';
  const caption=n('div','cosmos-caption');caption.append(n('p','eyebrow',item.label),n('strong','',item.name),n('span','',item.object));
  btn.append(img,caption);btn.addEventListener('click',()=>open(item));root.append(btn);
 }
}
