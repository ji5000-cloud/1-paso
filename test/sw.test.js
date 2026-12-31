import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('la versión sin conexión incluye todos los archivos de la app',()=>{
  const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const dir of ['js','vendor','fonts','icons']) for(const f of fs.readdirSync(new URL(`../${dir}/`,import.meta.url))) if(!/LICENSE/.test(f)) assert.ok(sw.includes(`'${dir}/${f}'`),`${dir}/${f}`);
});
