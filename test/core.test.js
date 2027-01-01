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
const timed=(o={})=>mk({days:[{id:'p',name:'Core',weekday:null,exercises:[ex('Plancha',{unit:'secs',reps:30,target:'30',weight:0,rest:60,...o})]}]});
test('contrarreloj: prepara, cuenta, guarda solo y descansa desde que terminó',()=>{
  const s=c.startSession(timed(),'p',0);
  assert.equal(c.tapClock(s,10000),'started');
  assert.deepEqual(s.work,{start:15000,end:45000,secs:30});
  assert.equal(c.finishWork(s,44999),false); assert.equal(s.exercises[0].done.length,0);
  assert.equal(c.finishWork(s,50000),true); // el teléfono se durmió 5 s
  assert.deepEqual(s.exercises[0].done,[{reps:30,weight:0,at:45000,unit:'secs'}]);
  assert.equal(s.work,null); assert.equal(s.restEnd,105000);
  assert.equal(c.tapClock(s,50300),'ignored'); assert.equal(s.restEnd,105000);
});
test('contrarreloj: parar antes guarda lo aguantado; en la preparación cancela',()=>{
  const s=c.startSession(timed(),'p',0);
  c.tapClock(s,10000); assert.equal(c.tapClock(s,12000),'cancelled'); assert.equal(s.work,null); assert.equal(s.exercises[0].done.length,0);
  c.tapClock(s,20000); assert.equal(c.tapClock(s,25500),'cancelled');
  c.tapClock(s,30000); assert.equal(c.tapClock(s,52900),'saved');
  assert.equal(s.exercises[0].done[0].reps,17); assert.equal(s.restEnd,112900);
});
test('contrarreloj: última serie completa y deshacer lo detiene',()=>{
  const s=c.startSession(timed({sets:1}),'p',0);
  c.tapClock(s,1000); c.stopWork(s); assert.equal(s.work,null);
  c.tapClock(s,9000); c.finishWork(s,99999); assert.ok(c.isComplete(s)); assert.equal(s.restEnd,null);
  c.undoSet(s); assert.equal(s.exercises[0].done.length,0);
});
test('la copia conserva las series por tiempo',()=>{
  const st=timed(); const s=c.startSession(st,'p',0); c.tapClock(s,1000); c.finishWork(s,99999); c.finishSession(st,100000);
  const b=c.checkBackup(JSON.parse(JSON.stringify({state:st}))).state;
  assert.equal(b.days[0].exercises[0].unit,'secs'); assert.equal(b.history[0].exercises[0].done[0].unit,'secs');
  delete st.days[0].exercises[0].unit; assert.equal(c.checkBackup({state:st}).state.days[0].exercises[0].unit,null);
});
test('configuración: solo valores conocidos; conserva la alarma apagada de antes',()=>{
  assert.deepEqual(c.readSettings(undefined),c.SETTINGS);
  const o={sound:false,volume:'medio',restAlarm:'campana',workAlarm:'silbato',color:'verde',ground:'claro',text:'grande'};
  assert.deepEqual(c.readSettings({...o,raro:'<b>',rest:45}),{...o,look:2});
  assert.deepEqual(c.readSettings({volume:'x',color:'"><b>',ground:1,sound:'no'}),c.SETTINGS);
  assert.equal(c.readSettings({alarm:false}).sound,false);
});
test('perfil: valida, calcula edad y basal',()=>{
  const p={name:'Ana',height:165,weight:60.5,birth:'1996-12-31',sex:'mujer',photo:'data:image/jpeg;base64,/9j/4AA='};
  assert.deepEqual(c.readProfile(p),p);
  assert.deepEqual(c.readProfile({name:5,height:9999,weight:-1,birth:'31/12/1996',sex:'x'}),c.PROFILE);
  assert.deepEqual(c.readProfile({birth:'2026-02-31'}),c.PROFILE);
  assert.equal(c.ageOf('1996-12-31',new Date(2026,11,30)),29); assert.equal(c.ageOf('1996-12-31',new Date(2026,11,31)),30);
  assert.equal(c.basal(p,new Date(2026,11,31)),1325); // 605 + 1031,25 - 150 - 161
  assert.equal(c.basal({...p,sex:'hombre'},new Date(2026,11,31)),1491);
  assert.equal(c.basal({...p,sex:''},new Date()),null); assert.equal(c.basal({...p,birth:'2015-01-01'},new Date(2026,11,31)),null);
  const b=c.checkBackup({state:{...mk(),profile:p,settings:{color:'azul'}}}).state; assert.deepEqual(b.profile,p); assert.equal(b.settings.color,'azul');
});
test('la copia conserva los recordatorios propios y descarta los raros',()=>{
  const b=c.checkBackup({state:{...mk(),notes:[{id:'n1',text:'Codos adentro'},{text:5},null],backupAt:5}}).state;
  assert.deepEqual(b.notes,[{id:'n1',text:'Codos adentro'}]); assert.deepEqual(c.checkBackup({state:mk()}).state.notes,[]);
});
test('la copia acepta series largas por tiempo, no repeticiones absurdas',()=>{
  const day=e=>({state:mk({days:[{id:'a',name:'A',weekday:null,exercises:[ex('Bici',e)]}]})});
  assert.equal(c.checkBackup(day({unit:'secs',reps:1800})).state.days[0].exercises[0].reps,1800);
  assert.throws(()=>c.checkBackup(day({unit:'reps',reps:1800})));
  assert.deepEqual([45,90,120,1200,1230].map(c.duration),['45 s','90 s','2 min','20 min','20:30 min']);
});
test('coach: teléfono chileno o internacional, y solo links seguros',()=>{
  for(const [t,r] of [['9 1234 5678','56912345678'],['+56 9 1234 5678','56912345678'],['+54 9 11 2345-6789','5491123456789'],['123',''],['hola','']]) assert.equal(c.phoneOf(t),r,t);
  assert.equal(c.linkOf('mpago.la/abc'),'https://mpago.la/abc'); assert.equal(c.linkOf('https://link.mercadopago.cl/x?a=1'),'https://link.mercadopago.cl/x?a=1');
  for(const bad of ['javascript:alert(1)','http://x.cl','data:text/html,x','hola','https://a@b.cl/']) assert.equal(c.linkOf(bad),'',bad);
  const k={name:'Caro',phone:'56912345678',link:'https://mpago.la/abc',price:'$30.000 al mes'};
  assert.deepEqual(c.readCoach(k),k); assert.equal(c.readCoach({name:' '}),null); assert.equal(c.readCoach({...k,link:'javascript:1'}).link,'');
  assert.deepEqual(c.checkBackup({state:{...mk(),coach:k}}).state.coach,k); assert.equal(c.checkBackup({state:mk()}).state.coach,null);
});

test('el rojo de fábrica pasa a grafiti una sola vez y se respeta lo que se elija',()=>{
  assert.equal(c.readSettings({color:'rojo'}).color,'grafiti'); assert.equal(c.readSettings({color:'azul'}).color,'azul'); assert.equal(c.readSettings({}).color,'grafiti');
  const s=c.readSettings({color:'rojo'}); s.color='rojo'; assert.equal(c.readSettings(s).color,'rojo');
});

test('foto de perfil: solo un JPEG pequeño',()=>{
  const ph=x=>c.readProfile({photo:x}).photo;
  assert.equal(ph('data:image/jpeg;base64,/9j/4AA='),'data:image/jpeg;base64,/9j/4AA=');
  for(const x of ['https://malo.cl/x.jpg','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,AA"><script>','data:image/jpeg;base64,'+'A'.repeat(c.FACE_MAX),5,null]) assert.equal(ph(x),'');
});
