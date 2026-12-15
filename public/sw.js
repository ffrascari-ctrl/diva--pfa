// Apenas a página pública do curso. Conta, anotações, progresso e API ficam de fora.
const CACHE='pfa-diva-shell-v4';
const previous=['pfa-diva-shell-v1','pfa-diva-shell-v2','pfa-diva-shell-v3'];
const home='/';

// fetch() já responde quando chegam os cabeçalhos. Verifique o HTML inteiro
// antes de preferir a rede à cópia disponível ou de substituí-la.
async function completePage(response){
  if(!response || response.status!==200 || response.redirected ||
     !response.headers.get('content-type')?.includes('text/html'))return false;
  const html=await response.clone().text();
  return html.includes('id="homeBrand"') && /<\/html>\s*$/i.test(html);
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // A versão 3 já traz a página original sem a ficha de entrada.
    let page=await caches.match(home,{cacheName:'pfa-diva-shell-v3'}).catch(()=>null);
    if(!await completePage(page).catch(()=>false)){
      page=await fetch(home,{cache:'reload'});
      if(!await completePage(page))throw new Error('Página inicial incompleta');
    }
    await cache.put(home,page);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all(previous.map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.mode!=='navigate')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||url.pathname!==home||
     url.searchParams.get('utm_campaign')==='pfa_atendimento')return;

  const cache=caches.open(CACHE);
  const stored=cache.then(c=>c.match(home)).catch(()=>null);
  const controller=new AbortController();
  const deadline=setTimeout(()=>controller.abort(),20000);
  const network=fetch(req,{signal:controller.signal}).then(async response=>{
    if(response.status>=500)throw new Error('Servidor indisponível');
    if(response.redirected||response.status!==200)return {response};
    if(!await completePage(response))throw new Error('Página inicial incompleta');
    return {response,copy:url.search?null:response.clone()};
  }).finally(()=>clearTimeout(deadline));

  // Uma atualização lenta pode terminar em segundo plano para a próxima abertura.
  event.waitUntil(network.then(async({copy})=>{
    if(copy)await (await cache).put(home,copy);
  }).catch(()=>{}));
  const live=network.then(({response})=>response).catch(async()=>await stored||
    new Response('Sem conexão com o Divã. Verifique a internet e tente novamente.',{
      status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}
    }));
  const fallback=new Promise(resolve=>setTimeout(resolve,350)).then(async()=>await stored||live);
  event.respondWith(Promise.race([live,fallback]));
});
