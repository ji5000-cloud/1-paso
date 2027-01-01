// Respaldo de Vigía en GitHub. El principal corre cada hora en Supabase (supabase/functions/vigia); este comprueba lo mismo y que aquel siga vivo.
// Si algo falla tres veces seguidas, abre un aviso; cuando se arregla, lo cierra.
import {CLOUD} from '../js/config.js';
import {insistir} from '../supabase/functions/vigia/revisar.js';
const fails=await insistir({site:'https://1-paso.vercel.app/',url:CLOUD.url,key:CLOUD.key});
try{
  const {revisado}=await (await fetch(CLOUD.url+'/functions/v1/vigia',{signal:AbortSignal.timeout(20000)})).json(),h=(Date.now()-Date.parse(revisado))/36e5;
  console.log('Vigía de Supabase:',revisado);if(!(h<3))throw new Error(revisado?`no revisa hace ${Math.round(h)} horas`:'todavía no ha revisado');
}catch(e){fails.push({nombre:'El vigía de Supabase corre',error:e.message})}
const bad=fails.map(f=>`- **${f.nombre}**: ${f.error}`);
console.log(bad.join('\n')||'ok: todo responde');
const {GITHUB_TOKEN:t,GITHUB_REPOSITORY:repo}=process.env;
if(t){
  const api=(p,method='GET',body)=>fetch(`https://api.github.com/repos/${repo}/issues${p}`,{method,headers:{authorization:`Bearer ${t}`,accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error('GitHub '+r.status);return r.json()});
  const open=(await api('?state=open&labels=vigia'))[0];
  if(bad.length&&!open) await api('','POST',{title:'1•paso tiene un problema',labels:['vigia'],body:`El vigía encontró esto:\n\n${bad.join('\n')}\n\nSe cerrará solo cuando vuelva a funcionar.`});
  if(!bad.length&&open){await api(`/${open.number}/comments`,'POST',{body:'Todo volvió a funcionar.'});await api('/'+open.number,'PATCH',{state:'closed'})}
}
process.exitCode=bad.length?1:0;
