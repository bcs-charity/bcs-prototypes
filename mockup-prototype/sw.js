/* BCS prototype PWA offline shell. Cache 20261229-25.
   Same-origin GET only: form submissions, portal API, Google sign-in and
   cross-origin requests bypass the worker. No form answers or portal
   content are cached. Pages keep noindex. */
const CACHE='bcs-prototype-20261229-25';
const CORE=["index.html", "offline.html", "get-help.html", "children-and-young-people.html", "groups.html", "languages.html", "listen.html", "pathways.html", "contact-us-1.html", "support-us.html", "search.html", "your-choices.html", "faqs.html", "resources.html", "volunteers.html", "my-plan.html", "practical-checklist.html"];
const ASSETS=["assets/style.css?v=20261229-25", "assets/pwa.js?v=20261229-25", "assets/showcase.css?v=20261229-12", "assets/app.js?v=20261229-12", "assets/showcase.js?v=20261229-12", "assets/language-switch.js?v=20261229-12", "assets/language-data.js", "assets/forms.css?v=20261229-12", "assets/forms.js?v=20261229-12", "assets/plan.css?v=20261229-12", "assets/plan.js?v=20261229-12", "assets/search-index.json", "assets/sun-icon.png", "assets/favicon.png", "assets/icon-192.png", "manifest.webmanifest"];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled([...CORE,...ASSETS].map(u=>c.add(u)))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bcs-prototype-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(req.headers.has('range'))return;
  if(url.pathname.endsWith('/admin.html'))return;
  const isHTML=req.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
  if(isHTML){
    e.respondWith(fetch(req).then(r=>{
      const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy));return r;
    }).catch(async()=> (await caches.match(req,{ignoreSearch:true})) || caches.match('offline.html')));
    return;
  }
  if(url.search.includes('v=')){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{
      const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy));return r;
    })));
    return;
  }
  e.respondWith(fetch(req).then(r=>{
    const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy));return r;
  }).catch(()=>caches.match(req)));
});
