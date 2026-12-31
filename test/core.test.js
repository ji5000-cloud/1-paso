import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';

const ex=(name,o={})=>({id:name,name,sets:2,reps:10,target:'10',weight:20,rest:90,figure:null,photo:null,...o});
const mk=(o={})=>({v:1,days:[{id:'a',name:'Pecho',weekday:1,exercises:[ex('Banca'),ex('Fondos',{sets:1})]},{id:'b',name:'Pierna',weekday:null,exercises:[ex('Sentadilla')]}],history:[],session:null,...o});
const mon=new Date(2026,11,28,10), tue=new Date(2026,11,29,10);

test('pickDay: día de la semana, luego rotación',()=>{
  assert.equal(c.pickDay(mk(),mon).id,'a');
  assert.equal(c.pickDay(mk(),tue).id,'a');
  assert.equal(c.pickDay(mk({history:[{dayId:'a',end:1}]}),tue).id,'b');
  assert.equal(c.pickDay(mk({history:[{dayId:'b',end:1}]}),tue).id,'a');
  assert.equal(c.pickDay(mk({history:[{dayId:'borrado',end:1}]}),tue).id,'a');
  assert.equal(c.pickDay({days:[],history:[]},mon),null);
});
test('tocar guarda la serie, descansa y resiste el doble toque',()=>{
  const st=mk(), s=c.startSession(st,'a',1000);
  assert.equal(c.tapClock(s,5000),'saved');
  assert.deepEqual(s.exercises[0].done,[{reps:10,weight:20,at:5000}]);
  assert.equal(s.restEnd,95000);
  assert.equal(c.tapClock(s,5500),'ignored');
  assert.equal(s.exercises[0].done.length,1);
  assert.equal(s.restEnd,95000);
  assert.equal(c.finishRest(s,94999),false);
  assert.equal(c.finishRest(s,95000),true);
  assert.equal(s.index,0);
  assert.equal(s.restEnd,null);
});
test('un segundo toque deliberado salta el descanso; al completar pasa de ejercicio',()=>{
  const s=c.startSession(mk(),'a',0);
  c.tapClock(s,1000); assert.equal(c.tapClock(s,3000),'skipped');
  assert.equal(c.tapClock(s,3200),'ignored');
  c.tapClock(s,5000); assert.equal(s.index,0);
  c.finishRest(s,999999); assert.equal(s.index,1);
  assert.equal(c.tapClock(s,1000001),'complete');
  assert.equal(s.restEnd,null);
  assert.equal(c.tapClock(s,2000001),'ignored');
});
test('si saltó un ejercicio, vuelve a él al final',()=>{
  const s=c.startSession(mk(),'a',0); s.index=1;
  assert.equal(c.tapClock(s,1000),'saved'); c.finishRest(s,1e9); assert.equal(s.index,0);
});
test('descanso 0 pasa directo',()=>{
  const st=mk(); st.days[0].exercises[0].rest=0; const s=c.startSession(st,'a',0);
  assert.equal(c.tapClock(s,1000),'saved'); assert.equal(s.restEnd,null);
});
test('deshacer quita la última serie y detiene el descanso',()=>{
  const s=c.startSession(mk(),'a',0); c.tapClock(s,1000); c.undoSet(s);
  assert.equal(s.exercises[0].done.length,0); assert.equal(s.restEnd,null);
  c.undoSet(s);
});
test('deshacer tras cambiar de ejercicio vuelve al anterior',()=>{
  const s=c.startSession(mk(),'a',0); c.tapClock(s,1000);c.finishRest(s,1e6);c.tapClock(s,2e6);c.finishRest(s,1e9);
  assert.equal(s.index,1); c.undoSet(s); assert.equal(s.index,0); assert.equal(s.exercises[0].done.length,1);
});
test('la sesión parte de lo último levantado y no altera la rutina',()=>{
  const st=mk({history:[{dayId:'a',end:1,exercises:[{name:'  BANCA ',done:[{reps:8,weight:42.5}]}]}]});
  const s=c.startSession(st,'a',0);
  assert.equal(s.exercises[0].weight,42.5); assert.equal(s.exercises[0].reps,10);
  assert.equal(st.days[0].exercises[0].weight,20);
  assert.equal(c.lastDone(st,'banca').done[0].reps,8);
});
test('terminar guarda solo lo hecho; sin series no crea historial',()=>{
  const st=mk(); c.startSession(st,'a',0); assert.equal(c.finishSession(st,9),null); assert.equal(st.history.length,0); assert.equal(st.session,null);
  const s=c.startSession(st,'a',0); c.tapClock(s,1000); const w=c.finishSession(st,9000);
  assert.equal(w.exercises.length,1); assert.equal(st.history[0].dayName,'Pecho');
});
test('parseNum acepta coma y rechaza basura',()=>{
  assert.equal(c.parseNum('12,5'),12.5); assert.equal(c.parseNum(' 60 kg'),60); assert.ok(Number.isNaN(c.parseNum('abc'))); assert.ok(Number.isNaN(c.parseNum('')));
});
test('checkBackup valida y normaliza',()=>{
  const ok=c.checkBackup(JSON.parse(JSON.stringify({state:mk(),photos:{}})));
  assert.equal(ok.state.days.length,2);
  for(const bad of [null,{},{state:{v:1}},{state:{v:1,days:[{name:1}],history:[]}},{state:{...mk(),days:[{id:'a',name:'x',exercises:[{name:'y',sets:'<b>'}]}]}},{state:{...mk(),history:[{dayName:'x'}]}},{state:mk(),photos:{p:'https://x.y/a.png'}}]) assert.throws(()=>c.checkBackup(bad));
});
test('borrar una serie concreta mantiene coherente deshacer',()=>{
  const s=c.startSession(mk(),'a',0); c.tapClock(s,1000);c.finishRest(s,1e6);s.exercises[0].reps=7;c.tapClock(s,2e6);
  c.removeSet(s,0,0);
  assert.deepEqual(s.exercises[0].done.map(d=>d.reps),[7]); assert.deepEqual(s.order,[0]);
});
test('el peso editado en la rutina después de entrenar manda sobre el último levantado',()=>{
  const st=mk({history:[{dayId:'a',end:100,exercises:[{name:'Banca',done:[{reps:8,weight:42.5}]}]}]}), e=st.days[0].exercises[0];
  e.weight=50; e.weightAt=200; assert.equal(c.startSession(st,'a',300).exercises[0].weight,50);
  e.weightAt=50; assert.equal(c.startSession(st,'a',300).exercises[0].weight,42.5);
  e.weightAt=200; assert.equal(c.checkBackup({state:{...st,history:[]}}).state.days[0].exercises[0].weightAt,200);
});
