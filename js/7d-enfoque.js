"use strict";
/* DELTA. Enfoque: Hoy (máximo 3), bloque de enfoque y balance semanal por área.
   Todo sale de Pendientes y queda en este dispositivo; entra en el respaldo. */
const MAXHOY=3,TOPE=3;
const HOY=h("section",{id:"hoy"}),BAL=h("section",{id:"bal"});$("shelfbox").before(HOY);PEND.after(BAL);
let hoy=ls.get("hoy",{d:"",t:[],ayer:[]}),apl=ls.get("apl",{}),fch=ls.get("fch",{}),bloques=ls.get("bloques",[]),metas=ls.get("metas",{}),extras=ls.get("extras",[]);
const sv=(k,v)=>ls.set(k,v),svHoy=()=>{sv("hoy",hoy);sv("apl",apl);sv("fch",fch)};

/* ---------- una sola lista con lo escrito a mano y a teclado ---------- */
const clave=z=>z.k==="t"?"t:"+z.x.id:"m:"+claveF(z.x);
/* las filas a mano se reconocen por su letra: si la fila se borra y se reescribe, es otra tarea */
const suelta=()=>ls.get("suelta",{});
const esSuelta=x=>{const s=suelta()["m:"+claveF(x)];return!!s&&x.t.some(q=>s.includes(q.id))};
function tareas(){const T=pLista.map(x=>({k:"t",x,done:!!x.done,b:books.get(x.nb)&&!books.get(x.nb).hidden?books.get(x.nb):live()[0],txt:x.t})),
  M=pData.filter(x=>!esSuelta(x)).map(x=>({k:"m",x,done:x.hecho,b:x.b,txt:textoF(x)}));
  return new Map([...T,...M].map(z=>[z.key=clave(z),z]))}
const nombre=z=>z.txt||`Fila ${z.x.i+1} de «${z.x.n.title||"Sin título"}»`;
const cara=z=>z.txt?h("span",{},z.txt):h("span",{"aria-label":nombre(z)},pendCaja(z.x));
async function marca(z){if(z.k==="t"){z.x.done=!z.x.done;guardaL()}else await pendMarca(z.x)}
const punto=b=>h("i",{className:"pto",style:"background:"+(COL[b?.color]||COL.indigo)});
const listo=()=>pSig!==null;

/* ---------- Hoy ---------- */
/* al cambiar el día, lo que quedó sin hacer cuenta como aplazado una vez, aunque hayan pasado varios días */
function giraDia(T){const d=ymd();if(hoy.d===d)return;const q=hoy.t.filter(k=>T.has(k)&&!T.get(k).done);for(const k of q)apl[k]=(apl[k]||0)+1;
  const ay=[...new Set([...(hoy.ayer||[]),...q])].filter(k=>T.has(k)&&!T.get(k).done);hoy={d,t:[],ayer:ay};
  for(const o of[apl,fch])for(const k in o)if(!T.has(k)||T.get(k).done)delete o[k];svHoy()}
const futura=k=>fch[k]&&fch[k]>ymd();
function pon(k){if(hoy.t.includes(k))return true;if(hoy.t.length>=MAXHOY){toast("Ya elegiste 3. Quita una si esta importa más.");return false}if((apl[k]||0)>=TOPE){decide(k);return false}
  hoy.t.push(k);hoy.ayer=hoy.ayer.filter(x=>x!==k);delete fch[k];svHoy();hoyUI();return true}
function saca(k){hoy.t=hoy.t.filter(x=>x!==k);svHoy();hoyUI()}
function hoyUI(){HOY.hidden=!!view;if(view||!listo())return;const T=tareas();giraDia(T);hoy.t=hoy.t.filter(k=>T.has(k));hoy.ayer=hoy.ayer.filter(k=>T.has(k)&&!T.get(k).done&&!hoy.t.includes(k)&&!futura(k));
  const L=hoy.t.map(k=>T.get(k)),hechas=L.filter(z=>z.done).length,ab=L.filter(z=>!z.done),pr=ab[0];
  const venc=[...T.values()].filter(z=>!z.done&&fch[z.key]&&fch[z.key]<=ymd()&&!hoy.t.includes(z.key)&&!hoy.ayer.includes(z.key)),sug=[...hoy.ayer.map(k=>T.get(k)),...venc];
  const kids=[h("div",{className:"ph"},h("h2",{},"Hoy"),h("span",{className:"mut sm"},new Date().toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long"})+(L.length?` · ${hechas} de ${L.length}`:"")))];
  for(const z of L)kids.push(h("div",{className:"ht"+(z.done?" done":"")},h("button",{className:"pk",type:"button","aria-pressed":String(z.done),"aria-label":(z.done?"Marcar como pendiente: ":"Marcar como hecha: ")+nombre(z),onclick:()=>marca(z)},h("span",{},z.done?"✓":"")),
    h("div",{className:"tx"},cara(z),h("small",{className:"mut"},punto(z.b),z.b?.name||"")),
    !z.done&&h("button",{className:z===pr?"sec tin":"sec",type:"button",onclick:()=>bloqueDlg(z.key)},"Enfocar"),!z.done&&h("button",{className:"qx",type:"button","aria-label":"Sacar de hoy: "+nombre(z),onclick:()=>saca(z.key)},ico("M6 6l12 12M18 6L6 18"))));
  if(L.length<MAXHOY)kids.push(h("button",{className:"sec",id:"hoyel",type:"button",onclick:elegir},L.length?`Elegir otra (${MAXHOY-L.length} ${MAXHOY-L.length===1?"cupo":"cupos"})`:"Elegir mis 3 de hoy"));
  else if(!ab.length)kids.push(h("p",{className:"mut",style:"margin:6px 0 0"},"Cumpliste las 3. Lo demás puede esperar a mañana."));
  if(sug.length)kids.push(h("h3",{},"Quedaron de antes"),...sug.slice(0,6).map(z=>{const n=apl[z.key]||0;return h("div",{className:"ht"},h("div",{className:"tx"},cara(z),h("small",{className:"mut"},punto(z.b),`${z.b?.name||""}${fch[z.key]?" · para hoy":n?` · aplazada ${n} ${n===1?"vez":"veces"}`:""}`)),
    n>=TOPE?h("button",{className:"sec",type:"button",onclick:()=>decide(z.key)},"Decidir"):h("button",{className:"sec",type:"button",onclick:()=>pon(z.key)},"Hacer hoy"),h("button",{className:"qx",type:"button","aria-label":"Dejar en Pendientes: "+nombre(z),onclick:()=>{hoy.ayer=hoy.ayer.filter(x=>x!==z.key);delete fch[z.key];svHoy();hoyUI()}},ico("M6 6l12 12M18 6L6 18")))}));
  HOY.replaceChildren(...kids)}
function elegir(){const inp=h("input",{id:"hnew",placeholder:"Nueva tarea para hoy",maxLength:200,"aria-label":"Nueva tarea para hoy",style:"flex:1;min-width:160px"}),nb=opt(live().map(b=>[b.id,b.name]),pNb||ls.get("nb"),"hnb"),lista=h("div",{className:"hl"});
  const add=()=>{const t=inp.value.trim();if(!t)return;if(hoy.t.length>=MAXHOY){toast("Ya elegiste 3.");return}const x={id:nid(),t,nb:nb.value,done:false,c:Date.now()};pLista.push(x);guardaL();pon("t:"+x.id);inp.value="";show()};
  inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();add()}};
  const show=()=>{const T=[...tareas().values()].filter(z=>!z.done),k=hoy.t.filter(x=>T.some(z=>z.key===x)).length;$("hcu").textContent=hoy.t.length>=MAXHOY?"Ya tienes tus 3.":`Quedan ${MAXHOY-hoy.t.length} de ${MAXHOY}. ¿Cuáles harían que hoy valiera la pena?`;
    const g=[];for(const b of live()){const l=T.filter(z=>z.b?.id===b.id).sort((a,c)=>(futura(a.key)?1:0)-(futura(c.key)?1:0));if(!l.length)continue;g.push(h("div",{className:"pb"},punto(b),b.name));for(const z of l){const si=hoy.t.includes(z.key),n=apl[z.key]||0;g.push(h("button",{className:"hf",type:"button","aria-pressed":String(si),onclick:()=>{if(si)saca(z.key);else if(n>=TOPE)return decide(z.key);else pon(z.key);show()}},cara(z),(futura(z.key)||n>0)&&h("small",{className:"mut"},futura(z.key)?"para el "+fechaL(fch[z.key]):`aplazada ${n} ${n===1?"vez":"veces"}`)))}}
    lista.replaceChildren(...(g.length?g:[h("p",{className:"mut",style:"margin:0"},"No tienes pendientes. Escribe la primera arriba.")]))};
  open("Tus 3 de hoy",h("div",{style:"display:grid;gap:14px"},h("p",{id:"hcu",className:"mut",style:"margin:0"}),h("div",{className:"row wrap"},inp,nb,h("button",{className:"sec",type:"button",onclick:add},"Agregar")),lista,h("div",{className:"row"},h("button",{className:"pri",type:"button",onclick:shut},"Listo"))));show()}
/* tres aplazamientos: seguir moviéndola ya no es una opción */
function decide(k){const z=tareas().get(k);if(!z)return;const m=addD(1),f=h("input",{type:"date",id:"dfe",min:m,value:m,"aria-label":"Fecha"}),p=h("input",{id:"dpa",maxLength:200,placeholder:"Lo primero que harías, en 10 minutos","aria-label":"Primer paso"});
  const fin=t=>{delete apl[k];hoy.ayer=hoy.ayer.filter(x=>x!==k);hoy.t=hoy.t.filter(x=>x!==k);svHoy();shut();pendUI();toast(t)};
  open("La has aplazado 3 veces",h("div",{style:"display:grid;gap:16px"},h("div",{className:"tx"},cara(z)),h("p",{className:"mut",style:"margin:0"},"Elige una salida."),
    h("form",{className:"dz",onsubmit:e=>{e.preventDefault();const t=p.value.trim();if(!t){p.focus();return}const x={id:nid(),t,nb:z.b.id,done:false,c:Date.now()};pLista.push(x);ls.set("pendLista",pLista);fin("Agregué el primer paso. La tarea grande sigue en Pendientes.");pon("t:"+x.id)}},lab("Achicarla",p),h("button",{className:"sec"},"Hacer solo eso")),
    h("form",{className:"dz",onsubmit:e=>{e.preventDefault();if(!isD(f.value)||f.value<m)return;fch[k]=f.value;fin("Te la muestro el "+fechaL(f.value)+".")}},lab("Ponerle fecha",f),h("button",{className:"sec"},"Guardar fecha")),
    h("div",{className:"row wrap"},h("button",{className:"dan",type:"button",onclick:()=>{if(z.k==="t")pLista=pLista.filter(x=>x!==z.x);else{const s=suelta();s[k]=z.x.t.map(q=>q.id);ls.set("suelta",s)}ls.set("pendLista",pLista);fin("Fuera de la lista. Decir no también cuenta.")}},"Soltarla"),cancel("Ahora no"))))}

/* ---------- bloque de enfoque ---------- */
let FOCO=null,fT_=0,wl=null,snd=null;
const mmss=s=>{s=Math.max(0,Math.ceil(s));return`${Math.floor(s/60)}:${pad2(s%60)}`};
const FB=h("div",{id:"fbar",hidden:true}),FS=h("div",{id:"fsolo",hidden:true,role:"dialog","aria-label":"Bloque de enfoque"});$("tools").before(FB);document.body.append(FS);
function bloqueDlg(k){const z=tareas().get(k);if(!z)return;let m=ls.get("fmin",25),modo=ls.get("fmodo","hoja");
  const seg=(op,v,set)=>{const g=h("div",{className:"segs",style:`grid-template-columns:repeat(${op.length},minmax(0,1fr))`});const p=()=>g.replaceChildren(...op.map(([id,t])=>h("button",{type:"button","aria-pressed":String(id===v()),onclick:()=>{set(id);p()}},t)));p();return g};
  open("Bloque de enfoque",h("div",{style:"display:grid;gap:14px"},h("div",{className:"tx"},cara(z),h("small",{className:"mut"},punto(z.b),z.b?.name||"")),
    h("fieldset",{},h("legend",{},"Cuánto tiempo"),seg([[10,"10 min"],[25,"25 min"],[50,"50 min"]],()=>m,x=>m=x)),
    h("fieldset",{},h("legend",{},"Dónde vas a trabajar"),seg([["hoja","En esta tablet"],["solo","En otro lado"]],()=>modo,x=>modo=x)),
    h("p",{className:"mut sm",style:"margin:0"},"Durante el bloque desaparecen el inicio y los menús. Deja el teléfono en otro cuarto."),
    h("div",{className:"row"},h("button",{className:"pri",type:"button",onclick:()=>{ls.set("fmin",m);ls.set("fmodo",modo);shut();empieza(z,m,modo)}},"Empezar"),cancel())))}
async function empieza(z,m,modo){try{snd=snd||new(window.AudioContext||window.webkitAudioContext)();snd.resume?.()}catch{}
  const mapa=ls.get("fnota",{});let nota=null;if(modo==="hoja"){nota=z.k==="m"?z.x.n.id:mapa[z.key];const n=notes.get(nota);if(!n||n.trash){create({title:z.txt.slice(0,200),nb:z.b.id});nota=cur?.id;mapa[z.key]=nota;ls.set("fnota",Object.fromEntries(Object.entries(mapa).slice(-200)))}else await openNote(nota)}
  FOCO={key:z.key,txt:nombre(z),nb:z.b.id,ini:Date.now(),m,modo,nota,sal:0};ls.set("foco",FOCO);focoOn()}
function focoOn(){const f=FOCO,q=h("b",{className:"ft"}),bot=[h("button",{className:"sec",type:"button",onclick:anota},"Anotar y seguir"),h("button",{className:"sec",type:"button",onclick:()=>finFoco(false)},"Terminar"),h("button",{className:"red solb",type:"button",title:"Modo sol","aria-label":"Modo sol","aria-pressed":String(SOL)},ico("M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"))];
  document.documentElement.classList.add("foco");const solo=f.modo==="solo"||!cur;FB.hidden=solo;FS.hidden=!solo;
  if(solo)FS.replaceChildren(h("p",{className:"mut"},books.get(f.nb)?.name||""),h("h2",{},f.txt),q,h("div",{className:"row wrap"},...bot));else FB.replaceChildren(q,h("span",{className:"g"},f.txt),...bot);
  const tic=()=>{const r=f.ini+f.m*6e4-Date.now();q.textContent=mmss(r/1e3);if(r<=0)finFoco(true)};clearInterval(fT_);fT_=setInterval(tic,500);tic();despierta()}
async function despierta(){try{if(FOCO&&!document.hidden&&(!wl||wl.released))wl=await navigator.wakeLock?.request("screen")}catch{}}
document.addEventListener("visibilitychange",()=>{if(FOCO){if(document.hidden){if(FOCO.modo==="hoja"&&!FOCO.fin){FOCO.sal++;ls.set("foco",FOCO)}}else despierta()}else if(!document.hidden&&listo()&&hoy.d!==ymd())hoyUI()});
function anota(){const i=h("input",{id:"fan",maxLength:200,placeholder:"Sácalo de la cabeza","aria-label":"Idea"});open("Anotar y seguir",h("form",{style:"display:grid;gap:14px",onsubmit:e=>{e.preventDefault();const t=i.value.trim();if(t){pLista.push({id:nid(),t,nb:FOCO?.nb||live()[0].id,done:false,c:Date.now()});guardaL()}shut();if(t)toast("Anotado en Pendientes. Sigue.",1800)}},i,h("div",{className:"row"},h("button",{className:"pri"},"Guardar y seguir"),cancel("Volver"))));i.focus()}
function suena(){try{navigator.vibrate?.([120,80,120])}catch{}try{const t=snd.currentTime;[0,.28].forEach((d,i)=>{const o=snd.createOscillator(),g=snd.createGain();o.frequency.value=i?880:660;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.18,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.5);o.connect(g).connect(snd.destination);o.start(t+d);o.stop(t+d+.55)})}catch{}}
function finFoco(solo_){const f=FOCO;if(!f||f.fin)return;f.fin=true;clearInterval(fT_);if(solo_)suena();const real=Math.min(f.m,Math.round((Date.now()-f.ini)/6e4));
  const cierra=(m,fin)=>{if(!FOCO)return;FOCO=null;ls.set("foco",null);try{wl?.release()}catch{}wl=null;document.documentElement.classList.remove("foco");FB.hidden=FS.hidden=true;if(m>0)registra({nb:f.nb,m,k:f.key,t:f.txt,fin,sal:f.sal});const z=tareas().get(f.key);if(cur)closeNote();go(null);if(fin&&z&&!z.done)marca(z);else hoyUI();balUI();if(m>0)toast(`${dur(m)} para ${nomArea(f.nb)}.`)};
  let ya=false;const n=h("input",{type:"number",id:"fmi",min:0,max:240,value:real,inputMode:"numeric"}),val=()=>Math.max(0,Math.min(240,Math.round(+n.value||0))),fin=x=>{ya=true;const m=val();shut();cierra(m,x)};
  open(solo_?"Se acabó el tiempo":"Terminar el bloque",h("div",{style:"display:grid;gap:14px"},h("p",{style:"margin:0"},f.txt),lab("Minutos que sí trabajaste",n),f.sal>0&&h("p",{className:"mut sm",style:"margin:0"},`Saliste de DELTA ${f.sal} ${f.sal===1?"vez":"veces"} durante el bloque.`),
    h("div",{className:"row wrap"},h("button",{className:"pri",type:"button",onclick:()=>fin(true)},"Tarea terminada"),h("button",{className:"sec",type:"button",onclick:()=>fin(false)},"Avancé, falta"),!solo_&&h("button",{type:"button",onclick:()=>{ya=true;f.fin=false;shut();focoOn()}},"Seguir"))));
  /* cerrar la ventana sin responder no pierde el tiempo trabajado */
  dlg.addEventListener("close",()=>{if(!ya)cierra(val(),false)},{once:true})}
/* si la app se cerró en medio del bloque, lo retoma o pregunta cuánto contó */
async function retomaFoco(){const f=ls.get("foco",null);if(!f||!f.ini)return;FOCO={...f,fin:false};if(f.modo==="hoja"&&notes.has(f.nota)&&!notes.get(f.nota).trash)await openNote(f.nota);focoOn()}

/* ---------- balance por área ---------- */
const dur=m=>{m=Math.round(m);const a=Math.floor(m/60),b=m%60;return a?`${a} h${b?" "+b+" min":""}`:`${b} min`};
const areas=()=>[...live().map(b=>({id:b.id,n:b.name,c:COL[b.color]||COL.indigo})),...extras.map((x,i)=>({id:x.id,n:x.n,c:Object.values(COL)[(i*5+3)%12],x}))];
const nomArea=id=>areas().find(a=>a.id===id)?.n||"otra área";
function registra(o){bloques.push({id:nid(),d:ymd(),...o});if(bloques.length>3000)bloques=bloques.slice(-3000);sv("bloques",bloques)}
function semana(){const a=ymd(mon()),o={};for(const b of bloques)if(b.d>=a&&b.d<=ymd())o[b.nb]=(o[b.nb]||0)+b.m;return o}
/* esperado a esta altura: el mínimo repartido en los 7 días, contando los que ya pasaron completos */
/* la semana en que defines los mínimos no se juzga: empezarías debiendo días que no contaban */
const arranca=()=>ls.get("metaIni","")>=ymd(mon());
function estado(id,S=semana(),dia=(new Date().getDay()+6)%7){const M=(metas[id]||0)*60,h_=S[id]||0;return{M,h:h_,falta:Math.max(0,M-h_),e:!M?"":h_>=M?"Cumplida":arranca()?"Arrancando":h_+.5>=M*dia/7?"Al día":"Atrasada"}}
function balUI(){BAL.hidden=!!view;if(view)return;const S=semana(),A=areas().map(a=>({...a,...estado(a.id,S)})).filter(a=>a.M||a.h),tot=Object.values(metas).reduce((p,c)=>p+(+c||0),0);
  const cab=h("div",{className:"ph"},h("h2",{},"Balance de la semana"),A.length>0&&h("button",{className:"sec",type:"button",onclick:metasDlg},"Mínimos"));
  if(!A.length){BAL.replaceChildren(cab,h("p",{className:"mut",style:"margin:0 0 12px"},"Define cuántas horas mínimas merece cada área de tu vida por semana. DELTA te dice cuál estás descuidando."),h("button",{className:"sec",type:"button",onclick:metasDlg},"Definir mínimos"));return}
  A.sort((a,b)=>(b.M?b.falta/b.M:-1)-(a.M?a.falta/a.M:-1));const at=A.find(a=>a.e==="Atrasada");
  BAL.replaceChildren(cab,h("p",{className:"mut",style:"margin:0 0 10px"},at?`Lo más descuidado: ${at.n}. Le faltan ${dur(at.falta)} esta semana.`:A.some(a=>a.M)?arranca()?"Semana de arranque. La cuenta en firme empieza el lunes.":"Ninguna área está atrasada.":"Aún no has definido mínimos."),
    ...A.map(a=>h("div",{className:"ba"},h("div",{className:"bn"},h("i",{className:"pto",style:"background:"+a.c}),h("b",{},a.n),h("span",{className:"mut sm"},a.M?`${dur(a.h)} de ${dur(a.M)} · ${a.e}`:dur(a.h))),a.M?h("div",{className:"bb",role:"img","aria-label":`${Math.min(100,Math.round(a.h/a.M*100))} %`},h("i",{style:`width:${Math.min(100,a.h/a.M*100)}%;background:${a.c}`})):null,h("button",{className:"qx",type:"button","aria-label":"Anotar tiempo en "+a.n,onclick:()=>tiempoDlg(a.id)},ico("M12 5v14M5 12h14")))),
    h("p",{className:"mut sm",hidden:!tot,style:"margin:12px 0 0"},`Te prometiste ${dur(tot*60)} por semana, cerca de ${dur(tot*60/7)} al día.`))}
function tiempoDlg(id){const m=h("input",{type:"number",id:"tmi",min:5,max:720,step:5,value:30,inputMode:"numeric",required:true}),d=h("input",{type:"date",id:"tda",value:ymd(),max:ymd(),min:ymd(mon()),required:true});
  const hoyL=bloques.filter(b=>b.nb===id&&b.d>=ymd(mon())).slice(-6).reverse(),L=h("div");L.replaceChildren(...hoyL.map(b=>h("div",{className:"row"},h("span",{className:"g sm"},`${fechaL(b.d)} · ${dur(b.m)}${b.t?" · "+b.t:""}`),h("button",{className:"dan",type:"button",onclick:()=>{bloques=bloques.filter(x=>x.id!==b.id);sv("bloques",bloques);balUI();tiempoDlg(id)}},"Quitar"))));
  open("Anotar tiempo: "+nomArea(id),h("form",{style:"display:grid;gap:14px",onsubmit:e=>{e.preventDefault();const v=Math.round(+m.value);if(!(v>0)||!isD(d.value)||d.value>ymd())return;registra({nb:id,m:Math.min(720,v)});bloques.at(-1).d=d.value;sv("bloques",bloques);shut();balUI()}},h("div",{className:"two"},lab("Minutos",m),lab("Día",d)),L,h("div",{className:"row"},h("button",{className:"pri"},"Guardar"),cancel())))}
function metasDlg(){const L=h("div",{className:"ml"}),v={...metas},T=h("p",{className:"mut",role:"status",style:"margin:0"}),nw=h("input",{id:"mnu",maxLength:30,placeholder:"Otra área de tu vida","aria-label":"Otra área"});
  const suma=()=>{const t=Object.values(v).reduce((p,c)=>p+(+c||0),0);T.textContent=t?`Suman ${dur(t*60)} por semana, cerca de ${dur(t*60/7)} al día.${t>35?" Es mucho además del trabajo: baja las que no moverías por nada.":""}`:"Empieza con pocas horas. Un mínimo es lo que cumples hasta en una semana mala."};
  const mete=n=>{n=n.trim();if(!n||areas().some(a=>norm(a.n)===norm(n)))return;extras.push({id:"x-"+nid(),n:n.slice(0,30)});sv("extras",extras);nw.value="";show()};
  const show=()=>{L.replaceChildren(...areas().map(a=>h("div",{className:"row"},h("i",{className:"pto",style:"background:"+a.c}),h("span",{className:"g"},a.n),a.x&&h("button",{className:"qx",type:"button","aria-label":"Quitar "+a.n,onclick:()=>{extras=extras.filter(x=>x.id!==a.id);delete v[a.id];sv("extras",extras);show()}},ico("M6 6l12 12M18 6L6 18")),h("input",{type:"number",min:0,max:60,step:.5,value:v[a.id]||"",placeholder:"0",inputMode:"decimal","aria-label":"Horas por semana de "+a.n,oninput:e=>{const q=Math.max(0,Math.min(60,+e.target.value||0));q?v[a.id]=q:delete v[a.id];suma()}}),h("span",{className:"mut"},"h"))));
    const su=["Entrenamiento","Familia","Descanso"].filter(n=>!areas().some(a=>norm(a.n)===norm(n)));S.replaceChildren(...su.map(n=>h("button",{className:"sec",type:"button",onclick:()=>mete(n)},"+ "+n)));suma()};
  const S=h("div",{className:"row wrap"});nw.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();mete(nw.value)}};
  open("Mínimos por semana",h("div",{style:"display:grid;gap:14px"},L,S,h("div",{className:"row"},nw,h("button",{className:"sec",type:"button",onclick:()=>mete(nw.value)},"Agregar")),T,h("div",{className:"row"},h("button",{className:"pri",type:"button",onclick:()=>{metas=Object.fromEntries(Object.entries(v).filter(([k])=>areas().some(a=>a.id===k)));sv("metas",metas);if(!ls.get("metaIni",""))ls.set("metaIni",ymd());shut();balUI()}},"Guardar"),cancel())));show()}

/* al borrar un cuaderno, sus tareas van al que elegiste y su mínimo semanal deja de contar */
function mueveTareas(de,a){let n=0;for(const x of pLista)if(x.nb===de){x.nb=a;n++}if(n)ls.set("pendLista",pLista);if(pNb===de){pNb=a;ls.set("pendNb",a)}if(de in metas){delete metas[de];sv("metas",metas)}}
/* resumen de una línea para la revisión del domingo */
const balLinea=()=>{const S=semana(),A=areas().map(a=>({...a,...estado(a.id,S)})).filter(a=>a.M||a.h);return A.length?"Tu tiempo esta semana: "+A.map(a=>`${a.n} ${dur(a.h)}${a.M?" de "+dur(a.M):""}`).join(" · ")+".":""};

/* ---------- enganche con el resto ---------- */
const _pendUI=pendUI;pendUI=function(){_pendUI();hoyUI();balUI()};
const _drawLib3=drawLib;drawLib=function(){document.documentElement.classList.toggle("busca",!!query.trim());_drawLib3();hoyUI();balUI()};
