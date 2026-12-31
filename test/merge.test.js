import test from 'node:test';
import assert from 'node:assert/strict';
import {merge,forCloud} from '../js/merge.js';
import {emptyState} from '../js/core.js';
const day=(id,name=id)=>({id,name,weekday:null,exercises:[]}),wk=(id,end)=>({id,dayId:'a',dayName:'A',start:end,end,exercises:[]});
const st=o=>({...emptyState(),...o});
test('teléfono nuevo y vacío recibe todo lo de la cuenta',()=>{
  const r=merge(st({}),st({days:[day('a')],history:[wk('1',5)],editedAt:10}));
  assert.deepEqual([r.days.length,r.history.length],[1,1]);
});
test('dos teléfonos: se juntan los entrenamientos y gana la rutina más nueva',()=>{
  const a=st({owner:'u',days:[day('a','vieja')],history:[wk('1',5),wk('3',30)],editedAt:10}),b=st({days:[day('a','nueva')],history:[wk('2',20),wk('1',5)],editedAt:20});
  for(const r of [merge(a,b),merge({...b,owner:'u'},a)]){assert.equal(r.days[0].name,'nueva');assert.deepEqual(r.history.map(w=>w.id),['1','2','3'])}
});
test('lo borrado no revive',()=>{
  const r=merge(st({owner:'u',history:[],gone:['1'],editedAt:20}),st({history:[wk('1',5),wk('2',6)],editedAt:10}));
  assert.deepEqual(r.history.map(w=>w.id),['2']); assert.deepEqual(r.gone,['1']);
});
test('al entrar por primera vez con una rutina hecha sin cuenta, no se pierde ninguna de las dos',()=>{
  const r=merge(st({days:[day('x')],editedAt:50}),st({days:[day('a')],editedAt:10})); assert.deepEqual(r.days.map(d=>d.id).sort(),['a','x']);
});
test('el entrenamiento en curso se queda en el teléfono y no se sube',()=>{
  const s=st({session:{x:1},days:[day('a')],editedAt:1,owner:'u'}); assert.equal(merge(s,st({editedAt:9})).session,s.session); assert.ok(!('session' in forCloud(s))&&!('owner' in forCloud(s)));
});
test('el coach viaja con la cuenta',()=>{
  const k={name:'Caro'}; assert.equal(merge(st({}),st({coach:k,editedAt:5})).coach,k); assert.equal(merge(st({owner:'u',coach:null,editedAt:9}),st({coach:k,editedAt:5})).coach,null);
});
