// Abre sin conexión. VERSION es la de js/version.js: súbelas juntas al publicar para que el teléfono descargue lo nuevo.
const VERSION='gym-1.10.0';
const FILES=['./','index.html','styles.css','manifest.webmanifest','js/app.js','js/core.js','js/rows.js','js/xlsx.js','js/figures.js','js/store.js','js/sound.js','js/version.js','js/goals.js','js/tips.js','vendor/fflate.js','fonts/barlow-condensed-latin-600-normal.woff2','fonts/barlow-condensed-latin-700-normal.woff2','icons/logo.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gym-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
