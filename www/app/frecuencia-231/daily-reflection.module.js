import {kinInfo,kinNumber,parseDate} from "./core.module.js";
// Symbolic and practical reflections; never forecasts or measurements.
const profiles={
 4:{
  lens:"Semilla Autoexistente Amarilla · potencial y forma",
  openings:["Tu interior guarda posibilidades que merecen tiempo.","No tienes que florecer para demostrar tu valor.","En el silencio puedes distinguir qué merece crecer.","Lo que nace en ti no necesita parecerse a nada."],
  pause:"No fuerces el crecimiento. Haz espacio para lo que ya está presente y permite que tu semilla descanse sin exigirle respuestas.",
  seals:[
   "cuida primero el terreno en el que quieres crecer",
   "pon en palabras la idea que tienes guardada",
   "dibuja la forma de un deseo sin juzgarlo",
   "elige una posibilidad y dale espacio en tu día",
   "escucha tu cuerpo antes de comprometerte con algo",
   "retira de tu camino una exigencia que ya no te sirve",
   "convierte una intención en un gesto de cuidado",
   "ordena un rincón o una creación para que respire",
   "deja que una emoción exista antes de darle forma",
   "cultiva un vínculo sin exigir que cambie",
   "juega con una idea antes de decidir cómo desarrollarla",
   "elige qué cultivar desde tus valores, no desde la presión",
   "explora una posibilidad distinta de tu plan habitual",
   "observa lo que ya está creciendo sin intervenir",
   "mira tu proyecto desde una perspectiva más amplia",
   "cuestiona si la estructura que seguiste todavía te sostiene",
   "revisa la dirección de una decisión con hechos y calma",
   "distingue un hecho de la historia que has construido sobre él",
   "permite que una idea cambie de forma sin perder su esencia",
   "reconoce algo pequeño que ya haya florecido"
  ]
 },
 231:{
  lens:"Mono Planetario Azul · magia y manifestación",
  openings:["La magia también habita en lo cotidiano.","Lo inesperado puede abrir una puerta a tu imaginación.","Tu curiosidad puede dar luz a lo ordinario.","No necesitas fingir solemnidad para escuchar lo profundo."],
  pause:"No hay espectáculo que ofrecer ni resultado que perseguir. Deja reposar tu imaginación; observa una cosa sencilla que te devuelva el asombro.",
  seals:[
   "regálate un gesto sencillo que nutra tu alegría",
   "juega con las palabras hasta encontrar una verdad que puedas decir",
   "convierte un sueño en una imagen, una nota o un boceto",
   "rescata una idea curiosa y prueba cómo hacerla tangible",
   "permite que el movimiento, el descanso o el juego te devuelvan presencia",
   "deja ir el papel que finges representar y prueba una respuesta nueva",
   "transforma una ocurrencia en algo útil para ti o para otra persona",
   "haz que un instante ordinario tenga un detalle de belleza",
   "deja que una emoción encuentre una salida creativa sin negarla",
   "comparte una risa, una escucha o una muestra de cariño auténtica",
   "inventa algo pequeño por puro placer y permite que exista",
   "elige por deseo propio en lugar de actuar por quedar bien",
   "atrévete a probar una ruta, pregunta o actividad distinta",
   "deja el truco a un lado y contempla la magia de estar presente",
   "imagina tres soluciones antes de asumir que solo existe una",
   "haz una pregunta incómoda con curiosidad, no para ganar",
   "observa una coincidencia con asombro y distingue lo que sabes de lo que imaginas",
   "mira una situación con humor amable sin eludir los hechos",
   "convierte un cambio imprevisto en una posibilidad creativa",
   "haz visible una alegría pequeña que normalmente pasaría desapercibida"
  ]
 }
};
const toneSteps=[
 "Empieza preguntándote qué quieres cuidar de verdad.",
 "Observa primero las dos necesidades que parecen enfrentadas.",
 "Ponlo en movimiento mediante una acción pequeña y posible.",
 "Dale una forma concreta que puedas reconocer.",
 "Recuerda qué recurso propio puedes usar sin exigirte más.",
 "Elige un ritmo que puedas sostener con calma.",
 "Deja un espacio a la inspiración antes de dar el siguiente paso.",
 "Comprueba si lo que haces se acerca a lo que valoras.",
 "Haz explícita tu intención, aunque solo sea para ti.",
 "Materialízalo en un pequeño acto visible, sin buscar perfección.",
 "Suelta algo innecesario para que ese gesto tenga espacio.",
 "Si te apetece, comparte el gesto o pide ayuda a alguien de confianza.",
 "Detente a apreciar lo vivido sin buscar otro resultado."
];
export function dailyReflection(natal,date){
 const p=profiles[natal],parsed=parseDate(date);if(!p||!parsed)return null;
 const n=kinNumber(date),day=kinInfo(n);
 // Every date selects a distinct rotation without random repetition on refresh.
 const variant=Math.abs(Math.floor(parsed.getTime()/86400000))%p.openings.length;
 if(!day)return {lens:p.lens,connection:"Pausa del 29 de febrero · sin Kin diario",message:p.openings[variant]+" "+p.pause,dayKin:0};
 return {lens:p.lens,connection:day.sealName+" · "+day.stage,message:p.openings[variant]+" Hoy, "+p.seals[day.seal-1]+". "+toneSteps[day.tone-1],dayKin:n};
}
