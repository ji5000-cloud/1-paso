// Notificaciones. El aviso diario lo manda Supabase (supabase/functions/avisos) y sw.js escribe el texto con estos datos.
import {native,permission,daily,notify} from './nativo.js';
import {notice} from './goals.js';
const NAME='gym-aviso',PRIVATE='gym-avisos-llave';
const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function box(mode){const q=indexedDB.open(NAME,1);q.onupgradeneeded=()=>q.result.createObjectStore('estado');return (await done(q)).transaction('estado',mode).objectStore('estado')}
// El dueño recibe además las alertas de Vigía.
const BOSS='gym-dueno',boss=()=>{try{return localStorage.getItem(BOSS)==='1'}catch{return false}};
export const setBoss=on=>{try{on?localStorage.setItem(BOSS,'1'):localStorage.removeItem(BOSS)}catch{}};
// sw.js no puede leer localStorage: se le deja una copia de lo que necesita.
export async function mirror({days,history}){if(native)return plan({days,history});try{await done((await box('readwrite')).put(JSON.stringify({days,history,boss:boss()}),'hoy'))}catch{}}
export async function mirrored(){try{return JSON.parse(await done((await box('readonly')).get('hoy')))}catch{return null}}

// En Android instalado los avisos los programa el propio teléfono, sin servidor: dos semanas, que se renuevan al usar la app.
let current=null,planned='';
export function upcoming(state,at,now,n=14){
  const out=[];
  for(let i=0;out.length<n;i++){const d=new Date(now);d.setDate(d.getDate()+i);d.setHours(at,0,0,0);if(d>now)out.push({at:d.getTime(),...notice(state,d)})}
  return out;
}
async function plan(state=current){
  current=state;if(!state||!known())return;
  const list=upcoming(state,hour(),new Date()),k=JSON.stringify(list);if(k===planned)return;planned=k;
  try{await daily(list)}catch{planned=''}
}
export const supported=()=>native||window.top===window&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
// ready no termina nunca si el modo sin conexión no se pudo instalar: se espera un momento y se sigue.
const reg=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('Cierra la app, ábrela de nuevo e inténtalo otra vez.')),3000))]);
export async function active(){if(native)return known();try{return supported()&&Notification.permission==='granted'&&!!await (await reg()).pushManager.getSubscription()&&!!localStorage.getItem(PRIVATE)}catch{return false}}
export async function enable(){
  if(native){if(!await permission())throw new Error('No diste permiso. Actívalo en los ajustes de tu teléfono, en Aplicaciones → 1•paso → Notificaciones.');localStorage.setItem(PRIVATE,'1');planned='';return plan()}
  if(await Notification.requestPermission()!=='granted') throw new Error('No diste permiso. Actívalo en los ajustes de tu teléfono, en Notificaciones → 1•paso.');
  const r=await reg(),old=await r.pushManager.getSubscription(); if(old) await old.unsubscribe();
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey))});
  const {kty,crv,x,y,d}=await crypto.subtle.exportKey('jwk',k.privateKey);
  localStorage.setItem(PRIVATE,JSON.stringify({kty,crv,x,y,d}));
}
export const known=()=>{try{return !!localStorage.getItem(PRIVATE)}catch{return false}}; // este teléfono las activó alguna vez
export async function disable(){if(native){localStorage.removeItem(PRIVATE);planned='';return daily([]).catch(()=>{})}try{await (await (await reg()).pushManager.getSubscription())?.unsubscribe()}catch{}localStorage.removeItem(PRIVATE)}
// Lo que necesita el servidor para avisarle a este teléfono, y solo a este.
export async function device(){if(native)return null;const s=await (await reg()).pushManager.getSubscription();return s&&{endpoint:s.endpoint,key:JSON.parse(localStorage.getItem(PRIVATE)),tz:Intl.DateTimeFormat().resolvedOptions().timeZone}}
export const hour=()=>{try{return +localStorage.getItem('gym-aviso-hora')||18}catch{return 18}};
export const setHour=h=>{try{localStorage.setItem('gym-aviso-hora',h)}catch{}if(native)plan()};
export async function show({title,body},tag='aviso'){
  if(native){if(!await permission())return false;await notify(title,body);return true}
  try{if(supported()&&Notification.permission==='granted'){await (await reg()).showNotification(title,{body,tag,icon:'icons/icon-192.png'});return true}}catch{}
  return false;
}
