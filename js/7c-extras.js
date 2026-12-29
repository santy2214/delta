"use strict";
/* DELTA. Respaldo, repaso para estudiar y revisión semanal de Journalism. Todo vive en este dispositivo. */
const REP=h("section",{id:"rep"}),RESP=h("section",{id:"resp"});PEND.after(REP);$("recent").after(RESP);
document.head.append(h("style",{},`#rep,#resp{margin:0 0 34px}#rep h2,#resp h2{margin:0 0 8px}#rep .rt{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)}
#rev{position:fixed;inset:0;z-index:60;overflow:auto;background:var(--bg);color:var(--ink);padding:20px clamp(16px,4vw,48px) 60px}#rev .rh{display:flex;gap:12px;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--bg);padding:8px 0 12px}
#rev canvas{width:100%;max-width:600px;height:auto;display:block;border:1px solid var(--line);border-radius:10px;margin:6px 0 18px}#rev input{width:100%;max-width:600px;margin:4px 0}`));
const hoyS=()=>ymd(),addD=k=>{const d=new Date();d.setDate(d.getDate()+k);return ymd(d)},fechaL=s=>new Date(s+"T12:00").toLocaleDateString("es-CO",{weekday:"short",day:"numeric",month:"short"});
const mon=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};

/* ---------- repaso espaciado: 1, 3, 7, 14 y 30 días, por nota ---------- */
const INT=[1,3,7,14,30];let repaso=ls.get("repaso",{});
const repGuarda=()=>{ls.set("repaso",repaso);drawLib()};
const repasoOn=n=>!!repaso[n.id];
function repToggle(n){if(repaso[n.id])delete repaso[n.id];else repaso[n.id]={e:0,d:addD(INT[0])};repGuarda();toast(repaso[n.id]?"Te la mostraré para repasar mañana.":"Quitada del repaso.")}
function repUI(){REP.hidden=!!view;if(view)return;const hoy=hoyS(),dom=new Date().getDay()===0,
  all=Object.entries(repaso).map(([id,r])=>[notes.get(id),r]).filter(([n])=>n&&!n.trash),due=all.filter(([,r])=>r.d<=hoy).sort((a,b)=>a[1].d<b[1].d?-1:1);
  const kids=[];
  if(dom&&books.get("a-Diario")&&!books.get("a-Diario").hidden)kids.push(h("div",{className:"rt"},h("span",{},"Hoy es domingo: toca la revisión de la semana de Journalism."),h("button",{className:"pri",type:"button",onclick:revision},"Revisar la semana")));
  if(all.length){kids.push(h("h2",{style:"margin-top:14px"},`Para repasar (${due.length})`));
    if(!due.length){const nx=all.map(([n,r])=>[r.d,n]).sort()[0];kids.push(h("p",{className:"mut sm",style:"margin:0"},`Nada para repasar hoy. Siguiente: «${nx[1].title||"Sin título"}», ${fechaL(nx[0])}.`))}
    for(const[n,r]of due){const b=bookOf(n),dias=Math.round((new Date(hoy+"T12:00")-new Date(r.d+"T12:00"))/864e5);
      kids.push(h("div",{className:"rt"},h("button",{className:"pv",type:"button",style:"text-align:left;padding:0;min-height:0;font-weight:600",onclick:()=>openNote(n.id)},n.title||"Sin título",h("span",{className:"mut sm",style:"display:block;font-weight:400"},b.name+(dias>0?` · atrasada ${dias} d`:" · toca hoy")+` · repaso ${r.e+1}`)),
        h("span",{className:"row",style:"gap:8px"},h("button",{className:"pri",type:"button",onclick:()=>{const e=Math.min(r.e+1,INT.length-1);repaso[n.id]={e,d:addD(INT[e])};repGuarda()}},"Repasé"),h("button",{className:"sec",type:"button",onclick:()=>{repaso[n.id]={e:0,d:addD(1)};repGuarda()}},"Aún no"))))}}
  REP.replaceChildren(...kids);REP.hidden=!kids.length}

/* ---------- revisión semanal de Journalism ---------- */
async function revision(){const des=Date.now()-7*864e5,l=[...notes.values()].filter(n=>!n.trash&&bookOf(n).id==="a-Diario"&&n.created>=des).sort((a,b)=>a.created-b.created),
  key=ymd(mon()),gd=ls.get("revision",{}),v=gd[key]||{p:["","",""],c:""},sv=()=>{gd[key]=v;ls.set("revision",gd)};
  const R=h("div",{id:"rev",role:"dialog","aria-label":"Revisión de la semana"}),cierra=()=>{R.remove();document.body.style.overflow=""};
  const inp=(ph,get,set)=>h("input",{type:"text",maxLength:240,placeholder:ph,value:get(),oninput:e=>{set(e.target.value);sv()}});
  R.append(h("div",{className:"rh"},h("h2",{style:"margin:0"},"Revisión de la semana"),h("button",{className:"sec",type:"button",onclick:cierra},"Cerrar")),
    h("p",{className:"mut sm"},l.length?`${l.length===1?"1 entrada":l.length+" entradas"} de los últimos 7 días. Léelas de corrido y responde abajo.`:"No hay entradas de Journalism en los últimos 7 días."));
  document.body.append(R);document.body.style.overflow="hidden";
  for(const n of l){R.append(h("h3",{style:"margin:14px 0 0"},(n.title||"Sin título")+" · "+fdate(n.created)));
    for(const id of n.pages){const p=await loadPage(id,n.id,false);if(!R.isConnected)return;if(n.pages.length>1&&!tinta(p))continue;try{await listas(p,n)}catch{}
      const c=h("canvas",{width:600,height:Math.round(PH*.6),"aria-label":"Página de "+(n.title||"entrada")}),g=c.getContext("2d");g.scale(.6,.6);drawPage(g,p,n);R.append(c)}}
  R.append(h("p",{className:"mut",hidden:!balLinea()},balLinea()),h("h3",{style:"margin:10px 0 4px"},"Tres patrones que veo"),inp("Patrón 1",()=>v.p[0],t=>v.p[0]=t),inp("Patrón 2",()=>v.p[1],t=>v.p[1]=t),inp("Patrón 3",()=>v.p[2],t=>v.p[2]=t),
    h("h3",{style:"margin:14px 0 4px"},"Un cambio para la próxima semana"),inp("Un solo cambio, concreto",()=>v.c,t=>v.c=t),
    h("p",{className:"mut sm"},"Se guarda mientras escribes."),h("button",{className:"pri",type:"button",onclick:cierra},"Listo"))}
const NR=h("button",{id:"nbrev",className:"sec",type:"button",hidden:true,onclick:revision},"Revisar la semana");$("nbedit").before(NR);

/* ---------- respaldo y restauración ---------- */
async function respaldoArchivo(){const notas=[],pags=[];
  for(const n of notes.values()){notas.push({id:n.id,...noteOut(n)});for(const id of[...n.pages,...n.bor.map(b=>b.id)]){const p=await loadPage(id,n.id,false);pags.push({id,note:n.id,s:p.strokes.map(enc),del:[...p.dead]})}}
  const lsx={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("trazo."))lsx[k]=localStorage.getItem(k)}
  const extra=[],LL=(await idb.keys()||[]).map(String);for(const k of LL)if(k.startsWith("x:"))extra.push([k.slice(2),await idb.get(k)]);
  const data={delta:1,at:Date.now(),notas,pags,cuadernos:[...books.values()].map(b=>({id:b.id,...bookOut(b)})),plantillas:[...plant.values()].map(plantOut),textos:extra,ls:lsx};
  /* fotos y PDF van al final, por partes, para no armar un texto gigante en memoria */
  const base=JSON.stringify(data),partes=[base.slice(0,-1),',"archivos":['];let peso=0,fuera=0,van=0;
  for(const k of LL)if(k.startsWith("a:")){const b=await idb.get(k);if(!b)continue;if(peso+b.size>MAXRESP){fuera++;continue}peso+=b.size;partes.push(new Blob([(van++?",":"")+JSON.stringify([k.slice(2),await aTexto(b)])]))}
  partes.push("]}");
  return{n:notas.length,fuera,file:new File(partes,`DELTA-respaldo-${ymd()}.txt`,{type:"text/plain"})/* Chrome no deja compartir .json */}}
function respaldoBaja(r){const a=h("a",{href:URL.createObjectURL(r.file),download:r.file.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);ls.set("respaldoAt",Date.now());drawLib();toast(`Respaldo guardado en Descargas: ${r.n} notas. Cópialo a Drive.${r.fuera?` Faltan ${r.fuera} archivos grandes que no cupieron; guarda esos PDF aparte.`:""}`,r.fuera?20000:10000)}
/* el menú de compartir de Android deja elegir Drive y su carpeta */
async function respaldoEnvia(r,reintento){const ok=()=>{ls.set("respaldoAt",Date.now());drawLib();toast(`Respaldo compartido: ${r.n} notas. Confirma en Drive que el archivo quedó en tu carpeta.`,10000)};
  if(r.fuera||r.file.size>45e6||!navigator.canShare?.({files:[r.file]}))return respaldoBaja(r);
  try{await navigator.share({files:[r.file],title:"Respaldo de DELTA"});ok()}
  catch(e){if(e?.name==="AbortError")toast("Respaldo cancelado. No se guardó.",6000,{t:"Reintentar",f:()=>respaldoEnvia(r)});
    else if(e?.name==="NotAllowedError"&&!reintento)toast("Toca para elegir dónde guardar el respaldo.",60000,{t:"Guardar en Drive",f:()=>respaldoEnvia(r,true)});else respaldoBaja(r)}}
async function respaldoHacer(){toast("Preparando el respaldo…",3000);respaldoEnvia(await respaldoArchivo())}
function respaldoLee(f){const r=new FileReader();r.onload=()=>{let d;try{d=JSON.parse(r.result)}catch{toast("Ese archivo no es un respaldo de DELTA.",7000);return}
  if(d?.delta!==1||!Array.isArray(d.notas)||!Array.isArray(d.pags)){toast("Ese archivo no es un respaldo de DELTA.",7000);return}
  const conId=(l,f=()=>true)=>(Array.isArray(l)?l:[]).filter(x=>x&&typeof x==="object"&&typeof x.id==="string"&&/^[\w-]{1,60}$/.test(x.id)&&f(x));
  d.notas=conId(d.notas);d.pags=conId(d.pags,x=>typeof x.note==="string"&&Array.isArray(x.s));d.cuadernos=conId(d.cuadernos);d.plantillas=conId(d.plantillas,x=>Array.isArray(x.s));const pares=l=>(Array.isArray(l)?l:[]).filter(x=>Array.isArray(x)&&/^[\w-]{1,80}$/.test(x[0])&&typeof x[1]==="string");d.textos=pares(d.textos);d.archivos=pares(d.archivos).filter(x=>TIPOA.test(x[1]));
  if(!d.notas.length&&!d.cuadernos.length){toast("Ese respaldo no tiene notas.",7000);return}
  open("Restaurar respaldo",h("p",{},`Respaldo del ${new Date(d.at).toLocaleString("es-CO",{dateStyle:"long",timeStyle:"short"})}: ${d.notas.length} notas y ${d.pags.length} páginas.`),h("p",{className:"mut sm"},"Las notas con el mismo código se reemplazan por las del respaldo. Las demás se conservan."),
    h("div",{className:"row wrap"},h("button",{className:"pri",type:"button",onclick:async()=>{shut();toast("Restaurando…",5000);
      for(const x of d.cuadernos||[]){const{id,...o}=x;await idb.put("c:"+id,o)}
      for(const x of d.notas){const{id,...o}=x;await idb.put("n:"+id,{isNew:true,patch:["title"],note:o})}
      let ok=true;for(const[id,t]of d.archivos)ok=ok&&await idb.pon("a:"+id,deTexto(t));for(const[id,t]of d.textos)await idb.put("x:"+id,t);
      for(const x of d.pags)ok=await idb.put("p:"+x.id,{note:x.note,s:x.s,del:Array.isArray(x.del)?x.del:[],isNew:true})&&ok;
      for(const x of d.plantillas){const{id,...o}=x;await idb.put("t:"+id,o)}
      if(!ok){toast("No cupo todo el respaldo en esta tablet. Libera espacio e inténtalo otra vez.",12000);return}
      /* listas y fechas: se suman a lo que ya hay aquí en vez de reemplazarlo */
      for(const k in d.ls||{})if(k.startsWith("trazo.")&&typeof d.ls[k]==="string"){const c=k.slice(6);if(["foco","tema","temaPrev"].includes(c))continue;let v;try{v=JSON.parse(d.ls[k])}catch{continue}
        if(c==="pendLista"){if(!Array.isArray(v))continue;const m=new Map(v.filter(x=>x?.id).map(x=>[x.id,x]));for(const x of pLista)m.set(x.id,x);v=[...m.values()]}
        else if(c==="bloques"||c==="extras"){if(!Array.isArray(v))continue;const m=new Map(v.filter(x=>x?.id).map(x=>[x.id,x]));for(const x of ls.get(c,[]))m.set(x.id,x);v=[...m.values()]}
        else if(c==="hoy"){if(!isD(v?.d)||!Array.isArray(v.t)||!Array.isArray(v.ayer)||ls.get("hoy",{t:[]}).t.length)continue}
        else if(["pendTxt","repaso","revision","apl","fch","metas","suelta","fnota","pos","papelNb"].includes(c)){if(!v||typeof v!=="object")continue;v={...v,...ls.get(c,{})}}
        ls.set(c,v)}
      location.reload()}},"Restaurar"),cancel()))};r.readAsText(f)}
const fileR=h("input",{type:"file",accept:"text/plain,.txt,application/json,.json",hidden:true,onchange:()=>{const f=fileR.files[0];fileR.value="";if(f)respaldoLee(f)}});
const APP_V="v23";$("ver").textContent=APP_V;
/* borra solo la copia guardada de la app (no tus notas) y la baja de nuevo */
async function actualizaApp(){try{const r=await fetch("sw.js",{cache:"no-store"});if(!r.ok)throw 0}catch{toast("Sin internet: no se puede actualizar ahora. Tus notas siguen intactas.",6000);return}toast("Actualizando…",4000);try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch{}try{await fetch("index.html",{cache:"reload"})}catch{}location.reload()}
function respUI(){RESP.hidden=!!view;if(view)return;const at=ls.get("respaldoAt",0),dias=at?Math.floor((Date.now()-at)/864e5):null;
  RESP.replaceChildren(h("h2",{},"Respaldo"),h("p",{className:"mut sm",style:"margin:0 0 10px"},at?`Último respaldo: ${new Date(at).toLocaleDateString("es-CO",{day:"numeric",month:"long"})}${dias>0?` (hace ${dias} días)`:" (hoy)"}.`:"Aún no has hecho ningún respaldo. Tus notas solo están en esta tablet."),
    h("div",{className:"row wrap",style:"gap:8px"},h("button",{className:"pri",type:"button",onclick:respaldoHacer},"Guardar respaldo"),h("button",{className:"sec",type:"button",onclick:()=>fileR.click()},"Restaurar desde archivo"),fileR),h("p",{className:"mut sm",style:"margin:14px 0 6px"},`Versión de la app: ${APP_V}`),h("button",{className:"sec",type:"button",onclick:actualizaApp},"Buscar actualización"))}
/* aviso automático: al abrir la app, si pasaron más de 7 días (o nunca se hizo) y hay notas; un toque abre el menú de compartir */
let autoBusy=false;
async function respaldoAuto(){if(autoBusy||document.hidden||!notes.size)return;/* nunca encima de una hoja ni de una ventana abierta */if(cur||dlg.open||FOCO){clearTimeout(respaldoAuto.t);respaldoAuto.t=setTimeout(respaldoAuto,60000);return}const at=ls.get("respaldoAt",0);if(Date.now()-at<=7*864e5)return;autoBusy=true;try{toast(at?"Hace más de una semana que no guardas un respaldo.":"Aún no tienes ningún respaldo de tus notas.",12000,{t:"Guardar respaldo",f:respaldoHacer})}finally{autoBusy=false}}
setTimeout(respaldoAuto,6000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(respaldoAuto,3000)});

const _drawLib2=drawLib;drawLib=function(){_drawLib2();NR.hidden=view!=="a-Diario";repUI();respUI()};

$("upd").onclick=actualizaApp;

/* ---------- apariencia ---------- */
const TEMAS=[["auto","Automático"],["claro","Claro"],["oscuro","Oscuro"],["sol","Sol"]],tema=()=>{const t=ls.get("tema","auto");return TEMAS.some(x=>x[0]===t)?t:"auto"};
const metaT=[...document.querySelectorAll('meta[name="theme-color"]')],metaO=metaT.map(m=>m.content);
const APA=h("section",{id:"apar"});RESP.after(APA);
function pintaTema(){const t=tema(),d=document.documentElement;SOL=t==="sol";if(t==="auto"){delete d.dataset.theme;delete d.dataset.tema}else{d.dataset.tema=t;d.dataset.theme=t==="oscuro"?"dark":"light"}
  metaT.forEach((m,i)=>m.content=t==="sol"?"#ffffff":t==="claro"?metaO[0]:t==="oscuro"?metaO[1]:metaO[i]);
  for(const b of document.querySelectorAll(".solb"))b.setAttribute("aria-pressed",String(SOL));
  APA.replaceChildren(h("h2",{},"Apariencia"),h("div",{className:"segs"},...TEMAS.map(([k,n])=>h("button",{type:"button","aria-pressed":String(k===t),onclick:()=>ponTema(k)},n))),h("p",{className:"mut sm",style:"margin:10px 0 0"},"Sol usa blanco puro, letra negra y trazos más gruesos. No cambia lo que guardas ni lo que exportas."))}
function ponTema(t){const a=tema();if(t==="sol"&&a!=="sol")ls.set("temaPrev",a);ls.set("tema",t);pintaTema()}
/* un toque entra al modo sol; otro vuelve a como estaba */
document.addEventListener("click",e=>{if(!e.target.closest?.(".solb"))return;const s=tema()==="sol";ponTema(s?ls.get("temaPrev","auto"):"sol");toast(s?"Modo sol apagado.":"Modo sol. Sube el brillo de la tablet al máximo.",3000)});
pintaTema();
