// Notificaciones del iPhone. El aviso diario lo manda GitHub (.github/avisos.mjs) y sw.js escribe el texto con estos datos.
const NAME='gym-aviso',PRIVATE='gym-avisos-llave';
const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function box(mode){const q=indexedDB.open(NAME,1);q.onupgradeneeded=()=>q.result.createObjectStore('estado');return (await done(q)).transaction('estado',mode).objectStore('estado')}
// sw.js no puede leer localStorage: se le deja una copia de lo que necesita.
export async function mirror({days,history}){try{await done((await box('readwrite')).put(JSON.stringify({days,history}),'hoy'))}catch{}}
export async function mirrored(){try{return JSON.parse(await done((await box('readonly')).get('hoy')))}catch{return null}}

const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const supported=()=>window.top===window&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const reg=()=>navigator.serviceWorker.ready;
export async function active(){try{return supported()&&Notification.permission==='granted'&&!!await (await reg()).pushManager.getSubscription()&&!!localStorage.getItem(PRIVATE)}catch{return false}}
export async function enable(){
  if(await Notification.requestPermission()!=='granted') throw new Error('No diste permiso. Actívalo en Ajustes → Notificaciones → 1•paso.');
  const r=await reg(),old=await r.pushManager.getSubscription(); if(old) await old.unsubscribe();
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey))});
  const {kty,crv,x,y,d}=await crypto.subtle.exportKey('jwk',k.privateKey);
  localStorage.setItem(PRIVATE,JSON.stringify({kty,crv,x,y,d}));
}
export async function disable(){try{await (await (await reg()).pushManager.getSubscription())?.unsubscribe()}catch{}localStorage.removeItem(PRIVATE)}
// Lo que se pega en GitHub como secreto AVISOS: sirve solo para avisar a este teléfono.
export async function code(){
  const s=await (await reg()).pushManager.getSubscription();
  return b64(new TextEncoder().encode(JSON.stringify({endpoint:s.endpoint,key:JSON.parse(localStorage.getItem(PRIVATE)),tz:Intl.DateTimeFormat().resolvedOptions().timeZone})));
}
export async function show({title,body},tag='aviso'){
  try{if(supported()&&Notification.permission==='granted'){await (await reg()).showNotification(title,{body,tag,icon:'icons/icon-192.png'});return true}}catch{}
  return false;
}
