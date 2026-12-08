/* Complete chapter downloads and the reading shell remain usable offline. */
importScripts('./audiobook-core.js?v=1.6.0');
const A=self.GatsbyAudiobookCore,SHELL='gatsby-shell-'+A.RELEASE;
const files=['./','./index.html','./favicon.svg','./styles.css?v=1.6.0','./content.js?v=1.6.0','./practice-content.js','./core.js?v=1.6.0','./practice.js','./practice-ui.js','./relationships.js','./reading-guide.js?v=1.6.0','./narration-core.js?v=1.6.0','./audiobook-core.js?v=1.6.0','./narration.js?v=1.6.0','./app.js?v=1.6.0','./audiobook-manifest.json?v=1.6.0'];
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('gatsby-shell-')&&key!==SHELL).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==location.origin)return;
 if(url.pathname.includes('/audio/books/')){
  event.respondWith((async()=>{
   const saved=await (await caches.open(A.CACHE)).match(request.url);if(!saved)return fetch(request);
   const header=request.headers.get('Range');if(!header)return saved;
   const bytes=await saved.arrayBuffer(),range=A.range(header,bytes.byteLength);
   if(!range)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
   return new Response(bytes.slice(range.start,range.end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(range.length),'Content-Range':`bytes ${range.start}-${range.end}/${bytes.byteLength}`,'Accept-Ranges':'bytes'}});
  })());return;
 }
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(async()=>{const c=await caches.open(SHELL);return await c.match('./index.html')||await c.match('./');}));return;
 }
 event.respondWith(fetch(request).catch(async()=>{const c=await caches.open(SHELL);const saved=await c.match(request,{ignoreSearch:true});return saved||Response.error();}));
});
