// O curso e os dados pessoais continuam separados. Somente páginas públicas entram no cache.
const CACHE='pfa-diva-shell-v3';
const pages=['/'];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll([...pages,'/icon.svg','/instalar-diva.svg']);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all(['pfa-diva-shell-v1','pfa-diva-shell-v2'].map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.mode!=='navigate')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||!pages.includes(url.pathname))return;
  // O redirecionamento de atendimento é decidido no servidor.
  if(url.searchParams.get('utm_campaign')==='pfa_atendimento')return;
  const path=url.pathname;
  const network=fetch(req);
  event.waitUntil(network.then(response=>{
    if(!response.ok||response.status!==200||response.redirected||url.search)return;
    if(!response.headers.get('content-type')?.includes('text/html'))return;
    const copy=response.clone();
    return caches.open(CACHE).then(cache=>cache.put(path,copy));
  }).catch(()=>{}));
  const stored=caches.open(CACHE).then(cache=>cache.match(path)).catch(()=>undefined);
  const offline=()=>new Response('Sem conexão com o Divã. Verifique a internet e tente novamente.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  const live=network.then(async response=>response.status>=500?(await stored||response):response)
    .catch(async()=>await stored||offline());
  const fallback=new Promise(resolve=>setTimeout(resolve,2200)).then(async()=>await stored||live);
  event.respondWith(Promise.race([live,fallback]));
});
