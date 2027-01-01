// Comprueba cada hora que 1•paso responda. Si algo falla tres veces seguidas, abre un aviso en GitHub; cuando se arregla, lo cierra.
import {CLOUD} from '../js/config.js';
const SITE='https://1-paso.vercel.app/',key={apikey:CLOUD.key},get=(u,o={})=>fetch(u,{redirect:'follow',signal:AbortSignal.timeout(20000),...o});
const text=async u=>{const r=await get(u,{cache:'no-store'});if(!r.ok)throw new Error(`responde ${r.status}`);return r.text()};
const CHECKS={
  'La app abre':async()=>{if(!(await text(SITE)).includes('js/app.js'))throw new Error('la página no es la app')},
  'Los archivos de la app están completos':async()=>{
    const sw=await text(SITE+'sw.js'),v=/VERSION='gym-([\d.]+)'/.exec(sw)?.[1],files=[...sw.match(/FILES=\[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
    if(!v||!(await text(SITE+'js/version.js')).includes(`'${v}'`)) throw new Error('las versiones no coinciden');
    const bad=(await Promise.all(files.map(async f=>(await get(SITE+f,{method:'HEAD'})).ok?'':f))).filter(Boolean);if(bad.length)throw new Error('faltan '+bad.join(', '));
  },
  'El servidor de cuentas responde':async()=>{const r=await get(CLOUD.url+'/auth/v1/health',{headers:key});if(!r.ok)throw new Error(`responde ${r.status}`)},
  'La base de datos responde':async()=>{const r=await get(CLOUD.url+'/rest/v1/noticias?select=id&limit=1',{headers:key});if(!r.ok||!Array.isArray(await r.json()))throw new Error(`responde ${r.status}`)},
  'El aviso diario responde':async()=>{const r=await get(CLOUD.url+'/functions/v1/avisos',{method:'POST'});if(!r.ok)throw new Error(`responde ${r.status}`)},
  'La descarga de Android está':async()=>{const r=await get(SITE+'descargas/1-paso.apk',{method:'HEAD'});if(!r.ok||+r.headers.get('content-length')<1e6)throw new Error(`responde ${r.status}`)},
};
async function run(){const bad=[];for(const [name,fn] of Object.entries(CHECKS))try{await fn();console.log('ok',name)}catch(e){console.log('FALLA',name,e.message);bad.push(`- **${name}**: ${e.message}`)}return bad}
let bad=await run();
for(let i=0;i<2&&bad.length;i++){await new Promise(r=>setTimeout(r,45000));bad=await run()}
const {GITHUB_TOKEN:t,GITHUB_REPOSITORY:repo}=process.env;
if(t){
  const api=(p,method='GET',body)=>fetch(`https://api.github.com/repos/${repo}/issues${p}`,{method,headers:{authorization:`Bearer ${t}`,accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error('GitHub '+r.status);return r.json()});
  const open=(await api('?state=open&labels=vigia'))[0];
  if(bad.length&&!open) await api('','POST',{title:'1•paso tiene un problema',labels:['vigia'],body:`El vigía encontró esto:\n\n${bad.join('\n')}\n\nSe cerrará solo cuando vuelva a funcionar.`});
  if(!bad.length&&open){await api(`/${open.number}/comments`,'POST',{body:'Todo volvió a funcionar.'});await api('/'+open.number,'PATCH',{state:'closed'})}
}
process.exitCode=bad.length?1:0;
