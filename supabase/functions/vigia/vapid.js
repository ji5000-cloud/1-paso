// Petición de Web Push firmada con la llave del propio teléfono. Va vacía: el texto lo escribe sw.js.
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const text = s => new TextEncoder().encode(s);
export async function request({ endpoint, llave }, now) {
  const { kty, crv, x, y, d } = llave;
  const k = await crypto.subtle.importKey('jwk', { kty, crv, x, y, d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const body = `${b64(text(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))}.${b64(text(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43200, sub: 'https://1-paso.vercel.app' })))}`;
  const sign = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, text(body)));
  return { method: 'POST', redirect: 'error', headers: { TTL: '7200', Urgency: 'high', Authorization: `vapid t=${body}.${sign}, k=${b64(new Uint8Array([4, ...raw(x), ...raw(y)]))}` } };
}
