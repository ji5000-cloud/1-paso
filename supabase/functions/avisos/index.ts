// Manda el aviso diario. La llama el reloj de avisos_reloj.sql. No pide clave porque no recibe datos ni devuelve nada privado:
// tomar_avisos() entrega cada aviso una sola vez por día, así que llamarla de más no molesta a nadie.
import { request } from './vapid.js';
const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
async function rpc(name: string, body = {}) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json', ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
Deno.serve(async () => {
  try {
    const due: { endpoint: string; llave: JsonWebKey }[] = await rpc('tomar_avisos');
    const gone: string[] = [], count = { enviados: 0, fallidos: 0 };
    for (let i = 0; i < due.length; i += 25) {
      await Promise.all(due.slice(i, i + 25).map(async a => {
        try {
          const r = await fetch(a.endpoint, { ...(await request(a, Date.now())), signal: AbortSignal.timeout(10000) });
          if (r.ok) count.enviados++;
          else { count.fallidos++; console.log(new URL(a.endpoint).host, r.status, (await r.text()).slice(0, 200)); if (r.status === 404 || r.status === 410) gone.push(a.endpoint); }
        } catch (e) { count.fallidos++; console.log(new URL(a.endpoint).host, String(e).slice(0, 200)); }
      }));
    }
    if (gone.length) await rpc('borrar_vencidos', { p_endpoints: gone });
    if (due.length) console.log(JSON.stringify(count));
    return Response.json({ ok: true });
  } catch (e) { console.error(String(e)); return Response.json({ ok: false }, { status: 500 }); }
});
