const CACHE='sultan-full-v15';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
 if(u.pathname.endsWith('data.json')){e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(CACHE).then(ca=>ca.put(req,c));return r;}).catch(()=>caches.match(req)));return;}
 e.respondWith(caches.match(req).then(c=>c||fetch(req).then(r=>{if(r.ok){const cc=r.clone();caches.open(CACHE).then(ca=>ca.put(req,cc));}return r;})));
});
