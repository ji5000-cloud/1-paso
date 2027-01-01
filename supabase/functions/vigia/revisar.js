// Comprobaciones de Vigía. Las usan la función de Supabase y la de GitHub. Devuelve lo que falla: [{nombre, error}].
export async function revisar({ site, url, key, traer = fetch }) {
  const get = (u, o = {}) => traer(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), ...o }), headers = { apikey: key };
  const text = async u => { const r = await get(u, { cache: 'no-store' }); if (!r.ok) throw new Error(`responde ${r.status}`); return r.text(); };
  const good = r => { if (!r.ok) throw new Error(`responde ${r.status}`); return r; };
  const checks = {
    'La app abre': async () => { if (!(await text(site)).includes('js/app.js')) throw new Error('la página no es la app'); },
    'Los archivos de la app están completos': async () => {
      const sw = await text(site + 'sw.js'), v = /VERSION='gym-([\d.]+)'/.exec(sw)?.[1], files = [...(/FILES=\[([^\]]*)\]/.exec(sw)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(m => m[1]);
      if (!v || !files.length || !(await text(site + 'js/version.js')).includes(`'${v}'`)) throw new Error('las versiones no coinciden');
      const bad = (await Promise.all(files.map(async f => ((await get(site + f, { method: 'HEAD' })).ok ? '' : f)))).filter(Boolean);
      if (bad.length) throw new Error('faltan ' + bad.slice(0, 5).join(', '));
    },
    'El servidor de cuentas responde': async () => { good(await get(url + '/auth/v1/health', { headers })); },
    'La base de datos responde': async () => { if (!Array.isArray(await good(await get(url + '/rest/v1/noticias?select=id&limit=1', { headers })).json())) throw new Error('respuesta rara'); },
    'El aviso diario responde': async () => { good(await get(url + '/functions/v1/avisos', { method: 'POST' })); },
    'La descarga de Android está': async () => { if (+good(await get(site + 'descargas/1-paso.apk', { method: 'HEAD' })).headers.get('content-length') < 1e6) throw new Error('archivo incompleto'); },
  };
  return (await Promise.all(Object.entries(checks).map(async ([nombre, fn]) => { try { await fn(); } catch (e) { return { nombre, error: String(e.message).slice(0, 200) }; } }))).filter(Boolean);
}
// Una falla cuenta solo si se repite tres veces.
export async function insistir(datos, espera = 30000) {
  let bad = await revisar(datos);
  for (let i = 0; i < 2 && bad.length; i++) { await new Promise(r => setTimeout(r, espera)); bad = await revisar(datos); }
  return bad;
}
