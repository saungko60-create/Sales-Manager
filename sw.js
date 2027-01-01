const CACHE='cvsm-lite-v262-fast';
const CORE=['./','./index.html','./manifest.webmanifest'];
const STATIC=['./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(CORE);
  c.addAll(STATIC).catch(()=>{});
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('cvsm-')&&k!==CACHE).map(k=>caches.delete(k)));
  if(self.registration.navigationPreload)await self.registration.navigationPreload.disable().catch(()=>{});
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  const isDoc=r.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/');
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=(await cache.match(r,{ignoreSearch:true}))||(isDoc?await cache.match('./index.html'):undefined);
    if(!isDoc){
      if(cached)return cached;
      try{const res=await fetch(r);if(res&&res.ok)cache.put(r,res.clone());return res}catch(_){return Response.error()}
    }
    const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res&&res.ok)cache.put('./index.html',res.clone());return res}).catch(()=>undefined);
    if(cached){e.waitUntil(net);return cached}
    return (await net)||Response.error();
  })());
});
