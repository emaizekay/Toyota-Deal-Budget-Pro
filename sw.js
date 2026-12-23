'use strict';
const CACHE='toyota-deal-budget-pro-v9.7.0';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable.png','./v9-core.js','./v9-ui.js?v=9.7.0','./rates-db.js','./v91-ui.js?v=9.7.0'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('toyota-deal-budget-pro-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{if(!res.ok)throw Error('navigation');return res}).catch(()=>caches.match('./index.html')));return}
 const u=new URL(r.url);if(!SHELL.some(p=>new URL(p,self.registration.scope).href===u.href))return;
 e.respondWith(caches.match(r).then(cached=>cached||fetch(r)));
});
