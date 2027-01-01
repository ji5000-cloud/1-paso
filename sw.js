// Abre sin conexión. VERSION es la de js/version.js: súbelas juntas al publicar para que el teléfono descargue lo nuevo.
import {notice,alertOf} from './js/goals.js';
import {CLOUD} from './js/config.js';
import {mirrored} from './js/push.js';
const VERSION='gym-1.29.0';
const FILES=['./','index.html','styles.css','manifest.webmanifest','js/app.js','js/core.js','js/rows.js','js/xlsx.js','js/figures.js','js/store.js','js/sound.js','js/version.js','js/goals.js','js/merge.js','js/config.js','js/cloud.js','js/legal.js','js/tour.js','js/tips.js','js/push.js','js/nativo.js','vendor/fflate.js','fonts/barlow-condensed-latin-600-normal.woff2','fonts/barlow-condensed-latin-700-normal.woff2','icons/logo.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gym-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
// El aviso llega vacío; aquí se escribe con la rutina y el historial guardados en el teléfono.
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let n={title:'1•paso',body:'¿Entrenas hoy?'},tag='aviso';
  try{
    const s=await mirrored();if(s)n=notice(s,new Date());
    if(s?.boss){const a=alertOf(await (await fetch(CLOUD.url+'/functions/v1/vigia',{signal:AbortSignal.timeout(8000)})).json());if(a){n=a;tag='vigia'}}
  }catch{}
  await self.registration.showNotification(n.title,{body:n.body,tag,icon:'icons/icon-192.png'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c.length?c[0].focus():self.clients.openWindow('./')))});
