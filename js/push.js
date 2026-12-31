// Notificaciones. El aviso diario lo manda Supabase (supabase/functions/avisos) y sw.js escribe el texto con estos datos.
const NAME='gym-aviso',PRIVATE='gym-avisos-llave';
const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function box(mode){const q=indexedDB.open(NAME,1);q.onupgradeneeded=()=>q.result.createObjectStore('estado');return (await done(q)).transaction('estado',mode).objectStore('estado')}
// sw.js no puede leer localStorage: se le deja una copia de lo que necesita.
export async function mirror({days,history}){try{await done((await box('readwrite')).put(JSON.stringify({days,history}),'hoy'))}catch{}}
export async function mirrored(){try{return JSON.parse(await done((await box('readonly')).get('hoy')))}catch{return null}}

export const supported=()=>window.top===window&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
// ready no termina nunca si el modo sin conexión no se pudo instalar: se espera un momento y se sigue.
const reg=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('Cierra la app, ábrela de nuevo e inténtalo otra vez.')),3000))]);
export async function active(){try{return supported()&&Notification.permission==='granted'&&!!await (await reg()).pushManager.getSubscription()&&!!localStorage.getItem(PRIVATE)}catch{return false}}
export async function enable(){
  if(await Notification.requestPermission()!=='granted') throw new Error('No diste permiso. Actívalo en los ajustes de tu teléfono, en Notificaciones → 1•paso.');
  const r=await reg(),old=await r.pushManager.getSubscription(); if(old) await old.unsubscribe();
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey))});
  const {kty,crv,x,y,d}=await crypto.subtle.exportKey('jwk',k.privateKey);
  localStorage.setItem(PRIVATE,JSON.stringify({kty,crv,x,y,d}));
}
export const known=()=>{try{return !!localStorage.getItem(PRIVATE)}catch{return false}}; // este teléfono las activó alguna vez
export async function disable(){try{await (await (await reg()).pushManager.getSubscription())?.unsubscribe()}catch{}localStorage.removeItem(PRIVATE)}
// Lo que necesita el servidor para avisarle a este teléfono, y solo a este.
export async function device(){const s=await (await reg()).pushManager.getSubscription();return s&&{endpoint:s.endpoint,key:JSON.parse(localStorage.getItem(PRIVATE)),tz:Intl.DateTimeFormat().resolvedOptions().timeZone}}
export const hour=()=>{try{return +localStorage.getItem('gym-aviso-hora')||18}catch{return 18}};
export const setHour=h=>{try{localStorage.setItem('gym-aviso-hora',h)}catch{}};
export async function show({title,body},tag='aviso'){
  try{if(supported()&&Notification.permission==='granted'){await (await reg()).showNotification(title,{body,tag,icon:'icons/icon-192.png'});return true}}catch{}
  return false;
}
