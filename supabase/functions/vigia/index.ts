// Vigía: la llama el reloj de vigia.sql cada hora. POST revisa (vigia_turno() deja pasar una sola por hora, así que llamarla de más no hace nada).
// GET cuenta el último resultado; sw.js lo lee para escribir la alerta del dueño.
import { insistir } from './revisar.js';
import { request } from './vapid.js';
const url = Deno.env.get('SUPABASE_URL')!;
const first = (name: string) => JSON.parse(Deno.env.get(name) ?? '{}').default;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? first('SUPABASE_SECRET_KEYS');
const open = Deno.env.get('SUPABASE_ANON_KEY') ?? first('SUPABASE_PUBLISHABLE_KEYS');
async function rpc(name: string, body = {}) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json', ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
Deno.serve(async req => {
  try {
    if (req.method === 'GET') return Response.json(await rpc('vigia_estado'), { headers });
    if (req.method !== 'POST') return new Response(null, { status: 405, headers });
    if (!(await rpc('vigia_turno'))) return Response.json({ ok: true, turno: false }, { headers });
    const bad = await insistir({ site: 'https://1-paso.vercel.app/', url, key: open });
    const phones: { endpoint: string; llave: JsonWebKey }[] = await rpc('vigia_guardar', { p_fallas: bad });
    await Promise.all(phones.map(async p => { try { const r = await fetch(p.endpoint, { ...(await request(p, Date.now())), signal: AbortSignal.timeout(10000) }); console.log('alerta', r.status); await r.body?.cancel(); } catch (e) { console.log('alerta', String(e).slice(0, 200)); } }));
    console.log(JSON.stringify({ fallas: bad.map(b => b.nombre) }));
    return Response.json({ ok: true, turno: true }, { headers });
  } catch (e) { console.error(String(e)); return Response.json({ ok: false }, { status: 500, headers }); }
});
