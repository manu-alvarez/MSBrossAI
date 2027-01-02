import {kinInfo} from './core.module.js';
import {oracle,psiFor,ARCHETYPES} from './galaxy-core.module.js';

// Original symbolic prompts. The calendar supplies the actual seal/tone; no prediction or external service.
const FOCUS=Object.freeze([
 'reconocer qué necesita cuidado','expresar con sinceridad aquello que sabes','escuchar el deseo que acompaña tu silencio','cultivar una posibilidad pequeña','escuchar el cuerpo con respeto','dar espacio a un cambio pendiente','convertir comprensión en un gesto de cuidado','crear belleza con lo que tienes','dar espacio a una emoción sin juzgarla','cuidar un vínculo significativo','mirar tu experiencia con curiosidad','elegir desde tus valores','explorar algo que aún no conoces','escuchar sin intentar controlar todo','mirar una situación desde otra perspectiva','formular una pregunta honesta','distinguir lo observado de su interpretación','separar hechos y suposiciones','dar un paso pequeño hacia una transformación','reconocer algo por lo que estás agradecido'
]);
const MANO_FOCUS=Object.freeze([
 'convertir una necesidad de cuidado en un gesto concreto','poner en palabras el aprendizaje que puedes compartir','dar forma a una idea que llevaba tiempo en silencio','sembrar un proyecto mediante una acción pequeña','escuchar tu cuerpo antes de ofrecer tu energía','cerrar con cuidado aquello que ya cumplió su función','hacer tangible un conocimiento que has adquirido','crear algo sencillo que aporte armonía','dar espacio a una emoción antes de transformarla en acción','acercarte a un vínculo mediante un gesto de cuidado','experimentar con una solución nueva sin exigir perfección','elegir un paso que refleje tus valores','aplicar lo conocido a un terreno que aún exploras','hacer una pausa antes de intentar resolverlo todo','mirar tu trabajo desde una perspectiva más amplia','usar una pregunta honesta para mejorar un proceso','orientar el siguiente paso según hechos observables','distinguir entre lo que sabes y lo que supones','transformar una dificultad en una tarea que puedas abordar','compartir lo aprendido desde la gratitud'
]);
const METHOD=Object.freeze([
 'con un propósito sencillo','sin negar las tensiones presentes','mediante un gesto concreto','dándole una forma posible','reconociendo tus propios recursos','a un ritmo que puedas sostener','dejándote inspirar sin exigencias','siendo coherente con tus valores','cuidando una intención clara','llevándolo a una acción posible','soltando aquello que no necesitas cargar','compartiendo o pidiendo apoyo','con presencia en lo que sucede ahora'
]);
const ROLES=Object.freeze({
 destino:'Tu camino propio',guia:'Tu guía',analogo:'Tu apoyo',antipoda:'Tu desafío',oculto:'Tu complemento',arquetipo:'Tu arquetipo',psi:'Tu memoria simbólica'
});
const MANO_107=Object.freeze({
 destino:'La Mano Eléctrica Azul te invita a transformar lo comprendido en cuidado y servicio.',
 guia:'Tu Mono Eléctrico Azul abre una vía de juego, curiosidad y experimentación.',
 analogo:'Tu Humano Eléctrico Amarillo recuerda la libertad de elegir un gesto fiel a tus valores.',
 antipoda:'Tu Tierra Eléctrica Roja propone volver a lo concreto cuando te pierde el ruido.',
 oculto:'Tu Mago Espectral Blanco invita a escuchar antes de actuar y dejar espacio a lo que surge.',
 arquetipo:'Tu Avatar, la Mano creadora, invita a hacer visible un aprendizaje mediante una acción.',
 psi:'La Luna Planetaria Roja, como Psi Crono, ofrece una imagen para convertir una emoción en un acto de cuidado.'
});
export function personalDaily(natalKin,dayKin,role='destino',birthday=''){
 const natal=kinInfo(natalKin);if(!natal||!Object.hasOwn(ROLES,role))return null;
 const day=kinInfo(dayKin);
 let k=oracle(natalKin)[role],label=ROLES[role],lens;
 if(role==='arquetipo'){
  k=natal;label+=' · '+ARCHETYPES[natal.seal-1];
 }else if(role==='psi'){
  const p=birthday?psiFor(birthday):natalKin===107?49:null;k=kinInfo(p);if(!k)return null;
 }else if(!k)return null;
 // Only use the Kin 107 bespoke Psi line when the actual selected natal date gives Kin 49.
 if(natalKin===107&&(role!=='psi'||k.kin===49))lens=MANO_107[role];
 else if(role==='arquetipo')lens=`Tu figura simbólica ${ARCHETYPES[natal.seal-1]} parte de ${natal.sealName}: ${natal.quality.toLocaleLowerCase('es')}.`;
 else lens=`${label}, ${k.name} (Kin ${k.kin}), te propone ${k.quality.toLocaleLowerCase('es')}.`;
 if(!day&&dayKin!==0)return null;
 if(!day)return {label,context:`Kin ${natal.kin} · Día 0.0`,text:`${lens} Hoy, fuera de la cuenta en esta convención, contempla qué merece una pausa.`};
 const focus=(natalKin===107?MANO_FOCUS:FOCUS)[day.seal-1],method=METHOD[day.tone-1];
 const actions={
  destino:`Hoy puedes ${focus}, ${method}.`,
  guia:`Para orientar tu camino, prueba a ${focus}, ${method}.`,
  analogo:`Como apoyo, busca una forma de ${focus}, ${method}.`,
  antipoda:`Ante el desafío, empieza por ${focus}, ${method}, sin exigirte resolverlo todo.`,
  oculto:`Desde lo que aún no has visto, deja espacio para ${focus}, ${method}.`,
  arquetipo:`Dale una expresión concreta: intenta ${focus}, ${method}.`,
  psi:`Como memoria simbólica, observa si puedes ${focus}, ${method}.`
 };
 return {label,context:`Kin ${natal.kin} · Hoy Kin ${day.kin} ${day.name}`,text:`${lens} ${actions[role]}`};
}
