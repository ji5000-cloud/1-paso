import test from 'node:test';
import assert from 'node:assert/strict';
import {FIGURES,matchFigure,figureSvg,defaultUnit} from '../js/figures.js';
test('asocia nombres comunes',()=>{
  const m={'Press de banca':'bench','press inclinado con mancuernas':'incline','Press militar':'ohp','Sentadilla':'squat','Curl femoral':'legcurl','Curl de bíceps':'curl','Curl martillo':'curl','Peso muerto rumano':'rdl','Peso muerto':'deadlift','Jalón al pecho':'pulldown','Dominadas':'pullup','Remo con barra':'row','Remo en polea sentado':'cablerow','Elevaciones laterales':'lateral','Extensión de cuádriceps':'legext','Extensión de tríceps en polea':'pushdown','Prensa de piernas':'legpress','Zancadas':'lunge','Hip thrust':'hipthrust','Plancha':'plank','Abdominales':'crunch','Flexiones':'pushup','Fondos en paralelas':'dip','Aperturas con mancuernas':'fly','Elevación de talones':'calf','Press francés':'skull','Face pull':'facepull','Encogimientos':'shrug','Bench press':'bench','Cinta de correr':'cardio','Elevación de piernas':'legraise','Pantorrillas':'calf','Sentadilla búlgara':'bulgarian','Crunch en polea':'crunch','Zzz':'generic'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('todo dibujo es válido',()=>{ for(const k of Object.keys(FIGURES)){const s=figureSvg(k); assert.match(s,/^<svg[^]*<\/svg>$/); assert.doesNotMatch(s,/NaN|undefined/)} for(const k of ['no-existe','constructor','toString','__proto__']) assert.match(figureSvg(k),/Otro ejercicio/);});
test('nombres parecidos no reciben el dibujo de otro ejercicio',()=>{
  const m={'Press de piernas':'legpress','Curl de piernas':'legcurl','Curl nórdico':'legcurl','Flexión de rodilla':'legcurl','Flexiones de rodillas':'pushup','Prensa de hombros':'ohp','Prensa de pecho':'bench','Prensa militar':'ohp','Prensa francesa':'skull','Prensa inclinada':'legpress','Crunch bicicleta':'crunch','Abdominales en bicicleta':'crunch','Bicicleta estática':'bike','Jalón de tríceps':'pushdown','Jalón tras nuca':'pulldown','Jalón a la cara':'facepull','Push press':'ohp','Press tras nuca':'ohp','Elevación de cadera':'hipthrust','Remo al mentón':'shrug','Elevación lateral de pierna':'generic','Flexión lateral de tronco':'generic','Caminata del granjero':'generic','Press Pallof':'generic'};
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
  const m={'Remo iso-lateral':'row','Remo sentado en cable':'cablerow','Vuelos posteriores en cable':'lateral','Vuelos posteriores':'lateral','Bird dog':'birddog','Movilidad de cadera y tobillo':'stretch','Movilidad de hombros y columna':'stretch','Estiramientos suaves':'stretch','Bicicleta al aire libre o estática, ritmo cómodo':'bike','Caminata suave (alternativa a bicicleta)':'cardio','Press pecho en máquina':'chestpress','Extensión tríceps con cuerda':'pushdown','Press francés barra Z':'skull','Cruces de poleas':'cablefly','Elevaciones de piernas':'legraise','Flexiones / lagartijas':'pushup','Dominadas asistidas o libres':'pullup','Pantorrilla en máquina':'calf','Pec deck':'pecdeck','Curl predicador con barra':'preacher','Extensión de pierna':'legext','Elevaciones laterales':'lateral'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('máquinas y ejercicios nuevos tienen su propio dibujo',()=>{
  const m={'Abducción de cadera en máquina':'abductor','Aducción de cadera en máquina':'adductor','Patada de glúteo en polea':'kickback','Remo en máquina':'machinerow','Remo con mancuerna a una mano':'dbrow','Press de hombros con mancuernas':'dbpress','Press de pecho en máquina':'chestpress','Curl en polea baja':'cablecurl','Extensión sobre la cabeza con mancuerna':'overhead','Sentadilla en Smith':'smith','Sentadilla hack en máquina':'hack','Sentadilla goblet':'goblet','Subida al cajón':'stepup','Curl femoral sentado en máquina':'seatedlegcurl','Curl femoral acostado en máquina':'legcurl','Pantorrillas sentado en máquina':'seatedcalf','Balanceo con pesa rusa (swing)':'swing','Extensión lumbar en banco romano':'backext','Plancha lateral':'sideplank','Escaladores (mountain climbers)':'climber','Giro ruso':'twist','Bicho muerto (dead bug)':'deadbug','Gato y camello':'catcow','Elíptica':'elliptical','Escaladora':'stairs','Remo ergómetro':'rower','Saltar la cuerda':'rope','Saltos de tijera (jumping jacks)':'jack','Sentadilla isométrica en pared':'wallsit','Trotadora':'cardio','Aperturas en máquina (peck deck)':'pecdeck','Aperturas inversas en máquina':'lateral','Press de banca en Smith':'bench'};
  for(const [n,k] of Object.entries(m)) assert.equal(matchFigure(n),k,n);
});
test('el atleta cabe en el cuadro durante todo el movimiento',()=>{
  for(const k of Object.keys(FIGURES)) for(const [,v] of figureSvg(k,true).matchAll(/ (?:d|values)="([^"]*)"/g)) for(const f of v.split(';')) if(/^M/.test(f)&&!/Q/.test(f)) for(const [,x,y] of f.replace(/A[\d.]+ [\d.]+ 0 0 0 /g,'L').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) assert.ok(+x>-3&&+x<163&&+y>-4&&+y<119,`${k}: ${x},${y}`);
});

import fs from 'node:fs';
import {GUIDES,CLIPS,clip,poster} from '../js/guias.js';
test('cada dibujo tiene su guía: qué trabaja, dos consejos y un error',()=>{
  for(const k of Object.keys(FIGURES)) if(k!=='generic'){const g=GUIDES[k];assert.equal(g?.length,4,k);assert.ok(g.every(t=>t.length>3&&t.length<75&&!/[<>&"]/.test(t)),k);assert.match(g[3],/^No /,k)}
  for(const k of Object.keys(GUIDES)) assert.ok(FIGURES[k],k);
});
test('las animaciones 3D existen, no pesan demasiado y sus portadas quedan para usar sin internet',()=>{
  const root=new URL('../',import.meta.url),size=f=>fs.statSync(new URL(f.split('?')[0],root)).size,sw=fs.readFileSync(new URL('sw.js',root),'utf8');
  for(const k of CLIPS){assert.ok(FIGURES[k],k);const s=size(clip(k));assert.ok(s>3e4&&s<7e5,`${k}: ${s}`);assert.ok(size(poster(k))<2e4,k);assert.ok(sw.includes(`'${poster(k)}'`),k)}
});
