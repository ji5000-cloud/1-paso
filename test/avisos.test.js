import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from '../supabase/functions/avisos/vapid.js';
test('la petición va firmada con la llave del teléfono y sin contenido',async()=>{
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),raw=Buffer.from(await crypto.subtle.exportKey('raw',k.publicKey)).toString('base64url');
  const r=await request({endpoint:'https://web.push.apple.com/abc',llave:await crypto.subtle.exportKey('jwk',k.privateKey)},1e12);
  const [,t,pub]=/^vapid t=([^,]+), k=(.+)$/.exec(r.headers.Authorization),[h,p,s]=t.split('.'),claims=JSON.parse(Buffer.from(p,'base64url'));
  assert.equal(pub,raw); assert.equal(claims.aud,'https://web.push.apple.com'); assert.equal(claims.exp,1e9+43200); assert.match(claims.sub,/^https:/); assert.equal(r.body,undefined); assert.equal(r.redirect,'error');
  assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k.publicKey,Buffer.from(s,'base64url'),Buffer.from(`${h}.${p}`)));
});

import {revisar,insistir} from '../supabase/functions/vigia/revisar.js';
import {alertOf} from '../js/goals.js';
const red=(roto={})=>async(u,o={})=>{
  const k=Object.keys(roto).find(x=>u.includes(x));if(k){if(roto[k]==='red')throw new Error('sin red');return new Response(roto[k].body??'',{status:roto[k].status??200})}
  const r=(b,h)=>new Response(o.method==='HEAD'?null:b,{headers:h});
  return u.endsWith('sw.js')?r("const VERSION='gym-1.2.3';const FILES=['./','js/a.js'];"):u.endsWith('version.js')?r("VERSION='1.2.3'"):u.includes('noticias')?r('[]'):u.endsWith('.apk')?r('',{'content-length':'3000000'}):r('<script src="js/app.js">');
};
const ver=roto=>revisar({site:'https://s/',url:'https://b',key:'k',traer:red(roto)}).then(l=>l.map(x=>x.nombre));
test('Vigía: todo bien no reporta nada, y cada falla se nombra',async()=>{
  assert.deepEqual(await ver(),[]);
  assert.deepEqual(await ver({'auth/v1':{status:503}}),['El servidor de cuentas responde']);
  assert.deepEqual(await ver({'a.js':{status:404}}),['Los archivos de la app están completos']);
  assert.deepEqual(await ver({'version.js':{body:"VERSION='1.2.2'"}}),['Los archivos de la app están completos']);
  assert.equal((await ver({'https://':'red'})).length,6);
});
test('Vigía: un tropiezo que se arregla solo no alarma',async()=>{
  let n=0;const traer=(u,o)=>u.includes('auth/v1')&&n++<1?Promise.reject(new Error('x')):red()(u,o);
  assert.deepEqual(await insistir({site:'https://s/',url:'https://b',key:'k',traer},1),[]);assert.equal(n,2);
});
test('alerta del dueño: solo si el cambio es reciente',()=>{
  assert.equal(alertOf({reciente:false,fallas:['x']}),null);assert.equal(alertOf(null),null);
  assert.match(alertOf({reciente:true,fallas:['La app abre']}).body,/La app abre/);assert.match(alertOf({reciente:true,fallas:[]}).title,/volvió/);
});
test('la firma de los avisos es la misma en las dos funciones',async()=>{
  const fs=await import('node:fs'),f=n=>fs.readFileSync(new URL(`../supabase/functions/${n}/vapid.js`,import.meta.url),'utf8');assert.equal(f('vigia'),f('avisos'));
});
test('SQL: ningún update o delete sin where (Supabase los rechaza)',async()=>{
  const fs=await import('node:fs'),dir=new URL('../supabase/',import.meta.url);
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.sql'))){
    const s=fs.readFileSync(new URL(f,dir),'utf8').replace(/--.*$/gm,'');
    for(const [q] of s.matchAll(/\b(?:update\s+[\w.]+(?:\s+\w+)?\s+set|delete\s+from)\b[^;]*;/gi)) assert.match(q,/\bwhere\b/i,`${f}: ${q.slice(0,80)}`);
  }
});
