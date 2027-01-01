import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newer} from '../js/nativo.js';
import {upcoming} from '../js/push.js';
test('reconoce una versión más nueva',()=>{
  assert.ok(newer('1.10.0','1.9.9'));assert.ok(newer('2.0.0','1.9.9'));assert.ok(!newer('1.9.0','1.9.0'));assert.ok(!newer('1.9.0','1.10.0'));
});
test('avisos del teléfono: uno por día, a la hora elegida, con el texto de ese día',()=>{
  const day=(name,weekday)=>({id:name,name,weekday,exercises:[{id:'e',name:'x',sets:1,reps:1,weight:0,rest:0}]}),now=new Date(2027,0,4,19,30); // lunes
  const l=upcoming({days:[day('Pierna',3)],history:[]},18,now);
  assert.equal(l.length,14);assert.deepEqual([new Date(l[0].at).getDate(),new Date(l[0].at).getHours()],[5,18]); // las 18 de hoy ya pasaron
  assert.equal(l[0].title,'Hoy es día de descanso');assert.match(l[1].body,/Pierna/);assert.equal(l[1].title,'Recuerda: hoy tienes entrenamiento');
  assert.equal(new Set(l.map(x=>new Date(x.at).toDateString())).size,14);
});
test('la alarma de Android conoce los mismos sonidos que la app',async()=>{
  const {ALARMS}=await import('../js/sound.js'),java=fs.readFileSync(new URL('../movil/android/app/src/main/java/cl/unpaso/app/Avisos.java',import.meta.url),'utf8');
  assert.deepEqual(/SONIDOS = Arrays\.asList\(([^)]*)\)/.exec(java)[1].match(/\w+/g),Object.keys(ALARMS));
});
test('GitHub: piezas externas con versión exacta y sin permiso de escritura donde corre la app',()=>{
  const dir=new URL('../.github/workflows/',import.meta.url);
  for(const f of fs.readdirSync(dir)){
    const s=fs.readFileSync(new URL(f,dir),'utf8');
    for(const [,v] of s.matchAll(/uses: \S+?@(\S+)/g)) assert.match(v,/^[0-9a-f]{40}$/,f);
    assert.doesNotMatch(s,/pull_request/); assert.match(s,/^permissions:\n  contents: read/m,f);
  }
  const a=fs.readFileSync(new URL('android.yml',dir),'utf8'); assert.doesNotMatch(a.slice(0,a.indexOf('  guardar:')),/contents: write|github\.token/);
});
