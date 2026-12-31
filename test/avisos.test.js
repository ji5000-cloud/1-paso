import test from 'node:test';
import assert from 'node:assert/strict';
import {isTime,request} from '../.github/avisos.mjs';
test('sale a la hora local elegida, en verano y en invierno, aunque GitHub se atrase',()=>{
  const tz='America/Santiago',sum=new Date('2026-12-31T21:50:00Z'),win=new Date('2026-07-01T22:50:00Z');
  assert.equal(isTime('7 21 * * *',18,tz,sum),true); assert.equal(isTime('7 22 * * *',18,tz,new Date('2026-12-31T22:20:00Z')),false);
  assert.equal(isTime('7 21 * * *',18,tz,win),false); assert.equal(isTime('7 22 * * *',18,tz,win),true);
  assert.equal(isTime('',18,tz,sum),true); // prueba a mano
});
test('la petición va firmada con la llave del teléfono',async()=>{
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),raw=Buffer.from(await crypto.subtle.exportKey('raw',k.publicKey)).toString('base64url');
  const r=await request({endpoint:'https://web.push.apple.com/abc',key:await crypto.subtle.exportKey('jwk',k.privateKey)},new Date(1e12));
  const [,t,pub]=/^vapid t=([^,]+), k=(.+)$/.exec(r.headers.Authorization),[h,p,s]=t.split('.');
  assert.equal(pub,raw); assert.equal(JSON.parse(Buffer.from(p,'base64url')).aud,'https://web.push.apple.com');
  assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k.publicKey,Buffer.from(s,'base64url'),Buffer.from(`${h}.${p}`)));
});
