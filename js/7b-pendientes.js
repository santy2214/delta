"use strict";
/* DELTA. Pendientes: junta las filas escritas de toda hoja «Pendientes» y las ordena por cuaderno.
   No guarda nada aparte: se calcula de las hojas, así que siempre está al día. */
const PR={y0:180,dy:58,n:20};
const PEND=h("section",{id:"pend"});$("shelfbox").after(PEND);
document.head.append(h("style",{},`#pend{margin:0 0 34px}#pend .ph{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}#pend h2{margin:0}
#pend .pb{display:flex;align-items:center;gap:8px;font-weight:700;margin:16px 0 6px}#pend .pb i{width:12px;height:12px;border-radius:50%;display:inline-block}
#pend .pt{display:grid;grid-template-columns:44px 1fr;gap:4px 10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}
#pend .pk{min-width:44px;width:44px;height:44px;padding:0;display:grid;place-items:center}#pend .pk span{width:26px;height:26px;border:2px solid var(--mut);border-radius:7px;display:grid;place-items:center;font-size:18px;line-height:1}
#pend .pk[aria-pressed=true] span{background:var(--ink);color:var(--bg);border-color:var(--ink)}
#pend .pv{text-align:left;padding:0;min-height:0;display:grid;gap:2px;border-radius:8px;font-weight:500}#pend canvas{width:100%;max-width:560px;height:auto;display:block}#pend .done canvas{opacity:.45}`));
const esTareas=(n,id)=>{const k=hojaDe(n,id);return(plantDe(k)?.base||k)==="tareas"};
const ctr=s=>[(s.b[0]+s.b[2])/2,(s.b[1]+s.b[3])/2];
function filas(p){const o=[];for(let i=0;i<PR.n;i++){const y=PR.y0+i*PR.dy,t=[],c=[];
  for(const s of p.strokes){if(s.t==="b"||s.t==="i")continue;const[x,yy]=ctr(s);if(yy<y-34||yy>y+22)continue;if(x>=80&&x<=136)c.push(s);else if(x>136&&x<=960)t.push(s)}
  if(t.some(s=>ctr(s)[0]<=790))o.push({i,y,t,c,hecho:c.length>0})}return o}
let pT=0,pSig="",pRun=0,pVer=ls.get("pendHechos",false),pData=[];
const pendSoon=()=>{clearTimeout(pT);pT=setTimeout(pendCalc,350)};
async function pendCalc(){if(view)return;const run=++pRun,out=[];
  const sig=[...notes.values()].filter(n=>!n.trash).map(n=>n.id+n.updated+(n.cv||0)+n.pages.length+(n.paper||"")+JSON.stringify(n.hojas||{})).join("|")+[...plant.keys()].join();
  if(sig===pSig&&!pendCalc.fuerza)return;pendCalc.fuerza=false;
  for(const n of [...notes.values()]){if(n.trash)continue;const b=bookOf(n);n.pages.forEach((id,pi)=>{});
    for(const [pi,id] of n.pages.entries()){if(!esTareas(n,id))continue;const p=await loadPage(id,n.id,false);if(run!==pRun)return;
      for(const f of filas(p))out.push({...f,p,n,b,pi})}}
  if(run!==pRun)return;pSig=sig;pData=out;pendUI()}
function pendCaja(it){const c=h("canvas",{"aria-hidden":"true"});c.width=820;c.height=62;const g=c.getContext("2d");g.translate(-140,-(it.y-44));for(const s of it.t)stroke(g,s,dark());return c}
async function pendMarca(it){const p=it.p;if(it.hecho)commit(p,[],it.c,false);else commit(p,[box({id:nid(),t:"p",c:0,w:3,p:[100,it.y-12,.5,110,it.y-2,.5,128,it.y-26,.5]})],[],false);pendCalc.fuerza=true;pSig="";await pendCalc()}
function pendUI(){const ab=pData.filter(x=>!x.hecho),hc=pData.filter(x=>x.hecho),L=pVer?pData:ab;
  PEND.hidden=!!view;
  const cab=h("div",{className:"ph"},h("h2",{},pData.length?`Pendientes (${ab.length})`:"Pendientes"),hc.length?h("button",{className:"sec",type:"button",onclick:()=>{pVer=!pVer;ls.set("pendHechos",pVer);pendUI()}},pVer?"Ocultar hechos":`Ver hechos (${hc.length})`):null);
  if(!pData.length){PEND.replaceChildren(cab,h("p",{className:"mut sm",style:"margin:0"},"Cambia una hoja a «Pendientes» en Diseño de la hoja. Lo que escribas en sus filas aparece aquí, ordenado por cuaderno."));return}
  if(!L.length){PEND.replaceChildren(cab,h("p",{className:"mut sm",style:"margin:0"},"No te queda nada pendiente."));return}
  const por=new Map();for(const x of L){if(!por.has(x.b.id))por.set(x.b.id,[]);por.get(x.b.id).push(x)}
  const kids=[cab];for(const b of live()){const l=por.get(b.id);if(!l)continue;l.sort((a,c)=>a.n.created-c.n.created||a.pi-c.pi||a.i-c.i);
    kids.push(h("div",{className:"pb"},h("i",{style:"background:"+(COL[b.color]||COL.indigo)}),b.name));
    for(const it of l)kids.push(h("div",{className:"pt"+(it.hecho?" done":"")},h("button",{className:"pk",type:"button","aria-pressed":String(it.hecho),"aria-label":it.hecho?"Marcar como pendiente":"Marcar como hecho",onclick:()=>pendMarca(it)},h("span",{},it.hecho?"✓":"")),h("button",{className:"pv",type:"button",onclick:()=>openNote(it.n.id)},pendCaja(it),h("span",{className:"mut sm"},(it.n.title||"Sin título")+" · página "+(it.pi+1)))))}
  PEND.replaceChildren(...kids)}
const _drawLib=drawLib;drawLib=function(){_drawLib();pendSoon()};
