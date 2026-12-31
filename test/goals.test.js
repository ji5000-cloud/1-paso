import test from 'node:test';
import assert from 'node:assert/strict';
import {weekGoals,medals,records,newMedals,streak,weekDays,reminders,notice,weekReport} from '../js/goals.js';
const at=(m,d,h=18)=>new Date(2026,m-1,d,h).getTime();
const w=(t,...ex)=>({id:String(t),dayId:'a',dayName:'A',start:t,end:t+36e5,exercises:ex.map(([name,...done])=>({name,done:done.map(([reps,weight,unit])=>({reps,weight,at:t,...(unit?{unit}:{})}))}))});
const st=(history,days=[])=>({days,history});
const day=n=>({id:String(n),exercises:[{sets:4},{sets:3}]});
test('desafíos de la semana: lunes a domingo, días distintos y metas según la rutina',()=>{
  const now=new Date(2026,11,31,20); // jueves; la semana empezó el lunes 28
  const s=st([w(at(12,27),['Banca',[10,50]]),w(at(12,28),['Banca',[10,50],[10,50]]),w(at(12,28,21),['Remo',[10,30]]),w(at(12,30),['Banca',[8,55]])],[day(1),day(2),day(3)]);
  const g=Object.fromEntries(weekGoals(s,now).map(x=>[x.id,[x.have,x.goal]]));
  assert.deepEqual(g,{dias:[2,3],series:[4,21],marca:[1,1]});
  assert.equal(weekGoals(st([]),now).find(x=>x.id==='dias').goal,3);
  assert.equal(weekGoals(st([],Array.from({length:7},(_,i)=>day(i))),now).find(x=>x.id==='dias').goal,5);
});
test('marcas: la primera vez no cuenta, ni el peso corporal, ni repetir el mismo peso',()=>{
  const h=[w(at(1,1),['Banca',[10,50]],['Fondos',[10,0]]),w(at(1,3),['banca',[10,50]],['Fondos',[12,0]]),w(at(1,5),['BANCA ',[5,60],[3,65]])];
  assert.deepEqual(records(h).map(r=>[r.name,r.weight,r.t]),[['BANCA ',65,at(1,5)]]);
});
test('racha de semanas: la actual sin entrenar todavía no la corta',()=>{
  const h=[w(at(12,8),['A',[1,1]]),w(at(12,15),['A',[1,1]]),w(at(12,22),['A',[1,1]])];
  assert.deepEqual(streak(h,new Date(2026,11,29)),{now:3,best:3});
  assert.deepEqual(streak(h,new Date(2027,0,6)),{now:0,best:3});
  assert.deepEqual(streak([],new Date()),{now:0,best:0});
});
test('medallas por niveles y aviso solo de las nuevas',()=>{
  const now=new Date(2026,11,31),h=Array.from({length:10},(_,i)=>w(at(12,i+1),['Sentadilla',...Array(5).fill([10,100])],['Plancha',[60,0,'secs']]));
  const m=Object.fromEntries(medals(st(h),now).map(x=>[x.id,x]));
  assert.equal(m.entrenos.level,2); assert.equal(m.entrenos.have,10); assert.equal(m.entrenos.next,25);
  assert.equal(m.kilos.have,50000); assert.equal(m.kilos.level,3);
  assert.equal(m.plancha.have,60); assert.equal(m.plancha.level,2);
  assert.deepEqual(newMedals(st(h.slice(0,9)),st(h),now).map(x=>x.id),['entrenos','kilos'].filter(id=>{const a=medals(st(h.slice(0,9)),now).find(x=>x.id===id);return a.level<m[id].level}));
  assert.ok(newMedals(st([]),st(h.slice(0,1)),now).some(x=>x.id==='entrenos'));
  assert.deepEqual(newMedals(st(h),st(h),now),[]);
});
test('semana de lunes a domingo con los días entrenados',()=>{
  const d=weekDays([w(at(12,28),['A',[1,1]]),w(at(12,30),['A',[1,1]]),w(at(12,27),['A',[1,1]])],new Date(2026,11,31,9));
  assert.deepEqual(d.map(x=>x.done),[true,false,true,false,false,false,false]); assert.equal(d.findIndex(x=>x.today),3);
});
test('recordatorios: solo los que vienen al caso y máximo tres',()=>{
  const ids=(s,now)=>reminders(s,now).map(r=>r.id);
  assert.deepEqual(ids(st([]),new Date(2026,11,31)),[]);
  assert.deepEqual(ids(st([w(at(12,20),['A',[1,1]])]),new Date(2026,11,29)),['pausa']);
  assert.deepEqual(ids(st([w(at(12,25),['A',[1,1]])]),new Date(2027,0,1)),['racha','pausa']);
  assert.ok(ids(st([w(at(12,28),['A',[1,1]]),w(at(12,29),['A',[1,1]])]),new Date(2026,11,30)).includes('semana'));
  const h=[21,22,23,28,29].map(d=>w(at(12,d),['A',[1,1]])),now=new Date(2026,11,30);
  assert.ok(ids(st(h),now).includes('copia')); assert.ok(!ids({...st(h),backupAt:at(12,20)},now).includes('copia'));
  assert.ok(ids(st(h),now).length<=3);
});
test('notificación: dice lo que corresponde al día',()=>{
  const d=(id,weekday)=>({id,name:id,weekday,exercises:[{name:'Remo',sets:3}]}),thu=new Date(2026,11,31,18),fri=new Date(2027,0,1,18),sun=new Date(2027,0,3,18);
  assert.match(notice(st([],[d('Pierna',4)]),thu).title,/^Recuerda: hoy tienes entrenamiento/); assert.match(notice(st([],[d('Pierna',4)]),thu).body,/Pierna/);
  const old=[w(at(12,16),['A',[1,1]]),w(at(12,23),['A',[1,1]])];
  assert.match(notice(st(old,[d('Pierna',4)]),fri).title,/perderás tu racha de 2 semanas/i);
  assert.match(notice(st(old,[]),sun).body,/último día/i);
  assert.match(notice(st([...old,w(at(12,31,9),['A',[1,1]])],[d('Pierna',4)]),thu).title,/Ya entrenaste hoy/);
  assert.match(notice(st([w(at(12,29),['A',[1,1]])],[d('Pierna',2)]),thu).title,/descanso/i);
  assert.match(notice(st([],[d('Empuje',null)]),thu).body,/Empuje/);
  assert.ok(notice(st([]),thu).title);
});
test('la bicicleta no cuenta como aguante en plancha',()=>{
  const m=medals(st([w(at(12,1),['Bicicleta',[1800,0,'secs']],['Plancha',[45,0,'secs']])]),new Date(2026,11,31)).find(x=>x.id==='plancha');
  assert.equal(m.have,45);
});
test('informe para el coach: últimos 7 días, sin datos personales',()=>{
  const s={...st([w(at(12,20),['Vieja',[1,1]]),w(at(12,29),['Banca',[10,50],[10,50],[8,55]],['Plancha',[45,0,'secs']])]),profile:{name:'Ana',weight:60,height:165}};
  const t=weekReport(s,new Date(2026,11,31,20));
  assert.match(t,/1 entrenamiento/); assert.match(t,/Banca: 10 × 50 kg, 10 × 50 kg, 8 × 55 kg/); assert.match(t,/Plancha: 45 s/); assert.doesNotMatch(t,/Vieja|165|60 kg/);
  assert.equal(weekReport(st([]),new Date()),null);
});
