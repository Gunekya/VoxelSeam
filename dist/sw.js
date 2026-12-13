'use strict';
// Bump the version when releasing a changed shell. Never cache searches or user images.
const prefix='voxelseam-shell-';
const cacheName=prefix+'1';
const base=self.registration.scope;
const files=[
 'index.html','manifest.webmanifest','logo.svg','icon-192.png','icon-512.png','maskable-512.png',
 'style.css','manrope-cyrillic-wght-normal.woff2','manrope-latin-wght-normal.woff2',
 'adjust.js','blocks.js','catalog.js','editor.js','extras.js','guide.js','icons.js','language.js',
 'library.js','model.js','motion.js','patches.js','pwa.js','reference.js','settings.js','transfer.js','worlds.js',
 'city.webp','kloppenheim_06.webp','small_cave.webp','sunset_forest.webp'
];
const urls=new Set(files.map(name=>new URL(name,base).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>
  cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys()){
   if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  }
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(base))return;
 const url=new URL(request.url);
 if(request.mode==='navigate')url.search='';
 const key=url.href===base?base+'index.html':url.href;
 if(!urls.has(key))return;
 event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(request)));
});
