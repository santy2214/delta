"use strict";
/* DELTA. Archivos en la tablet: fotos y PDF guardados en la base local, sin nube.
   Un PDF se guarda entero una sola vez; cada hoja apunta a «archivo-p12» y se dibuja al llegar a ella. */
const maxPdf=()=>localOnly?500:PDFMAX,maxNota=()=>localOnly?520:NOTAMAX;
const PAGREF=/^([\w-]+)-p(\d+)$/;
const archivosLocal={
  async upload(b){const id="f"+nid();if(!await idb.pon("a:"+id,b))throw{code:"quota_or_state"};return{id}},
  async delete(id){docs.get(id)?.then(d=>d.destroy()).catch(()=>{});docs.delete(id);await idb.del("a:"+id)}};

/* ---------- dibujar páginas de PDF ---------- */
const docs=new Map();
function docDe(id){let d=docs.get(id);if(d){docs.delete(id);docs.set(id,d);return d}
  d=(async()=>{const b=await idb.get("a:"+id);if(!b)throw{code:"falta"};const L=await lector();return L.getDocument({data:await b.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,enableXfa:false}).promise})();
  docs.set(id,d);d.catch(()=>docs.delete(id));
  while(docs.size>2){const[k,v]=docs.entries().next().value;docs.delete(k);cola=cola.then(()=>v.then(x=>x.destroy())).catch(()=>{})}return d}
/* de a una página: en paralelo compiten por memoria y ninguna termina antes */
let cola=Promise.resolve();
function traeLocal(a,r,z){const m=PAGREF.exec(a);
  if(!m){idb.get("a:"+a).then(b=>{if(!b)throw 0;const u=URL.createObjectURL(b);r.im.addEventListener("load",()=>URL.revokeObjectURL(u),{once:true});r.im.src=u}).catch(()=>{r.err=true;z()});return}
  cola=cola.then(async()=>{if(imgs.get(a)!==r)return z();/* ya pasó de largo */
    try{const g=await(await docDe(m[1])).getPage(+m[2]),v1=g.getViewport({scale:1}),v=g.getViewport({scale:Math.min(1700/v1.width,2400/v1.height)}),c=document.createElement("canvas");c.width=Math.round(v.width);c.height=Math.round(v.height);
      await g.render({canvasContext:c.getContext("2d"),viewport:v,background:"#ffffff"}).promise;g.cleanup();r.im=c;r.ok=true}catch(e){console.warn("PDF",e?.message||e?.code||e);r.err=true}z()})}

/* ---------- abrir un PDF ---------- */
async function importaLocal(doc,f,i,j,nb,say,parar){const b=books.get(nb)||live()[0],n=newNote({title:String(f.name||"PDF").replace(/\.pdf$/i,"").slice(0,200),nb:b.id,area:b.area,tipo:"Referencia",paper:"liso",tono:"auto"}),P=[];n.isNew=true;let id=null;
  try{say("Guardando el PDF en la tablet…");id=(await archivosLocal.upload(new Blob([await f.arrayBuffer()],{type:"application/pdf"}))).id;
    for(let k=i;k<=j;k++){if(parar())throw{code:"cancelled"};if((k-i)%20===0)say(`Preparando ${k-i+1} de ${j-i+1}…`);const v=(await doc.getPage(k)).getViewport({scale:1}),q=Math.min(PW/v.width,PH/v.height),w=v.width*q,h_=v.height*q,p=newPage(nid()+k.toString(36),n.id);p.isNew=p.loaded=true;p.strokes=[itemImg("b",id+"-p"+k,(PW-w)/2,(PH-h_)/2,w,h_)];P.push(p)}
  }catch(e){doc.destroy();if(id)archivosLocal.delete(id);if(e?.code==="cancelled")toast("PDF cancelado.");else say(errA(e));return}
  for(const p of P)pages.set(p.id,p);n.pages=P.map(p=>p.id);notes.set(n.id,n);touchNote(n);for(const p of P)touchPage(p);if(dlg.open)shut();if(cur)closeNote();ls.set("nb",b.id);openNote(n.id);
  indexa(n,doc,i,j)}
/* saca el texto en segundo plano para que el buscador encuentre lo que dice el PDF */
async function indexa(n,doc,i,j){const o=[];try{for(let k=i;k<=j;k++){if(n.gone)return;try{o.push((await(await doc.getPage(k)).getTextContent()).items.map(x=>x.str).join(" ").slice(0,6000))}catch{}await new Promise(r=>setTimeout(r,8))}
    const t=norm(o.join(" ")).slice(0,2e6);if(t&&!n.gone){TXP.set(n.id,t);await idb.put("x:"+n.id,t)}}finally{doc.destroy()}}

/* borra un archivo solo si ninguna hoja, papelera o plantilla lo usa */
async function limpiaLocal(ids){const base=a=>PAGREF.exec(a)?.[1]||a,B=[...new Set(ids.map(base))];if(!B.length)return;const uso=new Set();
  for(const k of(await idb.keys())||[])if(String(k).startsWith("p:"))for(const e of(await idb.get(k))?.s||[]){const a=String(e).split("~")[5];if(a)uso.add(base(a))}
  for(const t of plant.values())for(const x of t.items)if(x.a)uso.add(base(x.a));for(const p of pages.values())for(const x of p.strokes)if(x.a)uso.add(base(x.a));
  for(const a of B)if(!uso.has(a))await archivosLocal.delete(a)}

/* ---------- respaldo de archivos ---------- */
const MAXRESP=150e6,TIPOA=/^data:(image\/(png|jpeg|webp)|application\/pdf);base64,/;
const aTexto=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>j(f.error);f.readAsDataURL(b)});
function deTexto(u){const i=u.indexOf(","),t=atob(u.slice(i+1)),b=new Uint8Array(t.length);for(let k=0;k<t.length;k++)b[k]=t.charCodeAt(k);return new Blob([b],{type:u.slice(5,u.indexOf(";"))})}

/* ---------- archivos que llegan de otras apps ---------- */
const esPdf=f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name||"");
async function recibe(f){if(!f)return;if(esPdf(f)){if(cur)closeNote();return abrePdf(f)}
  if(/^image\//.test(f.type)){if(cur)closeNote();create({title:String(f.name||"").replace(/\.\w+$/,"").slice(0,200),paper:"liso"});await new Promise(r=>setTimeout(r,250));return ponFoto(f)}
  toast("DELTA abre PDF y fotos. Ese archivo es de otro tipo.",7000)}
async function recibidos(){const q=new URLSearchParams(location.search).get("recibido");if(q!=null)history.replaceState(null,"","./");if(q==="0")toast("No llegó ningún archivo. Compártelo otra vez con DELTA.",7000);
  const L=[];for(const k of((await idb.keys())||[]).map(String).filter(k=>k.startsWith("r:")).sort()){const o=await idb.get(k);await idb.del(k);if(o?.b)L.push(new File([o.b],String(o.name||"archivo"),{type:o.type||""}))}
  if(L.length)await recibe(L[0]);if(L.length>1)toast(`Llegaron ${L.length} archivos y abrí el primero. Comparte los demás de a uno.`,8000)}
/* «Abrir con» del sistema: hoy Chrome lo ofrece en computador; en Android se activará solo si algún día lo permite */
if("launchQueue"in window)launchQueue.setConsumer(async p=>{const f=await p.files?.[0]?.getFile?.();if(f){for(let i=0;i<50&&!assets;i++)await new Promise(r=>setTimeout(r,100));recibe(f)}});
