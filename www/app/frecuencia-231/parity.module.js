import {kinInfo,kinNumber,parseDate,mod} from "./core.module.js";
import {oracle,CASTLES,ARCHETYPES,birthWave,digitRoot} from "./galaxy-core.module.js";
export const ROLES={
 destino:{label:"Destino",icon:"✺",meaning:"Tu centro y la cualidad que puedes reconocer en ti.",action:"¿Cómo quiero expresar hoy esta cualidad sin exigirme ser perfecto?"},
 guia:{label:"Guía",icon:"✦",meaning:"Una dirección simbólica para orientar tus decisiones.",action:"¿Qué elección me acerca a lo que quiero cuidar?"},
 analogo:{label:"Análogo",icon:"◇",meaning:"Un recurso complementario y una fuente simbólica de apoyo.",action:"¿Qué recurso o apoyo puedo aceptar sin perder mi propio criterio?"},
 antipoda:{label:"Antípoda",icon:"↔",meaning:"Un contraste que invita a reconocer nuevos puntos de vista.",action:"¿Qué tensión puedo mirar desde otro ángulo sin tener que resolverla hoy?"},
 oculto:{label:"Oculto",icon:"✧",meaning:"Una faceta menos visible, abierta a la exploración interior.",action:"¿Qué posibilidad suele quedar fuera de mi atención?"}
};
const archetypes=[
"Fuerza Primigenia: reconocer el impulso de cuidar y comenzar.","Suma Sacerdotisa: palabra, escucha e intuición.","Soñador: abrir espacio a imaginación y descanso.","Inocente: mirar con curiosidad, cultivar sin forzar y dar forma al potencial.","Iniciado Serpiente: atender al cuerpo y sus límites.","Hierofante: aprender a cerrar y abrir umbrales.","Avatar: dar cuerpo al conocimiento mediante la acción.","Artista: encontrar sentido y belleza en la vida cotidiana.","Sanadora: acompañar el movimiento emocional sin juzgar.","Compasivo: cuidar vínculos, incluida la relación contigo.","Ilusionista: descubrir el juego, mirar lo extraordinario en lo cotidiano y convertir las ideas en experiencias reales.","Sabio: ejercer voluntad con responsabilidad.","Profeta: explorar preguntas y horizontes sin adivinar.","Mago: habitar el presente sin controlar lo incierto.","Vidente: ampliar perspectivas y distinguir hechos de interpretaciones.","Descubridor: recuperar el valor de preguntar.","Navegante: elegir dirección atendiendo a señales y hechos.","Yogui: observar reflejos internos con honestidad.","Cambiador de Mundos: transformar lo que esté a tu alcance.","Iluminado: apreciar el presente y compartir claridad."
];
export function roleReading(natal,key,date){
 const role=ROLES[key],chart=oracle(natal),cell=chart?.[key],day=kinInfo(kinNumber(date));if(!role||!cell)return null;
 return {role,cell,day,detail:role.meaning+" "+cell.quality+" · "+cell.stage+".",resonance:day?
 "El día propone "+day.quality.toLowerCase()+" y "+day.stage.toLowerCase()+". Desde "+role.label.toLowerCase()+", puedes explorar la relación con "+cell.quality.toLowerCase()+" y "+cell.stage.toLowerCase()+". "+role.action+" "+day.tonePrompt
 : "En la pausa del 29 de febrero no hay Kin diario. "+role.action};
}
export function annualReading(natal,yearKin){
 const a=kinInfo(natal),b=kinInfo(yearKin);if(!a||!b)return null;
 let relationship=a.seal===b.seal?"El sello anual coincide con el natal: invitación a releer esa cualidad desde una etapa nueva.":a.color===b.color?"Comparten color: símbolos de una familia de cualidades, sin determinar resultados.":"El sello anual aporta un contraste simbólico con tu origen.";
 let toneRelationship=a.tone===b.tone?"El tono vuelve a tu etapa natal.":"El tono anual invita a pasar de "+a.stage.toLowerCase()+" a explorar "+b.stage.toLowerCase()+".";
 let themes=[b.prompt,b.tonePrompt,a.prompt];
 if(natal===4&&yearKin===249){
 relationship="La Luna Lunar Roja propone fluir con lo que se mueve por dentro. Tu Semilla Autoexistente necesita forma y dirección: este tránsito invita a distinguir entre dar estructura a lo que crece y tratar de controlar aquello que necesita su tiempo. No te exige abandonar tus planes, sino hacerles espacio para cambiar cuando tu realidad cambie.";
 toneRelationship="El tono Lunar 2 simboliza el desafío y la polaridad. Frente a tu tono natal 4, Forma, puede servirte para explorar dos necesidades legítimas: sostener lo que construyes y permitirte sentir sin juzgar. La tensión no es un fallo: quizá sea una señal para ajustar la forma sin renunciar a lo que importa.";
 themes=["¿Qué emoción puedo reconocer antes de decidir qué forma dar a lo que estoy creando?","¿Qué estructura me sostiene y cuál me impide adaptarme a lo que está cambiando?","¿Cómo cuidar mi proyecto o vínculo sin exigirle que crezca al ritmo que había imaginado?"];
 }else if(natal===231&&yearKin===171){
 relationship="El Mono Lunar Azul comparte tu sello natal de magia y juego: no trae un símbolo ajeno, sino otra manera de explorar una cualidad que ya reconoces. Tu Mono Planetario invita a materializar lo imaginado; el tránsito Lunar plantea mirar de frente las tensiones, sin usar el humor para ignorar lo importante ni convertir toda idea en una obligación.";
 toneRelationship="El tono Lunar 2 simboliza desafíos y dualidad. Frente a tu tono natal 10, Manifestación, la reflexión está en equilibrar impulso creativo y atención a los límites. Antes de dar forma a una idea, prueba dos caminos: uno que te divierta y otro que responda a una necesidad real. Puedes elegir, combinarlos o dejar descansar ambos.";
 themes=["¿Qué situación puedo mirar con curiosidad y humor amable, sin dejar de reconocer los hechos?","¿Qué tensión hay entre lo que me ilusiona crear y lo que realmente necesito hoy?","¿Qué pequeña idea merece volverse real sin perder el disfrute de jugar con ella?"];
 }
 return {natal:a,kin:b,relationship,toneRelationship,themes,archetype:archetypes[b.seal-1]};
}
export function natalDetail(natal){const i=kinInfo(natal);if(!i)return null;return {i,archetype:archetypes[i.seal-1],castle:CASTLES[i.castle-1],numerology:digitRoot(natal)}}
export function personalWave(natal,birth){const i=kinInfo(natal);if(!i)return[];const valid=parseDate(birth)&&kinNumber(birth)===natal,days=valid?birthWave(birth):[];return Array.from({length:13},(_,n)=>({date:days?.[n]||null,...kinInfo(i.waveStart+n)}))}
export function symbolicCard(natal,date,counter=0){const d=parseDate(date);if(!d||!kinInfo(natal))return null;const turn=Math.floor(d.getTime()/86400000),k=mod(turn+natal*17+counter*37,260)+1;return kinInfo(k)}


// The collective year follows the 13-moon Dreamspell cycle, 26 July to 25 July.
export function collectiveReading(natal,personalKin,date){
 const born=kinInfo(natal),personal=kinInfo(personalKin),day=parseDate(date);if(!born||!personal||!day)return null;
 const civil=day.getUTCFullYear(),y=date.slice(5)>="07-26"?civil:civil-1;
 const start=String(y).padStart(4,"0")+"-07-26",end=String(y+1).padStart(4,"0")+"-07-25",kin=kinInfo(kinNumber(start));if(!kin)return null;
 let collective=kin.quality+" · "+kin.stage+". "+kin.prompt+" "+kin.tonePrompt;
 let relation="Tu origen, "+born.name+", propone "+born.quality.toLowerCase()+" y "+born.stage.toLowerCase()+". El año colectivo ofrece otra lente simbólica: "+kin.quality.toLowerCase()+" y "+kin.stage.toLowerCase()+".";
 let transit="Tu tránsito personal, "+personal.name+", aporta "+personal.quality.toLowerCase()+" y "+personal.stage.toLowerCase()+". Explora qué parte de ambas perspectivas puedes llevar a una elección coherente con tus valores, sin confundir símbolos con hechos.";
 let prompts=[kin.prompt,personal.prompt,born.tonePrompt];
 if(kin.kin===229){
  collective="Luna Galáctica Roja, sello 9 y tono 8. La Luna evoca el fluir de las emociones; el tono Galáctico invita a la integridad y a la coherencia entre lo que sientes, lo que valoras y lo que haces. No es una descripción de cómo se comportará el mundo, sino un marco simbólico para mirar el ciclo compartido.";
  if(natal===4){
   relation="Tu Semilla Autoexistente Amarilla busca dar forma al potencial. La Luna colectiva ofrece un contraste: una estructura puede ayudar a cuidar lo que está creciendo, pero no necesita encerrar lo que cambia. Integridad, en este caso, invita a ajustar los planes para que representen lo que importa de verdad, incluso cuando una emoción pide espacio.";
   if(personalKin===249){
    transit="Aquí concurren dos Lunas: Luna Lunar Roja en tu año personal y Luna Galáctica Roja en el colectivo. Comparten sello de fluir, pero el tono 2 te invita a mirar la tensión entre necesidades, y el 8 a actuar de forma coherente con tus valores. Tu tono natal 4 aporta un modo concreto de encauzar lo que sientes: dar una forma flexible, en lugar de decidir desde la urgencia.";
    prompts=["¿Qué emoción me está mostrando una necesidad que no había tenido en cuenta al hacer mis planes?","¿Qué estructura puedo ajustar para cuidar a la vez lo que siento y lo que quiero cultivar?","¿Qué acción pequeña expresaría hoy la coherencia que deseo, sin exigir que todo esté resuelto?"];
   }
  }else if(natal===231){
   relation="Tu Mono Planetario Azul aporta juego, magia y manifestación. La Luna colectiva pertenece a la misma onda del Viento Blanco que tu Kin natal; sus símbolos permiten enlazar expresión, emoción y creatividad. La integridad del tono 8 invita a conservar el humor y la curiosidad sin usarlos para ocultar lo que necesitas expresar.";
   if(personalKin===171){
    transit="Tu Mono Lunar Azul repite el sello natal, ahora desde el desafío del tono 2. La Luna colectiva aporta una clave complementaria: reconocer la emoción que acompaña a cada contraste; después, el tono 8 invita a actuar de acuerdo con tus valores. Tu tono natal 10, Manifestación, sirve para traducir una intuición o juego creativo en una acción auténtica y posible.";
    prompts=["¿Qué emoción se esconde detrás de una broma o una idea que me ronda?","¿Qué dos caminos me ilusionan y cuál expresa con más sinceridad lo que necesito ahora?","¿Qué gesto creativo puedo manifestar hoy sin usar el humor para esquivar lo importante?"];
   }
  }
 }
 return {kin,start,end,collective,relation,transit,prompts};
}
