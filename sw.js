// Abre sin conexión. VERSION es la de js/version.js: súbelas juntas al publicar para que el teléfono descargue lo nuevo.
import {notice,alertOf} from './js/goals.js';
import {CLOUD} from './js/config.js';
import {mirrored} from './js/push.js';
const VERSION='gym-1.30.0';
const FILES=['./','index.html','styles.css','manifest.webmanifest','js/app.js','js/core.js','js/rows.js','js/xlsx.js','js/figures.js','js/store.js','js/sound.js','js/version.js','js/goals.js','js/merge.js','js/config.js','js/cloud.js','js/legal.js','js/tour.js','js/tips.js','js/push.js','js/guias.js','js/nativo.js','vendor/fflate.js','anim/squat-p.webp','anim/bench-p.webp','anim/pulldown-p.webp','anim/legext-p.webp','anim/deadlift-p.webp','anim/lateral-p.webp','anim/pecdeck-p.webp','anim/hipthrust-p.webp','anim/legcurl-p.webp','anim/calf-p.webp','anim/lunge-p.webp','anim/dbpress-p.webp','anim/curl-p.webp','anim/chestpress-p.webp','anim/legpress-p.webp','anim/row-p.webp','anim/rdl-p.webp','anim/pushdown-p.webp','anim/cablerow-p.webp','anim/abductor-p.webp','anim/pushup-p.webp','anim/incline-p.webp','anim/ohp-p.webp','anim/skull-p.webp','anim/pullup-p.webp','anim/legraise-p.webp','anim/facepull-p.webp','anim/cablefly-p.webp','anim/preacher-p.webp','anim/bulgarian-p.webp','anim/crunch-p.webp','anim/plank-p.webp','anim/birddog-p.webp','anim/bike-p.webp','fonts/barlow-condensed-latin-600-normal.woff2','fonts/barlow-condensed-latin-700-normal.woff2','icons/logo.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gym-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Las animaciones se guardan la primera vez que se ven y sobreviven a las actualizaciones. Cambian de dirección (?N) si cambian.
const ANIM='anim-1',anim=r=>caches.open(ANIM).then(async c=>await c.match(r)??fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===location.origin)e.respondWith(u.pathname.includes('/anim/')&&u.search?anim(e.request):caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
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
