import test from 'node:test';
import assert from 'node:assert/strict';
import {tipFor,TIPS,GENERAL} from '../js/tips.js';
import {FIGURES} from '../js/figures.js';
test('el consejo es fijo durante el día, cambia y sale de lo que toca entrenar',()=>{
  const d=n=>new Date(2026,11,n,8),figs=['squat','bench'],pool=[...TIPS.squat,...TIPS.bench,...GENERAL];
  assert.equal(tipFor(figs,d(31)),tipFor(figs,new Date(2026,11,31,23)));
  const month=Array.from({length:30},(_,i)=>tipFor(figs,d(i+1)));
  assert.ok(month.every(t=>pool.includes(t))); assert.ok(month.every((t,i)=>!i||t!==month[i-1]));
  assert.ok(month.some(t=>TIPS.squat.includes(t))&&month.some(t=>GENERAL.includes(t)));
  assert.ok(GENERAL.includes(tipFor([],d(5)))); assert.ok(tipFor(['generic'],d(5)));
  for(const n of [5,6]) assert.ok(GENERAL.includes(tipFor(['constructor'],d(n)))); // dibujo raro en una rutina ajena
});
test('hay consejo para cada dibujo',()=>{for(const k of Object.keys(FIGURES)) if(k!=='generic') assert.ok(TIPS[k]?.length,k)});
