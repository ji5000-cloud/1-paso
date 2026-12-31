// Consejos generales de técnica y hábitos, para personas sanas. Nada de dietas, dosis ni tratamiento de lesiones.
export const TIPS={
  bench:['Press de banca: junta los omóplatos y apoya bien los pies antes de bajar la barra.','Press de banca: con mucho peso, pide a alguien que te cuide o usa los seguros.'],
  incline:['Press inclinado: con una inclinación suave trabajas pecho; si es muy alta, trabaja más el hombro.'],
  ohp:['Press de hombros: aprieta abdomen y glúteos para no arquear la espalda.'],
  dip:['Fondos: baja solo hasta donde el hombro se sienta cómodo.'],
  pushup:['Flexiones: el cuerpo va recto, de la cabeza a los talones. Si te cuesta, apoya las manos en un banco.'],
  fly:['Aperturas: deja los codos un poco doblados y no bajes más allá de lo cómodo.'],
  pullup:['Dominadas: empieza llevando los hombros hacia abajo, y baja lento.'],
  pulldown:['Jalón: lleva los codos hacia las costillas en vez de tirar con las manos.'],
  row:['Remo: mantén la espalda firme; si tienes que balancearte, baja el peso.'],
  cablerow:['Remo en polea: termina juntando los omóplatos, sin echarte hacia atrás.'],
  facepull:['Face pull: usa poco peso y lleva las manos a los lados de la cara.'],
  shrug:['Encogimientos: sube recto, sin girar los hombros.'],
  lateral:['Elevaciones laterales: sube hasta la altura del hombro, sin impulso.'],
  curl:['Curl: deja los codos quietos junto al cuerpo y baja lento.'],
  pushdown:['Tríceps en polea: solo se mueve el antebrazo; los codos van pegados al cuerpo.'],
  skull:['Press francés: apunta los codos al techo y controla la bajada.'],
  squat:['Sentadilla: las rodillas siguen la dirección de los pies y el talón no se despega.','Sentadilla: toma aire y aprieta el abdomen antes de bajar.'],
  legpress:['Prensa: no bloquees las rodillas arriba ni despegues la cadera del asiento.'],
  lunge:['Zancadas: da un paso largo y apoya el peso en el talón de adelante.'],
  legext:['Extensión de piernas: sube sin tirones y baja en unos 3 segundos.'],
  legcurl:['Curl femoral: no despegues la cadera del banco al subir.'],
  deadlift:['Peso muerto: la barra va pegada a las piernas y la espalda, firme todo el recorrido.','Peso muerto: si la espalda se redondea, baja el peso.'],
  rdl:['Peso muerto rumano: lleva la cadera hacia atrás y para cuando sientas estirar la parte de atrás del muslo.'],
  hipthrust:['Empuje de cadera: aprieta los glúteos arriba un segundo, sin arquear la espalda baja.'],
  calf:['Pantorrillas: haz una pausa arriba y otra abajo; sin rebotes.'],
  crunch:['Abdominales: sube con el abdomen, sin tirar del cuello con las manos.'],
  plank:['Plancha: aprieta glúteos y abdomen. Cuando la cadera se cae, la serie terminó.'],
  legraise:['Elevación de piernas: evita balancearte; si te cuesta, dobla las rodillas.'],
  stretch:['Estirar: llega hasta sentir tensión, nunca dolor, y respira lento.'],
  birddog:['Bird dog: estira brazo y pierna contrarios sin que se mueva la cadera.'],
  cardio:['Cardio: a un ritmo suave deberías poder conversar.'],
};
export const GENERAL=[
  'Haz una o dos series livianas del primer ejercicio antes de cargar peso.',
  'Cuando completes todas las repeticiones con buena técnica, sube un poco el peso.',
  'Dormir bien también es parte del entrenamiento.',
  'Lleva agua y toma sorbos entre series.',
  'Anota el peso real de cada serie: así sabes cuándo avanzas.',
  'Bajar el peso lento y controlado vale tanto como subirlo.',
  'Un dolor punzante no es normal: para, y si sigue, consulta a un profesional.',
  'Mejor un entrenamiento corto que ninguno.',
];
// Alterna: un día algo de lo que toca entrenar y al siguiente uno general.
export function tipFor(figures,date){
  const n=Math.round(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/864e5),own=[...new Set(figures)].flatMap(f=>Object.hasOwn(TIPS,f)?TIPS[f]:[]);
  const list=own.length&&n%2?own:GENERAL;
  return list[(own.length?Math.floor(n/2):n)%list.length];
}
