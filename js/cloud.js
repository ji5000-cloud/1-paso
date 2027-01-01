// Cuentas y sincronización con Supabase, por su API web. Sin internet la app sigue igual y sincroniza después.
import {CLOUD} from './config.js';
import {native} from './nativo.js';
const KEY='gym-cuenta';
export const enabled=!!(CLOUD.url&&CLOUD.key);
// Sin "Mantener mi cuenta activa", la sesión vive en sessionStorage: se pierde al cerrar la app, y BRIEF recuerda que hay que pedir la clave.
const BRIEF='gym-cuenta-corta';
let me=null,brief=false; try{brief=!!localStorage.getItem(BRIEF);me=JSON.parse((brief?sessionStorage:localStorage).getItem(KEY))}catch{}
const keep=s=>{me=s;try{const [on,other]=brief?[sessionStorage,localStorage]:[localStorage,sessionStorage];other.removeItem(KEY);s?on.setItem(KEY,JSON.stringify(s)):on.removeItem(KEY)}catch{}};
const remember=yes=>{brief=!yes;try{yes?localStorage.removeItem(BRIEF):localStorage.setItem(BRIEF,'1')}catch{}};
export const locked=()=>enabled&&brief&&!me; // hay datos de una cuenta que pidió no quedar abierta
addEventListener('storage',e=>{if(e.key===KEY&&!brief)try{me=JSON.parse(e.newValue)}catch{}}); // otra pestaña entró, salió o renovó
export const user=()=>enabled&&me?.user?me.user:null;
const SAY={invalid_credentials:'El correo o la contraseña no coinciden.',user_already_exists:'Ese correo ya tiene cuenta. Toca Entrar.',email_exists:'Ese correo ya tiene cuenta. Toca Entrar.',email_not_confirmed:'Falta confirmar tu correo: abre el mensaje que te llegó.',weak_password:'Usa una contraseña más larga o menos común.',email_address_invalid:'Revisa el correo.',validation_failed:'Revisa el correo.',over_email_send_rate_limit:'Se enviaron muchos correos. Espera un rato.',over_request_rate_limit:'Muchos intentos. Espera un minuto.',same_password:'Elige una contraseña distinta a la anterior.'};
async function call(path,{method='POST',body,token,headers={}}={}){
  let r;
  try{r=await fetch(CLOUD.url+path,{method,headers:{apikey:CLOUD.key,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{}),...headers},body:body&&JSON.stringify(body)})}
  catch{throw Object.assign(new Error('Sin conexión. Inténtalo cuando tengas internet.'),{offline:true})}
  const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch{}
  if(!r.ok) throw Object.assign(new Error(SAY[d?.error_code]??'El servidor no respondió bien. Inténtalo de nuevo.'),{status:r.status,code:d?.error_code});
  return d;
}
const enter=s=>{keep({access:s.access_token,refresh:s.refresh_token,until:Date.now()+s.expires_in*1000,user:{id:s.user.id,email:s.user.email,name:s.user.user_metadata?.name??'',role:s.user.user_metadata?.role==='profe'?'profe':'alumno',terms:String(s.user.user_metadata?.terms??'')}});return me.user};
export async function signIn(email,password,stay=true){const s=await call('/auth/v1/token?grant_type=password',{body:{email,password}});remember(stay);return enter(s)}
// null = la cuenta se creó, pero falta confirmar el correo
const back=()=>`redirect_to=${encodeURIComponent(native?'https://1-paso.vercel.app/':location.origin+location.pathname)}`;
export async function signUp(email,password,name,role,terms){const s=await call('/auth/v1/signup?'+back(),{body:{email,password,data:{name,role,terms,terms_at:new Date().toISOString()}}});if(!s.access_token){if(s.identities?.length===0)throw new Error(SAY.user_already_exists);return null}remember(true);return enter(s)}
export const recover=email=>call('/auth/v1/recover?'+back(),{body:{email}});
export async function signOut(){const t=me?.access;keep(null);remember(true);if(t)try{await call('/auth/v1/logout?scope=local',{token:t})}catch{}}
let renewing=null;
async function token(){
  if(me.until-Date.now()>60000) return me.access;
  const old=me.refresh; // si al llegar la respuesta ya se cerró la sesión o entró otra persona, se descarta
  renewing??=call('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:old}}).then(s=>{if(me?.refresh===old)enter(s)}).finally(()=>{renewing=null});
  try{await renewing}catch(e){if(me?.refresh===old&&e.status>=400&&e.status<500&&e.status!==429)keep(null);throw e}
  if(!me) throw new Error('Tu sesión se cerró. Entra de nuevo.');
  return me.access;
}
export const resend=email=>call('/auth/v1/resend?'+back(),{body:{type:'signup',email}});
// Enlaces de los correos: #access_token=…&type=recovery | signup, o #error_code=…
export function fromMail(){
  const h=new URLSearchParams(location.hash.slice(1)),type=h.get('type'),t=h.get('access_token');
  if(!enabled||!(t||h.get('error_code'))) return null;
  history.replaceState(null,'',location.pathname);
  return !t?{kind:'vencido'}:type==='recovery'?{kind:'nueva',token:t}:{kind:'confirmado'};
}
export const newPassword=(t,password)=>call('/auth/v1/user',{method:'PUT',token:t,body:{password}});

export async function pull(){const d=await call(`/rest/v1/datos?select=estado&user_id=eq.${me.user.id}`,{method:'GET',token:await token()});return d[0]?.estado??null}
export async function push(state){await call('/rest/v1/datos?on_conflict=user_id',{token:await token(),headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{user_id:me.user.id,estado:state,actualizado:new Date().toISOString()}})}

/* Profes y alumnos: reglas en supabase/profes.sql */
const rest=async(path,o={})=>call('/rest/v1/'+path,{...o,token:await token()});
const rpc=(name,body={})=>rest('rpc/'+name,{body});
const setData=async(data,mine)=>{await call('/auth/v1/user',{method:'PUT',token:await token(),body:{data}});keep({...me,user:{...me.user,...mine}})};
export const setRole=role=>setData({role},{role});
export const acceptTerms=terms=>setData({terms,terms_at:new Date().toISOString()},{terms});
export async function deleteAccount(){await rpc('eliminar_cuenta');keep(null);remember(true)}
export const askTeacher=(name,proof)=>rpc('pedir_profe',{p_nombre:name,p_acredita:proof});
export const myRequest=async()=>(await rest(`profes?select=codigo,estado,nombre,acredita&user_id=eq.${me.user.id}`,{method:'GET'}))[0]??null;
export const toReview=()=>rpc('por_revisar');
export const review=(id,ok,seen)=>rpc('resolver_profe',{p_id:id,p_ok:ok,p_pedido:seen});
export const students=()=>rpc('mis_alumnos');
export const student=id=>rpc('ver_alumno',{p_alumno:id});
export const join=(code,name,share)=>rpc('unirme',{p_codigo:code,p_nombre:name,p_perfil:share});
export const teacher=async()=>(await rest(`vinculos?select=profe,profe_nombre,comparte_perfil&alumno=eq.${me.user.id}`,{method:'GET'}))[0]??null;
export const share=on=>rest(`vinculos?alumno=eq.${me.user.id}`,{method:'PATCH',body:{comparte_perfil:on},headers:{Prefer:'return=minimal'}});
export const unlink=(id=me.user.id)=>rest(`vinculos?alumno=eq.${id}`,{method:'DELETE'});
export const sendRoutine=(alumno,dias,nota)=>rest('rutinas?on_conflict=profe,alumno',{body:{profe:me.user.id,alumno,dias,nota,creado:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
export const inbox=async()=>(await rest(`rutinas?select=dias,nota&alumno=eq.${me.user.id}`,{method:'GET'}))[0]??null;
export const clearInbox=()=>rest(`rutinas?alumno=eq.${me.user.id}`,{method:'DELETE'});

/* Aviso diario: supabase/avisos.sql */
export const saveNotice=({endpoint,key,tz},hour)=>rpc('guardar_aviso',{p_endpoint:endpoint,p_llave:key,p_tz:tz,p_hora:hour});
export const dropNotice=endpoint=>rpc('quitar_aviso',{p_endpoint:endpoint});

/* Noticias del inicio: supabase/noticias.sql */
export const news=()=>call('/rest/v1/noticias?select=id,titulo,texto,creado&order=creado.desc&limit=5',{method:'GET'});
export const isOwner=()=>rpc('soy_dueno');
export const postNews=(title,text)=>rpc('publicar_noticia',{p_titulo:title,p_texto:text});
export const dropNews=id=>rpc('borrar_noticia',{p_id:id});

/* Fotos entre profe y alumnos: supabase/fotos.sql */
export const studentFaces=()=>rpc('fotos_alumnos');
export const teacherFace=()=>rpc('foto_profe');
