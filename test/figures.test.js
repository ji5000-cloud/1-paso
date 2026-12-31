import test from 'node:test';
import assert from 'node:assert/strict';
import {FIGURES,matchFigure,figureSvg} from '../js/figures.js';
test('asocia nombres comunes',()=>{
  const m={'Press de banca':'bench','press inclinado con mancuernas':'incline','Press militar':'ohp','Sentadilla':'squat','Curl femoral':'legcurl','Curl de bíceps':'curl','Curl martillo':'curl','Peso muerto rumano':'rdl','Peso muerto':'deadlift','Jalón al pecho':'pulldown','Dominadas':'pullup','Remo con barra':'row','Remo en polea sentado':'cablerow','Elevaciones laterales':'lateral','Extensión de cuádriceps':'legext','Extensión de tríceps en polea':'pushdown','Prensa de piernas':'legpress','Zancadas':'lunge','Hip thrust':'hipthrust','Plancha':'plank','Abdominales':'crunch','Flexiones':'pushup','Fondos en paralelas':'dip','Aperturas con mancuernas':'fly','Elevación de talones':'calf','Press francés':'skull','Face pull':'facepull','Encogimientos':'shrug','Bench press':'bench','Cinta de correr':'cardio','Elevación de piernas':'legraise','Pantorrillas':'calf','Sentadilla búlgara':'lunge','Crunch en polea':'crunch','Zzz':'generic'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('todo dibujo es válido',()=>{ for(const k of Object.keys(FIGURES)){const s=figureSvg(k); assert.match(s,/^<svg[^]*<\/svg>$/); assert.doesNotMatch(s,/NaN|undefined/)} assert.ok(figureSvg('no-existe').startsWith('<svg'));});
test('nombres parecidos no reciben el dibujo de otro ejercicio',()=>{
  const m={'Press de piernas':'legpress','Curl de piernas':'legcurl','Curl nórdico':'legcurl','Flexión de rodilla':'legcurl','Flexiones de rodillas':'pushup','Prensa de hombros':'ohp','Prensa de pecho':'bench','Prensa militar':'ohp','Prensa francesa':'skull','Prensa inclinada':'legpress','Crunch bicicleta':'crunch','Abdominales en bicicleta':'crunch','Bicicleta estática':'cardio','Jalón de tríceps':'pushdown','Jalón tras nuca':'pulldown','Jalón a la cara':'facepull','Push press':'ohp','Press tras nuca':'ohp','Elevación de cadera':'hipthrust','Remo al mentón':'shrug','Elevación lateral de pierna':'generic','Flexión lateral de tronco':'generic','Caminata del granjero':'generic','Press Pallof':'generic'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
