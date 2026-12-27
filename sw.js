/* DELTA: service worker. Guarda la app para abrir sin red. Sube VERSION al publicar cambios. */
const VERSION="delta-v13";
const SHELL=["./","index.html","hig.css","fonts/nunito.woff2","manifest.webmanifest","icono.png","icon-192.png","icon-512.png","js/1-datos.js","js/2-dibujo.js","js/3-editor.js","js/4-biblioteca.js","js/5-claude.js","js/6-conectores.js","js/7-medios.js","js/7b-pendientes.js","js/7c-extras.js","js/8-inicio.js","vendor/pdf.js","vendor/pdf.worker.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:"reload"})).then(r=>{if(!r.ok)throw 0;return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.origin===location.origin){e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).catch(()=>r.mode==="navigate"?caches.match("index.html"):Response.error())));return}
  /* tipografías: usa lo guardado y renueva en segundo plano */
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.host)){e.respondWith(caches.open(VERSION).then(async c=>{const h=await c.match(r),n=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>h);return h||n}))}});
