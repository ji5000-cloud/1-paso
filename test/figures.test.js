import test from 'node:test';
import assert from 'node:assert/strict';
import {FIGURES,matchFigure,figureSvg,defaultUnit} from '../js/figures.js';
test('asocia nombres comunes',()=>{
  const m={'Press de banca':'bench','press inclinado con mancuernas':'incline','Press militar':'ohp','Sentadilla':'squat','Curl femoral':'legcurl','Curl de bíceps':'curl','Curl martillo':'curl','Peso muerto rumano':'rdl','Peso muerto':'deadlift','Jalón al pecho':'pulldown','Dominadas':'pullup','Remo con barra':'row','Remo en polea sentado':'cablerow','Elevaciones laterales':'lateral','Extensión de cuádriceps':'legext','Extensión de tríceps en polea':'pushdown','Prensa de piernas':'legpress','Zancadas':'lunge','Hip thrust':'hipthrust','Plancha':'plank','Abdominales':'crunch','Flexiones':'pushup','Fondos en paralelas':'dip','Aperturas con mancuernas':'fly','Elevación de talones':'calf','Press francés':'skull','Face pull':'facepull','Encogimientos':'shrug','Bench press':'bench','Cinta de correr':'cardio','Elevación de piernas':'legraise','Pantorrillas':'calf','Sentadilla búlgara':'lunge','Crunch en polea':'crunch','Zzz':'generic'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('todo dibujo es válido',()=>{ for(const k of Object.keys(FIGURES)){const s=figureSvg(k); assert.match(s,/^<svg[^]*<\/svg>$/); assert.doesNotMatch(s,/NaN|undefined/)} for(const k of ['no-existe','constructor','toString','__proto__']) assert.match(figureSvg(k),/Otro ejercicio/);});
test('nombres parecidos no reciben el dibujo de otro ejercicio',()=>{
  const m={'Press de piernas':'legpress','Curl de piernas':'legcurl','Curl nórdico':'legcurl','Flexión de rodilla':'legcurl','Flexiones de rodillas':'pushup','Prensa de hombros':'ohp','Prensa de pecho':'bench','Prensa militar':'ohp','Prensa francesa':'skull','Prensa inclinada':'legpress','Crunch bicicleta':'crunch','Abdominales en bicicleta':'crunch','Bicicleta estática':'cardio','Jalón de tríceps':'pushdown','Jalón tras nuca':'pulldown','Jalón a la cara':'facepull','Push press':'ohp','Press tras nuca':'ohp','Elevación de cadera':'hipthrust','Remo al mentón':'shrug','Elevación lateral de pierna':'generic','Flexión lateral de tronco':'generic','Caminata del granjero':'generic','Press Pallof':'generic'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('cada dibujo se anima con cuadros compatibles y vuelve al inicio',()=>{
  for(const k of Object.keys(FIGURES)){
    const s=figureSvg(k,true); assert.match(s,/<animate /,k); assert.doesNotMatch(s,/NaN|undefined/,k);
    for(const [,v] of s.matchAll(/values="([^"]*)"/g)){const f=v.split(';'); assert.equal(f[0],f.at(-1),k); assert.equal(new Set(f.map(x=>x.replace(/[\d.-]+/g,'#'))).size,1,k)}
    assert.doesNotMatch(figureSvg(k),/<animate/);
  }
});
test('las planchas se miden por tiempo',()=>{
  for(const n of ['Plancha','Plancha lateral','Plank','Sentadilla isométrica','Wall sit']) assert.equal(defaultUnit(n),'secs',n);
  for(const n of ['Sentadilla','Press de banca','Elevación de piernas']) assert.equal(defaultUnit(n),'reps',n);
});
test('rutina real: remo, vuelos, estirar y bird dog tienen su dibujo',()=>{
  const m={'Remo iso-lateral':'row','Remo sentado en cable':'cablerow','Vuelos posteriores en cable':'lateral','Vuelos posteriores':'lateral','Bird dog':'birddog','Movilidad de cadera y tobillo':'stretch','Movilidad de hombros y columna':'stretch','Estiramientos suaves':'stretch','Bicicleta al aire libre o estática, ritmo cómodo':'cardio','Caminata suave (alternativa a bicicleta)':'cardio','Press pecho en máquina':'bench','Extensión tríceps con cuerda':'pushdown','Press francés barra Z':'skull','Cruces de poleas':'fly','Elevaciones de piernas':'legraise','Flexiones / lagartijas':'pushup','Dominadas asistidas o libres':'pullup','Pantorrilla en máquina':'calf','Pec deck':'fly','Curl predicador con barra':'curl','Extensión de pierna':'legext','Elevaciones laterales':'lateral'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
