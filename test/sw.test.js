import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('la versión sin conexión incluye todos los archivos de la app',()=>{
  const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const dir of ['js','vendor','fonts','icons']) for(const f of fs.readdirSync(new URL(`../${dir}/`,import.meta.url))) if(!/LICENSE/.test(f)) assert.ok(sw.includes(`'${dir}/${f}'`),`${dir}/${f}`);
});
test('la versión que se muestra es la misma que descarga el teléfono',async()=>{
  const {VERSION}=await import('../js/version.js');
  assert.ok(fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes(`VERSION='gym-${VERSION}'`));
});
test('la app lleva solo la clave publicable, nunca una secreta',async()=>{
  const {CLOUD}=await import('../js/config.js');
  assert.match(CLOUD.key,/^(sb_publishable_\w+)?$/); assert.match(CLOUD.url,/^(https:\/\/[a-z]+\.supabase\.co)?$/);
});
