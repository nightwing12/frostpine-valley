// Keeps the game on the device, so it starts without a connection. The page is fetched fresh whenever there is one;
// the bundles carry a version in their address and are only downloaded when they change.
const CACHE='frostpine-1',CORE=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple.png']
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)))})
addEventListener('activate',e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k!==CACHE&&k.startsWith('frostpine')).map(k=>caches.delete(k)))).then(()=>clients.claim())))
addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return
 if(e.request.mode==='navigate'){
  e.respondWith(caches.open(CACHE).then(async c=>{const slow=new Promise(f=>setTimeout(f,4000)),live=fetch(e.request).then(r=>{if(r.ok)c.put('./',r.clone());return r}).catch(()=>null);return await Promise.race([live,slow])||await c.match('./')||await live||Response.error()}));return}
 if(/\/game(\.lite)?\.js$/.test(u.pathname)){
  e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok){const copy=r.clone();e.waitUntil(c.put(e.request,copy).then(async()=>{for(const k of await c.keys()){const p=new URL(k.url);if(p.pathname===u.pathname&&p.search!==u.search)await c.delete(k)}}))}return r}));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))
})
