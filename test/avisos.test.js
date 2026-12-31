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
