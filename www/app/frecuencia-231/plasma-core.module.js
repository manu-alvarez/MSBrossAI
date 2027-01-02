import {moonDate} from './galaxy-core.module.js?v=1.4.0';
export const PLASMAS=Object.freeze([
 {name:'Dali',color:'#f9d879',colorName:'amarillo',chakra:'Corona · Sahasrāra',chakraColor:'#c8a9ff',position:'corona',petals:1000,mantra:'OM',action:'Enfocar',gate:108,archetype:'Dragón · Fuerza Primigenia',question:'¿A qué quiero prestar atención hoy?'},
 {name:'Seli',color:'#f07885',colorName:'rojo',chakra:'Raíz · Mūlādhāra',chakraColor:'#ff6b73',position:'raíz',petals:4,mantra:'HRAM',action:'Fluir',gate:291,archetype:'Mano · Avatar',question:'¿Qué ritmo me sostiene en este momento?'},
 {name:'Gamma',color:'#e4efff',colorName:'blanco',chakra:'Entrecejo · Ājñā',chakraColor:'#9893ee',position:'entrecejo',petals:2,mantra:'HRAHA',action:'Pacificar',gate:144,archetype:'Viento · Suma Sacerdotisa',question:'¿Qué idea necesita reposar antes de actuar?'},
 {name:'Kali',color:'#71cfff',colorName:'azul',chakra:'Sacro · Svādhiṣṭhāna',chakraColor:'#f6a66f',position:'sacro',petals:6,mantra:'HRIM',action:'Establecer',gate:315,archetype:'Caminante del Cielo · Profeta',question:'¿Qué intención pequeña puedo convertir en un gesto?'},
 {name:'Alpha',color:'#f9d879',colorName:'amarillo',chakra:'Garganta · Viśuddha',chakraColor:'#6bc9ff',position:'garganta',petals:16,mantra:'HRAUM',action:'Liberar',gate:414,archetype:'Sol · Iluminado',question:'¿Qué palabra me gustaría expresar con autenticidad?'},
 {name:'Limi',color:'#f07885',colorName:'rojo',chakra:'Plexo solar · Maṇipūra',chakraColor:'#f3d16a',position:'plexo solar',petals:10,mantra:'HRUM',action:'Purificar',gate:402,archetype:'Espejo · Yogui',question:'¿Qué quiero conservar y qué puedo dejar ir?'},
 {name:'Silio',color:'#e4efff',colorName:'blanco',chakra:'Corazón · Anāhata',chakraColor:'#69d8ad',position:'corazón',petals:12,mantra:'HRAIM',action:'Descargar',gate:441,archetype:'Hunab Ku',question:'¿Qué me gustaría agradecer o reconocer al cerrar este ciclo?'}
]);
export const HEPTADS=Object.freeze([
 'Ser · Vitalidad sexual','Ser · Muerte','Ser · Conocimiento','Vitalidad sexual · Conocimiento',
 'Muerte · Conocimiento','Sueño · Arte','Sueño · Pureza','Sueño · Amor',
 'Arte · Amor','Pureza · Amor','Espíritu · Magia','Espíritu · Libre voluntad',
 'Espíritu · Profecía','Magia · Profecía','Libre voluntad · Profecía','Conciencia · Atemporalidad',
 'Conciencia · Visión','Conciencia · Inteligencia','Atemporalidad · Inteligencia','Visión · Inteligencia',
 'Meditación · Conocimiento','Autogeneración · Amor','Iluminación · Profecía','Navegación · Inteligencia',
 'Navegación · Meditación','Meditación · Autogeneración','Autogeneración · Iluminación','Iluminación · Navegación',
 'Unidad de Hunab Ku · Navegación','Unidad · Meditación','Unidad · Autogeneración','Unidad · Iluminación',
 'Vitalidad sexual · Navegación','Navegación · Libre voluntad','Muerte · Autogeneración','Autogeneración · Magia',
 'Arte · Meditación','Meditación · Visión','Pureza · Iluminación','Iluminación · Atemporalidad',
 'Visión · Vitalidad sexual','Muerte · Arte','Pureza · Magia','Libre voluntad · Atemporalidad',
 'Meditación · Vitalidad sexual','Meditación · Muerte','Autogeneración · Arte','Autogeneración · Pureza',
 'Iluminación · Magia','Iluminación · Libre voluntad','Navegación · Atemporalidad','Navegación · Visión'
]);
export const MOONS=['Magnética','Lunar','Eléctrica','Autoexistente','Entonada','Rítmica','Resonante','Galáctica','Solar','Planetaria','Espectral','Cristal','Cósmica'];
export const HEPTAD_PHASES=['Roja · Inicio · Conocimiento','Blanca · Refinamiento · Humildad','Azul · Transformación · Paciencia','Amarilla · Maduración · Poder'];
export function plasmaFor(date){
 const m=moonDate(date);if(!m||m.pause||m.outOfTime)return m||null;
 const index=(m.day-1)%7,week=Math.floor((m.day-1)/7);
 return {...m,index,plasma:PLASMAS[index],moonName:MOONS[m.moon-1],heptadName:HEPTADS[m.heptad-1],week:week+1,phase:HEPTAD_PHASES[week]};
}
export const MUDRAS=Object.freeze([
 {name:'Dhyāna',title:'Contemplación',gesture:'Deja las manos en el regazo, palmas hacia arriba, derecha sobre izquierda, sin tensión.',meaning:'Meditación en la iconografía budista.',question:'¿Qué sucede cuando simplemente observo?',source:'https://asia-archive.si.edu/wp-content/uploads/2020/05/ArtofBuddhism1.pdf#page=9',symbol:'meditation'},
 {name:'Añjali',title:'Saludo y reverencia',gesture:'Acerca ambas palmas delante del pecho, sin ejercer presión.',meaning:'Saludo y reverencia en diversas tradiciones del sur de Asia.',question:'¿A quién o a qué quiero expresar respeto?',source:'https://www.metmuseum.org/art/collection/search/37812',symbol:'prayer'},
 {name:'Abhaya',title:'Serenidad',gesture:'Eleva una mano a una altura cómoda, con la palma hacia delante y los dedos relajados.',meaning:'Ausencia de temor y gesto de tranquilidad en iconografía budista.',question:'¿Qué me ayuda a sentirme seguro en este momento?',source:'https://asia-archive.si.edu/wp-content/uploads/2020/05/ArtofBuddhism1.pdf#page=9',symbol:'open'},
 {name:'Varada',title:'Generosidad',gesture:'Deja una mano baja, palma hacia delante y dedos relajados hacia abajo.',meaning:'Generosidad u ofrecimiento en la iconografía budista.',question:'¿Qué puedo ofrecer sin dejar de cuidarme?',source:'https://www.metmuseum.org/ko/essays/recognizing-the-gods',symbol:'give'},
 {name:'Vitarka',title:'Discernimiento',gesture:'Acerca suavemente pulgar e índice hasta formar un círculo; deja los otros dedos relajados.',meaning:'Enseñanza y discurso en imágenes budistas.',question:'¿Qué he aprendido que quiero comprender mejor?',source:'https://www.metmuseum.org/art/collection/search/74832',symbol:'circle'},
 {name:'Dharmachakra',title:'Rueda de la enseñanza',gesture:'A la altura cómoda del pecho, forma círculos suaves con pulgar e índice de cada mano. Las posiciones varían.',meaning:'Enseñanza y puesta en movimiento de la rueda del Dharma.',question:'¿Qué comprensión puedo compartir?',source:'https://asia-archive.si.edu/wp-content/uploads/2020/05/ArtofBuddhism1.pdf#page=9',symbol:'wheel'},
 {name:'Bhūmisparśa',title:'Tocar la tierra',gesture:'Apoya una mano sobre el muslo, dedos hacia abajo; la otra descansa con palma hacia arriba. No necesitas inclinarte.',meaning:'La tierra como testigo en la iconografía budista.',question:'¿Qué realidad concreta puedo reconocer ahora?',source:'https://asia.si.edu/glossary/bhumisparsha-mudra/',symbol:'earth'}
]);
