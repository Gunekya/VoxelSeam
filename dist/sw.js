'use strict';
// build.mjs fingerprints local assets. Never cache searches or user images.
const prefix='voxelseam-shell-'+self.registration.scope+'-';
const cacheName=prefix+'adc4d4b4c2351df6';
const base=self.registration.scope;
const files=[
 "adjust.js",
 "blocks.js",
 "catalog.js",
 "city.webp",
 "editor.js",
 "extras.js",
 "gif.js",
 "guide.js",
 "icon-192.png",
 "icon-512.png",
 "icons.js",
 "index.html",
 "kloppenheim_06.webp",
 "language.js",
 "library.js",
 "logo.svg",
 "manifest.webmanifest",
 "manrope-cyrillic-wght-normal.woff2",
 "manrope-latin-wght-normal.woff2",
 "maskable-512.png",
 "mcp.js",
 "model.js",
 "motion.js",
 "patches.js",
 "plugin-api.js",
 "plugin-samples.js",
 "plugins.js",
 "pwa.js",
 "reference.js",
 "settings.js",
 "small_cave.webp",
 "studio.js",
 "style.css",
 "sunset_forest.webp",
 "transfer.js",
 "ux.js",
 "vault.js",
 "workbench.js",
 "worlds.js"
];
const urls=new Set(files.map(name=>new URL(name,base).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>
  cache.addAll([...urls].map(url=>new Request(url,{cache:'no-cache'})))));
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
