"use strict";
/* DELTA. Conectores: Notion y Google Calendar. Los archivos comparten ámbito y se cargan en orden. */

/* ---------- conectores ---------- */
const errM=(e,s)=>({needs_reauth:`Vuelve a conectar ${s} en los conectores de Claude.`,server_not_connected:`Conecta ${s} en los conectores de Claude y vuelve a intentar.`,selection_required:`Elige qué cuenta de ${s} usar y vuelve a intentar.`,not_granted:`No autorizaste a DELTA a usar ${s}. Recarga la página para que vuelva a preguntarte.`,approval_required:`Falta tu aprobación para usar ${s}. Intenta de nuevo y acepta el permiso.`,blocked_by_policy:`${s} está bloqueado para tu cuenta.`,rate_limited:`${s} pidió esperar un momento. Intenta más tarde.`,dudosa:"Notion no confirmó si creó las tareas. Revísalas allá antes de repetir.",conflict:"Esta nota cambió en Notion. Tócala para revisarla.",tool_error:`${s} rechazó el envío: ${String(e?.message||"").slice(0,180)}`}[e?.code]||`No hubo respuesta clara de ${s}. Revisa allá si quedó guardado antes de repetir.`);
const call=async(s,t,a,o)=>{if(!mcp)throw{code:"server_not_connected"};const r=await mcp.callTool(s,t,a,o);let p=r.payload;if(typeof p==="string")try{p=JSON.parse(p)}catch{}return p};
const esc=s=>s.replace(/</g,"\\<").replace(/!\[/g,"!\\[");
let sending=null;
function notionDlg(){if(sending){toast("Hay un envío a Notion en curso. Espera a que termine.");return}const n=cur,ps=plist(),f={a:opt(AREAS,n.area,"na"),t:opt(TIPOS,n.tipo,"nt"),d:h("input",{type:"date",value:ymd(new Date(n.created)),id:"nd"}),r:h("input",{type:"checkbox",id:"nr"}),s:h("input",{type:"checkbox",checked:true,id:"ns"})};
  const tk=allOf(n,"tasks").map(k=>k.x).filter(x=>x.on&&x.t.trim()&&!n.sent.includes(sentKey("t",x.t,x.d))),msg=h("p",{role:"status",style:"margin:0"}),b=h("button",{className:"pri"},n.notion?"Actualizar":"Enviar");
  open(n.notion?"Actualizar en Notion":"Enviar a Notion",h("form",{onsubmit:async e=>{e.preventDefault();if(sending)return;b.disabled=true;sending=n;try{await sendNotion(n,ps,f,tk,m=>msg.textContent=m)}finally{sending=null;b.disabled=false}}},
  n.notion&&h("p",{style:"margin:0"},"Se reemplaza el contenido de esa página en Notion, incluidos los cambios que hayas hecho allá."),
  h("div",{className:"prev"},(n.title||"Sin título")+"\n\n"+notaTexto(n)),h("div",{className:"two"},lab("Área",f.a),lab("Tipo",f.t),lab("Fecha",f.d)),h("label",{className:"row"},f.s,"Incluir la letra original como imagen"),h("label",{className:"row"},f.r,"Marcar por repasar"),
  tk.length?h("p",{style:"margin:0"},`También crea ${tk.length} ${tk.length===1?"tarea":"tareas"}: ${tk.map(t=>t.t).join("; ")}.`):null,msg,h("div",{className:"row wrap"},b,n.notion&&h("button",{type:"button",onclick:()=>{n.notion=null;touchNote(n,"notion");shut();panel();notionDlg()}},"Crear como página nueva"),cancel())))}
async function sendNotion(n,ps,f,tk,say){const me=turn,area=f.a.value;
  try{n.area=area;n.tipo=f.t.value;touchNote(n,"area","tipo");const v=n.cv||0;
    const miss=await pushNote(n,ps,{area,tipo:n.tipo,fecha:f.d.value,rep:f.r.checked,img:f.s.checked,force:true},say);
    if((n.cv||0)===v&&!stale(n).length){n.pend=false;touchNote(n,"pend")}
    if(tk.length){say("Creando las tareas…");await crearTareas(n,tk)}
    await casillas(n);
    if(turn===me)shut();panel();toast(miss?"Guardada en Notion, pero sin la imagen de tu letra: Notion no la aceptó.":"Guardada en Notion.",miss?8000:4000)
  }catch(e){const m=errM(e,"Notion");say(m);if(turn!==me||!dlg.open)toast(m,8000);panel()}}

/* ---------- Notion automático: al salir de una nota se lee la letra y se guarda allá ---------- */
/* identifica esta pestaña: sobrevive a una recarga, no la comparten dos pestañas */
const DEV=(()=>{try{const s=sessionStorage;let d=s.getItem("trazo.tab");if(!d)s.setItem("trazo.tab",d=nid());return d}catch{return nid()}})();
const CONT=new Set(["title","conv","pages","area","tipo","hojas","nb","voz","acta","links"]),MUDO=new Set(["notion","pend","sent","reg"]);
const autoOn=()=>ls.get("auto",true)!==false;
const falta=n=>!!n.pend&&!n.trash&&!n.gone&&!n.notion?.conf&&bookOf(n).sync!==false;
let nuevasT=0,syncing=false,again=false,serr=null,espera=0;
/* huella del contenido en Notion, sin imágenes ni espacios: dice si alguien lo editó allá */
function huella(r){const t=String(r?.text||""),a=t.indexOf("<content>"),b=t.lastIndexOf("</content>");if(a<0||b<a)return null;const s=t.slice(a+9,b).replace(/<image[^>]*\/>|<image[\s\S]*?<\/image>/g,"").replace(/!\[[^\]]*\]\([^)]*\)/g,"").replace(/\s+/g,"");let x=7;for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))>>>0;return s.length+"."+x}
const perdida=e=>e?.code==="tool_error"&&/not.?found|could not find|no longer|trash|deleted|archived/i.test(e.message||"");
async function pushNote(n,ps,o,say){let art="",miss=0;
  if(n.notion&&!o.force){let r;try{r=await call("Notion","notion-fetch",{id:n.notion.id})}catch(e){if(perdida(e)){n.notion={...n.notion,conf:"gone"};touchNote(n,"notion");throw{code:"conflict"}}throw e}
    const x=huella(r);if(n.notion.h&&x&&x!==n.notion.h){n.notion={...n.notion,conf:"edit"};touchNote(n,"notion");throw{code:"conflict"}}}
  if(o.img)for(const[i,p]of ps.entries()){if(!tinta(p))continue;say(`Subiendo la página ${i+1}…`);
    try{const r=await call("Notion","notion-create-attachment",{filename:`delta-pagina-${i+1}.svg`,content:svgOf(p,n,await fotosMini(p,n))});const u=JSON.stringify(r).match(/file-upload:\/\/[^"\\\s)>]+/);if(u)art+=`\n![Página ${i+1}](${u[0]})`;else miss++}catch(e){if(!["tool_error","bad_request","not_in_manifest"].includes(e?.code))throw e;miss++}}
  const rel=ligadas(n).filter(x=>okNotion(x.notion?.url)).map(x=>`- [${(x.title||"Sin título").replace(/[\[\]\\]/g,"")}](${x.notion.url})`).join("\n");
  const content=(esc(notaTexto(n))+(rel?"\n\n## Notas relacionadas\n"+rel:"")+(art?"\n\n---\n## Original a mano"+art:"")).trim(),pr={"Nota":n.title||"Sin título","Tipo":o.tipo,"Área":o.area,"Origen":"A mano"};
  if(o.rep||!n.notion)pr["Por repasar"]=o.rep?"__YES__":"__NO__";if(isD(o.fecha)){pr["date:Fecha:start"]=o.fecha;pr["date:Fecha:is_datetime"]=0}
  say("Guardando la nota…");const key=JSON.stringify(pr);
  if(n.notion){const id=n.notion.id;
    /* automático: solo toca las propiedades que cambiaron aquí, para respetar las que ajustes en Notion */
    let up=pr;if(o.auto&&n.notion.pr){const old=JSON.parse(n.notion.pr);up=Object.fromEntries(Object.entries(pr).filter(([k,v])=>old[k]!==v))}
    if(Object.keys(up).length)await call("Notion","notion-update-page",{page_id:id,command:"update_properties",properties:up});
    await call("Notion","notion-update-page",{page_id:id,command:"replace_content",new_str:content,allow_async:false});
    n.notion={id,url:n.notion.url,at:Date.now(),pr:key}}
  else{const r=await call("Notion","notion-create-pages",{parent:{type:"data_source_id",data_source_id:DS_NOTAS},pages:[{properties:pr,content}],allow_async:false});const g=r?.pages?.[0];if(!g?.id)throw{code:"unknown"};n.notion={id:String(g.id),url:String(g.url||""),at:Date.now(),pr:key}}
  touchNote(n,"notion");
  try{const x=huella(await call("Notion","notion-fetch",{id:n.notion.id}));if(x){n.notion={...n.notion,h:x};touchNote(n,"notion")}}catch{}
  return miss}

async function syncOne(n,manual){
  const lock=colL.doc(n.id),got=await lock.acquire({holder:DEV,ttlMs:100000}).catch(()=>({acquired:true}));if(!got.acquired)return"busy";
  const held=[];sending=n;
  try{
    const d=await colN.doc("n-"+n.id).get().catch(()=>null);if(d?.exists&&!n.notion&&!n.patch?.has("notion")&&!n.fly?.has("notion")&&d.data().notion)n.notion=d.data().notion;
    if(!manual&&d?.exists&&d.data().pend===false&&!n.patch?.has("pend")&&!n.fly?.has("pend")){n.pend=false;return"other"}
    for(const id of[...n.pages]){const p=await loadPage(id,n.id,false);if(!pages.has(id))pages.set(id,p);p.hold=(p.hold||0)+1;held.push(p);if(!p.loaded&&!p.isNew)throw{code:"offline"}}
    if(!held.some(tinta)&&!notaTexto(n).trim()&&!n.notion){n.pend=false;touchNote(n,"pend");return"empty"}
    const v=n.cv||0;let terr=null;
    if(sample&&stale(n).length)try{await convertNote(n,held)}catch(e){terr=e}
    await pushNote(n,held,{area:bookOf(n).area,tipo:n.tipo,fecha:ymd(new Date(n.created)),img:true,auto:!manual},()=>{});
    n.pend=!!terr||(n.cv||0)!==v;touchNote(n,"pend");ls.set("okSync",true);if(terr)throw{code:"claude",e:terr};nuevasT+=await casillas(n);return"ok"
  }finally{
    /* suelta el turno solo cuando el resultado ya está guardado, para que otro equipo no cree la página otra vez */
    for(let i=0;i<12&&(n.patch?.size||n.fly);i++){await flush();if(n.patch?.size||n.fly)await new Promise(r=>setTimeout(r,250))}
    lock.delete().catch(()=>{});sending=null;for(const p of held)p.hold--;if(!busy)evict();if(cur===n)panel()}}

async function autoSync(open){
  if(!autoOn()||!mcp||!colN||!gotRemote)return syncUI();
  if(syncing||sending){again=true;return}
  const todo=[...notes.values()].filter(n=>falta(n)&&(open||n!==cur)).sort(byDate).slice(0,12);if(!todo.length)return syncUI();
  syncing=true;serr=null;syncUI();let done=0,turno=false;nuevasT=0;
  for(const n of todo){if(!falta(n))continue;try{const x=await syncOne(n);if(x==="ok")done++;if(x==="busy")turno=true}catch(e){if(e?.code==="conflict")continue;serr=e?.code==="claude"?"El dibujo se guardó en Notion, pero falta el texto. "+errC(e.e):e?.code==="dudosa"?`Notion no confirmó ${e.n===1?"una tarea":e.n+" tareas"}. Revisa en Tareas si quedaron.`:e?.code==="offline"?"No hay conexión. Se reintenta al volver.":errM(e,"Notion");if(e?.code!=="claude"&&e?.code!=="tool_error")break}syncUI()}
  syncing=false;if(done&&!cur)toast((done===1?"Nota guardada en Notion.":`${done} notas guardadas en Notion.`)+(nuevasT?` ${nuevasT===1?"1 tarea creada":nuevasT+" tareas creadas"}.`:""));if(!cur)drawLib();syncUI();if(again){again=false;setTimeout(autoSync,400)}else if(turno){clearTimeout(espera);espera=setTimeout(autoSync,60000)}}
function syncUI(){const b=$("nsync");if(!b)return;const c=[...notes.values()].filter(n=>n.notion?.conf&&!n.trash).length,k=[...notes.values()].filter(n=>falta(n)&&n!==cur).length;
  b.hidden=localOnly||!mcp;b.dataset.s=c||serr?"mal":syncing?"va":"ok";
  b.textContent=!autoOn()?"Notion en pausa":syncing?"Guardando en Notion…":c?`${count(c)} por revisar en Notion`:serr?"Notion: no se guardó. Ver":k?`${count(k)} por guardar en Notion`:"Notion al día"}
$("nsync").onclick=()=>{const c=[...notes.values()].filter(n=>n.notion?.conf&&!n.trash);if(c.length)return confDlg(c[0]);
  const t=h("input",{type:"checkbox",checked:autoOn(),id:"autoc",onchange:()=>{ls.set("auto",t.checked);syncUI()}});
  open("Notion automático",h("div",{style:"display:grid;gap:14px"},h("p",{style:"margin:0"},"Al salir de una nota, Claude lee tu letra y la guarda en Notas de Notion con la imagen original. Cada lectura usa parte de tu plan de Claude."),serr&&h("p",{role:"alert",style:"margin:0",className:"dan"},serr),h("label",{className:"row"},t,"Sincronizar automáticamente en este equipo"),h("label",{className:"row"},h("input",{type:"checkbox",id:"casc",checked:casOn(),onchange:e=>ls.set("casillas",e.target.checked)}),"Crear tareas de las casillas ☐ que escribas"),h("div",{className:"row wrap"},h("button",{className:"pri",onclick:()=>{ls.set("auto",true);shut();autoSync()}},"Sincronizar ahora"),cancel("Cerrar"))))};
function confDlg(n){const gone=n.notion.conf==="gone",go=f=>async()=>{shut();if(sending){toast("Hay un envío en curso. Intenta en un momento.");return}try{await f()}catch(e){toast(errM(e,"Notion"),8000)}drawAny()};
  const drawAny=()=>{syncUI();cur?panel():drawLib()};
  open(gone?"La página ya no está en Notion":"Esta nota cambió en Notion",h("p",{},`«${n.title||"Sin título"}» `+(gone?"se borró o se movió en Notion.":"tiene cambios hechos en Notion. No los reemplacé: elige qué hacer.")),h("div",{className:"row wrap"},
    h("button",{className:"pri",onclick:go(async()=>{n.notion=null;n.pend=true;touchNote(n,"notion","pend");await syncOne(n)})},"Crear una página nueva"),
    !gone&&h("button",{className:"dan",onclick:go(async()=>{const{conf,h:_,...r}=n.notion;n.notion=r;n.pend=true;touchNote(n,"notion","pend");await syncOne(n,true)})},"Reemplazar la de Notion"),
    /^https:/.test(n.notion.url||"")&&h("a",{href:n.notion.url,target:"_blank",rel:"noopener",style:"color:inherit;padding:10px"},"Ver en Notion"),cancel("Ahora no")))}

let cals=null;
async function calendars(){if(cals)return cals;const r=await call("Google Calendar","list_calendars",{pageSize:100});return cals=(r?.calendars||[]).filter(c=>c?.id&&!/holiday@group/.test(c.id)).map(c=>[String(c.id),String(c.summary||c.id)])}
const plus1=t=>{const[a,b]=t.split(":").map(Number);return a>=23?"23:59":pad2(a+1)+":"+pad2(b)},nextD=d=>{const[y,m,k]=d.split("-").map(Number);return ymd(new Date(y,m-1,k+1))};
async function calDlg(x){const n=cur;let cl;open("Agendar en Google Calendar",h("p",{},"Cargando tus calendarios…"));const me=turn;try{cl=await calendars()}catch(e){if(turn===me&&dlg.open)open("Agendar en Google Calendar",h("p",{},errM(e,"Google Calendar")),cancel("Cerrar"));return}if(!dlg.open||turn!==me)return;
  const t=h("input",{id:"ct",value:x?.t||n.title,required:true}),d=h("input",{id:"cd",type:"date",value:x?.d||ymd(),required:true}),a=h("input",{id:"ca",type:"time",value:x?.a||""}),b=h("input",{id:"cb",type:"time",value:x?.b||(x?.a?plus1(x.a):"")}),c=opt(cl,ls.get("cal",cl[0]?.[0]),"cc"),msg=h("p",{role:"status",style:"margin:0"}),ok=h("button",{className:"pri"},"Crear evento");
  a.onchange=()=>{if(a.value&&(!b.value||b.value<=a.value))b.value=plus1(a.value)};
  open("Agendar en Google Calendar",h("form",{onsubmit:async e=>{e.preventDefault();if(!t.value.trim()||!isD(d.value))return;const all=!a.value;if(!all&&(!b.value||b.value<=a.value)){msg.textContent="La hora de fin debe ser posterior a la de inicio.";return}
    if(ok.disabled)return;ok.disabled=true;const me2=turn;msg.textContent="Creando el evento…";try{await call("Google Calendar","create_event",{summary:t.value.trim(),calendarId:c.value,startTime:d.value+(all?"T00:00:00":`T${a.value}:00`),endTime:all?nextD(d.value)+"T00:00:00":d.value+`T${b.value}:00`,...(all?{allDay:true}:{}),description:`Nota de DELTA: ${(n.title||"Sin título").replace(/&/g,"&amp;").replace(/</g,"&lt;")}${n.notion?.url?"\n"+n.notion.url:""}`});
      ls.set("cal",c.value);if(x){n.sent=[...n.sent,sentKey("e",x.t,x.d)];touchNote(n,"sent")}if(turn===me2)shut();panel();toast("Evento creado en Google Calendar.");if(ls.get("agenda"))agenda(true)}catch(er){msg.textContent=errM(er,"Google Calendar");ok.disabled=false}}},
  lab("Evento",t),h("div",{className:"two"},lab("Día",d),lab("Empieza",a),lab("Termina",b)),h("p",{className:"mut sm",style:"margin:0"},"Sin hora de inicio queda como evento de todo el día."),lab("Calendario",c),msg,h("div",{className:"row"},ok,cancel())))}
async function agenda(fresh){const el=$("agenda");if(!mcp){el.replaceChildren(h("p",{className:"mut sm",style:"margin:0"},"Aquí verás tu agenda cuando abras DELTA desde claude.ai."));return}
  if(!ls.get("agenda")&&!fresh){el.replaceChildren(h("p",{className:"mut",style:"margin:0 0 10px"},"Mira tus reuniones y abre una nota para cada una."),h("button",{className:"sec",onclick:()=>agenda(true)},"Mostrar mi calendario"));return}
  if(!el.querySelector(".ev"))el.replaceChildren(h("p",{className:"mut sm"},"Cargando…"));
  try{const l=await calendars(),e=new Date();e.setDate(e.getDate()+7);const o=fresh?{cache:{refresh:true}}:{};const rs=await Promise.allSettled(l.map(([id])=>call("Google Calendar","list_events",{calendarId:id,startTime:ymd()+"T00:00:00",endTime:ymd(e)+"T00:00:00",pageSize:25,orderBy:"startTime"},o)));if(rs.length&&rs.every(r=>r.status==="rejected"))throw rs[0].reason;ls.set("agenda",true);
    const seen=new Set(),now=Date.now(),ev=rs.flatMap(r=>r.value?.events||[]).map(v=>({id:String(v.id),t:String(v.summary||"Sin título"),all:!v.start?.dateTime,at:v.start?.dateTime?new Date(v.start.dateTime):new Date((v.start?.date||ymd())+"T00:00:00"),end:new Date(v.end?.dateTime||(v.end?.date||ymd())+"T00:00:00")})).filter(v=>+v.end>now&&!seen.has(v.id)&&seen.add(v.id)).sort((a,b)=>a.at-b.at),bad=rs.filter(r=>r.status==="rejected").length;
    el.replaceChildren(...ev.slice(0,15).map(v=>{const nt=[...notes.values()].find(n=>n.event?.id===v.id&&!n.trash);return h("div",{className:"ev"},h("b",{},v.t),h("span",{className:"mut sm"},v.at.toLocaleDateString("es-CO",{weekday:"short",day:"numeric",month:"short"})+(v.all?"":", "+v.at.toLocaleTimeString("es-CO",{hour:"numeric",minute:"2-digit"}))),h("div",{},h("button",{onclick:()=>nt?openNote(nt.id):create({title:v.t.slice(0,200),tipo:"Reunión",event:{id:v.id}})},nt?"Abrir nota":"Tomar nota")))}),
    !ev.length?h("p",{className:"mut"},"No tienes eventos en los próximos 7 días."):"",bad?h("p",{className:"mut sm"},`No se pudo leer ${bad} ${bad===1?"calendario":"calendarios"}.`):"",h("button",{className:"sec",onclick:()=>agenda(true)},"Actualizar"))
  }catch(e){el.replaceChildren(h("p",{style:"margin:0 0 10px"},errM(e,"Google Calendar").replace("Revisa allá si quedó guardado antes de repetir.","")),h("button",{className:"sec",onclick:()=>agenda(true)},"Intentar de nuevo"))}}

