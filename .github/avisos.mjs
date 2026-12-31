// Manda el aviso diario al teléfono. Va vacío: el texto lo escribe la app en el teléfono, así tus datos no salen de ahí.
import {pathToFileURL} from 'node:url';
const HOUR=18; // hora local. Si la cambias, ajusta también los horarios (UTC) de workflows/avisos.yml
const b64=x=>Buffer.from(x).toString('base64url');

// GitHub usa UTC y a veces se atrasa: decide por la hora programada, no por la de llegada. Hay dos horarios por el cambio de hora.
export function isTime(cron,hour,tz,now){
  if(!cron) return true;
  const [m,h]=cron.split(' ').map(Number),due=new Date(now); due.setUTCHours(h,m,0,0);
  if(due>now) due.setUTCDate(due.getUTCDate()-1);
  return +new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hourCycle:'h23'}).format(due)===hour;
}
export async function request({endpoint,key},now){
  const k=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const body=`${b64(JSON.stringify({typ:'JWT',alg:'ES256'}))}.${b64(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+43200,sub:`https://github.com/${process.env.GITHUB_REPOSITORY||'ji5000-cloud/1-paso'}`}))}`;
  const sign=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,Buffer.from(body)));
  const pub=Buffer.concat([Buffer.from([4]),Buffer.from(key.x,'base64url'),Buffer.from(key.y,'base64url')]).toString('base64url');
  return {method:'POST',headers:{TTL:'14400',Urgency:'high',Authorization:`vapid t=${body}.${sign}, k=${pub}`}};
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  if(!process.env.AVISOS){console.log('Falta el secreto AVISOS: no hay a quién avisar.');process.exit(0)}
  let c;try{c=JSON.parse(Buffer.from(process.env.AVISOS.trim(),'base64url'))}catch{console.error('El código de AVISOS está incompleto. Cópialo de nuevo desde la app.');process.exit(1)}
  if(!isTime(process.env.CRON,HOUR,c.tz,new Date())){console.log('Este horario no corresponde hoy.');process.exit(0)}
  const r=await fetch(c.endpoint,await request(c,new Date()));
  if(!r.ok){console.error(`El teléfono no recibió el aviso (${r.status}). ${[404,410].includes(r.status)?'El código venció: actívalo otra vez en la app y cópialo de nuevo.':(await r.text()).slice(0,200)}`);process.exit(1)}
  console.log('Aviso enviado.');
}
