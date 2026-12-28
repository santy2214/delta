"use strict";
/* DELTA. Pendientes: junta las filas escritas de toda hoja «Pendientes» y las ordena por cuaderno.
   No guarda nada aparte: se calcula de las hojas, así que siempre está al día. */
/* mismas medidas que la hoja «Pendientes»: 21 filas de 58 */
const PR={y0:180,dy:58,n:21};
const PEND=h("section",{id:"pend"});$("shelfbox").after(PEND);
document.head.append(h("style",{},`#pend{margin:0 0 34px}#pend .ph{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}#pend h2{margin:0}#pend:empty{display:none}
#pend .pb{display:flex;align-items:center;gap:8px;font-weight:700;margin:16px 0 6px}#pend .pb i{width:12px;height:12px;border-radius:50%;display:inline-block}
#pend .pt{display:grid;grid-template-columns:44px 1fr;gap:4px 10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}
#pend .pk{min-width:44px;width:44px;height:44px;padding:0;display:grid;place-items:center}#pend .pk span{width:26px;height:26px;border:2px solid var(--mut);border-radius:7px;display:grid;place-items:center;font-size:18px;line-height:1}
#pend .pk[aria-pressed=true] span{background:var(--ink);color:var(--bg);border-color:var(--ink)}
#pend .pv{text-align:left;padding:0;min-height:0;display:grid;gap:2px;border-radius:8px;font-weight:500}#pend canvas{width:100%;max-width:560px;height:auto;display:block}#pend .done canvas{opacity:.45}`));
const esTareas=(n,id)=>{const k=hojaDe(n,id);return(plantDe(k)?.base||k)==="tareas"};
const ctr=s=>[(s.b[0]+s.b[2])/2,(s.b[1]+s.b[3])/2];
/* cada trazo cae en una sola fila, sin huecos entre ellas; el resaltador acompaña pero no crea pendientes */
function filas(p){const F=Array.from({length:PR.n},()=>({t:[],c:[]})),o=[];
  for(const s of p.strokes){if(s.t==="b"||s.t==="i")continue;const[x,yy]=ctr(s),f=F[Math.floor((yy-PR.y0+33)/PR.dy)];if(!f)continue;if(x>=80&&x<=136){if(s.t==="p")f.c.push(s)}else if(x>136&&x<=960)f.t.push(s)}
  F.forEach(({t,c},i)=>{if(t.some(s=>s.t==="p"&&ctr(s)[0]<=790))o.push({i,y:PR.y0+i*PR.dy,t,c,hecho:c.length>0})});return o}
let pT=0,pSig=null,pRun=0,pVer=ls.get("pendHechos",false),pData=[];
const pendSoon=()=>{clearTimeout(pT);pT=setTimeout(pendCalc,350)};
async function pendCalc(){if(view)return;const run=++pRun,out=[];
  const sig=[...notes.values()].filter(n=>!n.trash).map(n=>n.id+n.updated+(n.cv||0)+n.pages.length+(n.paper||"")+JSON.stringify(n.hojas||{})).join("|")+[...plant.keys()].join()+/* también si se crea, renombra o borra un cuaderno */live().map(b=>b.id+b.name+b.color).join("|");
  if(sig===pSig&&!pendCalc.fuerza)return;pendCalc.fuerza=false;
  for(const n of [...notes.values()]){if(n.trash)continue;const b=bookOf(n);n.pages.forEach((id,pi)=>{});
    for(const [pi,id] of n.pages.entries()){if(!esTareas(n,id))continue;const p=await loadPage(id,n.id,false);if(run!==pRun)return;
      for(const f of filas(p))out.push({...f,p,n,b,pi})}}
  if(run!==pRun)return;pSig=sig;pData=out;pendUI()}
function pendCaja(it){const c=h("canvas",{"aria-hidden":"true"});c.width=820;c.height=62;const g=c.getContext("2d");g.translate(-140,-(it.y-44));for(const s of it.t)stroke(g,s,dark());return c}
async function pendMarca(it){const p=it.p;if(it.hecho)commit(p,[],it.c,false);else commit(p,[box({id:nid(),t:"p",c:0,w:3,p:[100,it.y-12,.5,110,it.y-2,.5,128,it.y-26,.5]})],[],false);pendCalc.fuerza=true;pSig="";await pendCalc()}
/* lista propia (texto) y textos pasados a mano; viven en este dispositivo */
let pLista=ls.get("pendLista",[]),pTxt=ls.get("pendTxt",{}),pNb=ls.get("pendNb",null);
const guardaL=()=>{ls.set("pendLista",pLista);pendUI()},guardaT=()=>{ls.set("pendTxt",pTxt);pendUI()};
const claveF=it=>it.p.id+":"+it.i;
/* el texto pasado a mano vale mientras quede algo de la letra que describe */
const textoF=it=>{const v=pTxt[claveF(it)];if(!v)return"";if(typeof v==="string")return v;return it.t.some(s=>v.s.includes(s.id))?v.t:""};
let pBor="";
function pendForm(){const bs=live(),sel=h("select",{"aria-label":"Cuaderno",id:"pnb"},...bs.map(b=>h("option",{value:b.id,selected:b.id===(pNb&&books.get(pNb)&&!books.get(pNb).hidden?pNb:bs[0]?.id)},b.name))),
  inp=h("input",{type:"text",id:"pnew",placeholder:"Nueva tarea",value:pBor,oninput:e=>pBor=e.target.value,maxLength:200,"aria-label":"Nueva tarea",style:"flex:1;min-width:180px"});
  const add=()=>{const t=inp.value.trim();if(!t)return;pBor="";pNb=sel.value;ls.set("pendNb",pNb);pLista.push({id:nid(),t,nb:pNb,done:false,c:Date.now()});guardaL();$("pnew")?.focus()};
  inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();add()}};
  return h("div",{className:"row wrap",style:"gap:8px;margin:0 0 6px;align-items:center"},inp,sel,h("button",{className:"pri",type:"button",onclick:add},"Añadir"))}
function pendUI(){PEND.hidden=!!view;if(view)return;
  const hecho=x=>x.hecho!==undefined?x.hecho:x.done,H=pData.filter(x=>!esSuelta(x)).map(x=>({k:"m",x,b:x.b,c:x.n.created*1e3+x.pi*30+x.i})),
    T=pLista.map(x=>{const b=books.get(x.nb)&&!books.get(x.nb).hidden?books.get(x.nb):live()[0];return{k:"t",x,b,c:x.c}}),
    all=[...T,...H],ab=all.filter(z=>!hecho(z.x)),hc=all.filter(z=>hecho(z.x)),L=pVer?all:ab;
  const cab=h("div",{className:"ph"},h("h2",{},all.length?`Pendientes (${ab.length})`:"Pendientes"),hc.length?h("button",{className:"sec",type:"button",onclick:()=>{pVer=!pVer;ls.set("pendHechos",pVer);pendUI()}},pVer?"Ocultar hechos":`Ver hechos (${hc.length})`):null);
  const kids=[cab,pendForm()];
  if(!all.length)kids.push(h("p",{className:"mut sm",style:"margin:0"},"Escribe una tarea arriba, o cambia una hoja a «Pendientes» y lo que escribas en sus filas aparece aquí, ordenado por cuaderno."));
  else if(!L.length)kids.push(h("p",{className:"mut sm",style:"margin:0"},"No te queda nada pendiente."));
  const por=new Map();for(const z of L){if(!z.b)continue;if(!por.has(z.b.id))por.set(z.b.id,[]);por.get(z.b.id).push(z)}
  for(const b of live()){const l=por.get(b.id);if(!l)continue;l.sort((a,c)=>(a.k===c.k?0:a.k==="t"?-1:1)||a.c-c.c);
    kids.push(h("div",{className:"pb"},h("i",{style:"background:"+(COL[b.color]||COL.indigo)}),b.name));
    for(const z of l){const x=z.x,d=hecho(x);
      if(z.k==="t"){kids.push(h("div",{className:"pt"+(d?" done":"")},h("button",{className:"pk",type:"button","aria-pressed":String(d),"aria-label":d?"Marcar como pendiente":"Marcar como hecho",onclick:()=>{x.done=!x.done;guardaL()}},h("span",{},d?"✓":"")),
        h("div",{className:"row",style:"gap:8px;justify-content:space-between"},h("span",{style:d?"text-decoration:line-through":""},x.t),h("button",{className:"sec",type:"button","aria-label":"Quitar «"+x.t+"»",onclick:()=>{pLista=pLista.filter(y=>y!==x);guardaL()}},"Quitar"))))}
      else{const key=claveF(x),txt=textoF(x);
        const lab=txt?h("div",{className:"row",style:"gap:8px;justify-content:space-between"},h("button",{className:"pv",type:"button",onclick:()=>openNote(x.n.id)},h("span",{style:d?"text-decoration:line-through":""},txt),h("span",{className:"mut sm"},(x.n.title||"Sin título")+" · página "+(x.pi+1))),h("button",{className:"sec",type:"button",onclick:()=>{delete pTxt[key];guardaT()}},"Ver letra"))
          :h("div",{},h("button",{className:"pv",type:"button",onclick:()=>openNote(x.n.id)},pendCaja(x),h("span",{className:"mut sm"},(x.n.title||"Sin título")+" · página "+(x.pi+1))),h("button",{className:"sec",type:"button",style:"margin-top:4px",onclick:e=>{const r=e.currentTarget.parentElement,i=h("input",{type:"text",maxLength:200,placeholder:"Escribe lo que dice",style:"flex:1;min-width:160px"}),ok=()=>{const t=i.value.trim();if(t){pTxt[key]={t,s:x.t.map(s=>s.id)};guardaT()}};i.onkeydown=ev=>{if(ev.key==="Enter"){ev.preventDefault();ok()}};r.replaceChildren(h("div",{className:"row",style:"gap:8px"},i,h("button",{className:"pri",type:"button",onclick:ok},"Guardar")));i.focus()}},"Pasar a texto"));
        kids.push(h("div",{className:"pt"+(d?" done":"")},h("button",{className:"pk",type:"button","aria-pressed":String(d),"aria-label":d?"Marcar como pendiente":"Marcar como hecho",onclick:()=>pendMarca(x)},h("span",{},d?"✓":"")),lab))}}}
  const foco=document.activeElement?.id==="pnew"?$("pnew").selectionStart:-1;PEND.replaceChildren(...kids);if(foco>=0){const i=$("pnew");i.focus({preventScroll:true});i.setSelectionRange(foco,foco)}}
const _drawLib=drawLib;drawLib=function(){_drawLib();pendSoon()};
