const C='mosque-v28',F=['./','index.html','app.js','manifest.json','icon-192.png','icon-512.png','bkash.png','nagad.png','logo.png','splash.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n))))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(r=>{
 if(/fonts\.(g|maateen)/.test(e.request.url)){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}))));
