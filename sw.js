const CACHE='cvsm-lite-v249';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('cvsm-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  const isDoc=request.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const networkFetch=fetch(request).then(response=>{
      if(response&&response.ok)cache.put(request,response.clone());
      return response;
    }).catch(()=>undefined);
    if(isDoc){
      const fresh=await networkFetch;
      if(fresh)return fresh;
      return (await cache.match(request))||(await cache.match('./index.html'))||Response.error();
    }
    const cached=await cache.match(request);
    if(cached){
      event.waitUntil(networkFetch);
      return cached;
    }
    const fresh=await networkFetch;
    if(fresh)return fresh;
    return Response.error();
  })());
});
