/* DELTA: service worker. Guarda la app para abrir sin red. Sube VERSION al publicar cambios. */
const VERSION="delta-v20";
const SHELL=["./","index.html","hig.css","fonts/nunito.woff2","manifest.webmanifest","icono.png","icon-192.png","icon-512.png","js/1-datos.js","js/2-dibujo.js","js/3-editor.js","js/4-biblioteca.js","js/5-claude.js","js/6-conectores.js","js/7-medios.js","js/7a-archivos.js","js/7b-pendientes.js","js/7c-extras.js","js/7d-enfoque.js","js/7e-pestanas.js","js/8-inicio.js","vendor/pdf.js","vendor/pdf.worker.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:"reload"})).then(r=>{if(!r.ok)throw 0;return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* Compartir → DELTA: Android entrega el archivo aquí; se deja en la base local y la app lo abre al cargar */
const guarda=(k,v)=>new Promise((r,j)=>{const q=indexedDB.open("trazo",1);q.onupgradeneeded=()=>q.result.createObjectStore("out");q.onerror=()=>j(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction("out","readwrite");t.objectStore("out").put(v,k);t.oncomplete=()=>{d.close();r()};t.onabort=()=>{d.close();j(t.error)}}});
async function recibe(r){let q="recibido=1";try{const f=(await r.formData()).getAll("archivo").filter(x=>x&&x.size);if(!f.length)throw 0;let i=0;for(const x of f.slice(0,5))await guarda("r:"+Date.now()+"-"+i++,{name:x.name,type:x.type,b:new Blob([await x.arrayBuffer()],{type:x.type})})}catch{q="recibido=0"}return Response.redirect("./?"+q,303)}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method==="POST"&&u.origin===location.origin&&u.pathname.endsWith("/recibir")){e.respondWith(recibe(r));return}if(r.method!=="GET")return;
  if(u.origin===location.origin){e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).catch(()=>r.mode==="navigate"?caches.match("index.html"):Response.error())));return}
  /* tipografías: usa lo guardado y renueva en segundo plano */
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.host)){e.respondWith(caches.open(VERSION).then(async c=>{const h=await c.match(r),n=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>h);return h||n}))}});
