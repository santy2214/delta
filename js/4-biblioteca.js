"use strict";
/* DELTA. Biblioteca: cuadernos, notas y diálogos. Los archivos comparten ámbito y se cargan en orden. */

/* ---------- biblioteca: estantería y vista de cuaderno ---------- */
const thumbs=new Map();const io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const c=e.target,n=notes.get(c.dataset.n);if(!n)return;const p=n.pages[0]&&await loadPage(n.pages[0],n.id,false);await listas(p,n);
  if(c.isConnected){c.width=300;c.height=354;const g=c.getContext("2d");g.scale(.3,.3);drawPage(g,p,n);if(!p||p.loaded||p.isNew){thumbs.set(n.id,c);if(thumbs.size>150)thumbs.delete(thumbs.keys().next().value)}}if(!busy)evict()}));
const textOf=n=>n.pages.map(p=>n.conv[p]?.text||"").filter(Boolean).join("\n\n");
/* texto completo de la nota: letra leída, dictado y acta */
const notaTexto=(n,sinActa)=>[textOf(n),n.voz.trim()&&"## Dictado\n"+n.voz.trim(),!sinActa&&n.acta.trim()&&"## Acta\n"+n.acta.trim()].filter(Boolean).join("\n\n");
const impreso=n=>n.pages.map(p=>n.conv[p]?.imp||"").join(" ");
const okNotion=u=>/^https:\/\/([a-z0-9-]+\.)*notion\.(so|com|site)\//.test(u||"");
const fdate=t=>new Date(t).toLocaleDateString("es-CO",{day:"numeric",month:"short"});
const byDate=(a,b)=>b.updated-a.updated;
const shown=()=>{const q=norm(query);return[...notes.values()].filter(n=>!n.trash&&(!q||norm(n.title+" "+bookOf(n).name+" "+notaTexto(n)+" "+impreso(n)).includes(q))).sort(byDate)};
function logoEl(k){if(!k||!okLogo(k))return null;if(Object.hasOwn(SIM,k)){const s=ico(SIM[k][1]);s.setAttribute("class","i sim");return h("span",{className:"disc"},s)}return h("img",{src:MARCA[k]?.[1]||k,alt:"",draggable:false})}
const cover=(b,sub,f)=>paintNb(h(f?"button":"div",{className:"cua",onclick:f},b.logo&&h("span",{className:"logo","aria-hidden":"true"},logoEl(b.logo)),h("span",{className:"lbl"},h("b",{style:`font-size:${(k=>k>10?13:k>7?14.5:17)(Math.max(...(b.name||"Sin nombre").split(/\s+/).map(x=>x.length)))}px`},b.name||"Sin nombre"),h("span",{},sub))),b);
const count=k=>k===1?"1 nota":k+" notas";
function sheet(n,where){const b=bookOf(n);let c=thumbs.get(n.id);if(!c||c.dataset.u!==n.updated+n.tono+b.color){c=h("canvas",{"aria-hidden":"true"});c.dataset.n=n.id;c.dataset.u=n.updated+n.tono+b.color;io.observe(c)}
  return paintNb(h("div",{className:"cel"},h("button",{className:"note",onclick:()=>n.trash?trashDlg(n):openNote(n.id)},c,h("b",{},n.title||"Sin título"),h("span",{className:"mut sm"},[where&&b.name,fdate(n.updated),n.notion?.conf?"revisar en Notion":falta(n)&&autoOn()&&mcp&&!localOnly?"por guardar en Notion":n.notion&&"en Notion"].filter(Boolean).join(" · "))),!n.trash&&h("button",{className:"mn","aria-label":"Opciones de "+(n.title||"Sin título"),onclick:()=>notaDlg(n)},ico("M5 12h.01M12 12h.01M19 12h.01"))),b)}
const list=(l,where)=>[...l.slice(0,limit).map(n=>sheet(n,where)),...(l.length>limit?[h("button",{className:"sec",style:"grid-column:1/-1",onclick:()=>{limit+=60;drawLib()}},`Ver ${Math.min(60,l.length-limit)} más`)]:[])];
const empty=t=>h("div",{className:"empty"},h("p",{},t));
function drawLib(){
  syncUI();document.documentElement.classList.toggle("solo",localOnly);const bs=live(),ready=gotRemote||localOnly;$("cantos").replaceChildren(...bs.map(b=>h("i",{style:"background:"+(COL[b.color]||COL.indigo)})));
  const inB=view&&(view==="papelera"||books.get(view)&&!books.get(view).hidden);if(!inB)view=null;$("home").hidden=!!view;$("nbv").hidden=!view;
  if(view){const tr=view==="papelera",b=tr?{color:"carbon",cover:"liso"}:books.get(view);paintNb($("nbv"),b);$("nbname").textContent=tr?"Papelera":b.name;$("nblogo").replaceChildren(...[logoEl(b.logo)].filter(Boolean));$("nblogo").hidden=!b.logo;$("nbnew").hidden=$("nbedit").hidden=$("nbdel").hidden=tr;
    const l=[...notes.values()].filter(n=>tr?n.trash:!n.trash&&bookOf(n).id===b.id).sort(byDate);
    $("grid").replaceChildren(...(l.length?list(l):[empty(!ready?"Abriendo tus notas…":tr?"No hay nada aquí. Lo que borres se puede recuperar desde la papelera.":"Este cuaderno está en blanco. Toca Nueva nota para escribir la primera página.")]));return}
  $("libmsg").textContent=ready?"":"Abriendo tus cuadernos…";$("libmsg").hidden=ready;
  const l=shown(),q=!!query.trim(),N=new Map();for(const n of notes.values())if(!n.trash){const k=bookOf(n)?.id;N.set(k,(N.get(k)||0)+1)}
  $("shelfbox").hidden=q;$("shelf").replaceChildren(...bs.map(b=>cover(b,count(N.get(b.id)||0),()=>go(b.id))),h("button",{className:"mas",onclick:()=>bookDlg()},ico("M12 5v14M5 12h14"),"Nuevo cuaderno"));
  $("recrow").hidden=$("recent").hidden=!q;
  $("rech").textContent=q?`${count(l.length)} con «${query.trim()}»`:"Recientes";
  $("recent").replaceChildren(...(l.length?q?list(l,true):l.slice(0,6).map(n=>sheet(n,true)):ready?[empty(q?localOnly?"La búsqueda lee los títulos y lo que escribas en «Texto» dentro de cada nota.":"La búsqueda lee los títulos y el texto de las notas que ya convertiste.":"Abre un cuaderno o toca Nueva nota. El lápiz escribe y el dedo mueve la página.")]:[]))}
function go(v){view=v;limit=60;if(v&&v!=="papelera")ls.set("nb",v);drawLib();scrollTo(0,0)}
$("nbback").onclick=()=>go(null);$("trashb").onclick=()=>go("papelera");$("nbedit").onclick=()=>bookDlg(books.get(view));$("nbdel").onclick=()=>{const b=books.get(view);if(!b)return;if(live().length<2)toast("Necesitas al menos un cuaderno.");else delBook(b)};
let qT;$("q").oninput=e=>{query=e.target.value;limit=60;clearTimeout(qT);qT=setTimeout(drawLib,120)};

function bookDlg(b){const used=new Set(live().map(x=>x.color)),d=b?{...b}:{id:nid(),name:"",color:Object.keys(COL).find(c=>!used.has(c))||"uva",cover:"rayas",logo:"",area:"Personal",hidden:false,created:Date.now()};
  const box_=h("div"),nm=h("input",{id:"bn",value:d.name,maxLength:40,required:true,placeholder:"Inglés, Clientes, Recetas",oninput:e=>{d.name=e.target.value;show()}}),cs=h("div",{className:"pick"}),ps=h("div",{className:"pick pat"}),gs=h("div",{className:"pick lg"}),file=h("input",{type:"file",accept:"image/*",hidden:true,onchange:async()=>{const f=file.files[0];file.value="";if(!f)return;try{d.logo=await shrink(f);show()}catch{toast("No se pudo leer esa imagen. Prueba con un PNG, JPG o SVG.")}}});
  const show=()=>{box_.replaceChildren(cover(d,b?count([...notes.values()].filter(n=>!n.trash&&bookOf(n).id===b.id).length):"0 notas"));
    for(const x of cs.children)x.setAttribute("aria-pressed",String(x.dataset.k===d.color));for(const x of gs.children)x.setAttribute("aria-pressed",String(x.dataset.k===d.logo||x.dataset.k==="+"&&okImg(d.logo)));for(const x of ps.children){x.setAttribute("aria-pressed",String(x.dataset.k===d.cover));const v=css({...d,cover:x.dataset.k});for(const k in v)x.style.setProperty(k,v[k])}};
  const mk=(k,l,f,v)=>{const x=h("button",{type:"button",title:l,"aria-label":l,onclick:f});x.dataset.k=k;if(v)x.style.setProperty("--c",v);return x};
  cs.append(...Object.keys(COL).map(k=>mk(k,CNAME[k],()=>{d.color=k;show()},COL[k])));ps.append(...Object.keys(PAT).map(k=>mk(k,PAT[k][0],()=>{d.cover=k;show()})));
  const lk=(k,l,el,f)=>{const x=mk(k,l,f||(()=>{d.logo=k;show()}));x.append(el);return x};
  gs.append(lk("","Sin logo",ico("M5 5l14 14M12 3a9 9 0 100 18 9 9 0 000-18z")),...Object.keys(MARCA).map(k=>lk(k,MARCA[k][0],h("img",{src:MARCA[k][1],alt:""}))),...Object.keys(SIM).map(k=>lk(k,SIM[k][0],ico(SIM[k][1]))),lk("+","Subir una imagen",ico("M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"),()=>file.click()));
  const ar=opt(AREAS,d.area,"ba"),sy=h("input",{type:"checkbox",id:"bs",checked:d.sync!==false});
  open(b?"Editar cuaderno":"Nuevo cuaderno",h("form",{onsubmit:e=>{e.preventDefault();const name=d.name.trim();if(!name)return;const o=b||d,mv=b&&b.area!==ar.value;Object.assign(o,{name,color:d.color,cover:d.cover,logo:d.logo,area:ar.value,sync:sy.checked});touchBook(o);if(mv)for(const n of notes.values())if(bookOf(n).id===o.id&&n.area!==o.area){n.nb=o.id;n.area=o.area;touchNote(n,"nb","area")}shut();b?drawLib():go(o.id)}},
    h("div",{className:"ced"},box_,h("div",{style:"display:grid;gap:14px"},lab("Nombre",nm),h("fieldset",{},h("legend",{},"Color"),cs),h("fieldset",{},h("legend",{},"Tapa"),ps),h("fieldset",{},h("legend",{},"Logo"),gs,file),!localOnly&&lab("Área en Notion",ar),!localOnly&&h("label",{className:"row"},sy,"Guardar sus notas en Notion"))),
    h("div",{className:"row wrap"},h("button",{className:"pri"},b?"Guardar":"Crear cuaderno"),b&&live().length>1&&h("button",{type:"button",className:"dan",onclick:()=>delBook(b)},"Borrar cuaderno"),cancel())));show();if(!b)nm.focus()}
/* reduce la imagen a 240 px y la vuelve a codificar: descarta metadatos y cualquier código de un SVG */
async function shrink(f){if(f.size>20e6)throw 0;const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const w=im.naturalWidth||240,H_=im.naturalHeight||240;
  for(const m of[240,160,96]){const k=m/Math.max(w,H_),c=h("canvas",{width:Math.max(1,Math.round(w*k)),height:Math.max(1,Math.round(H_*k))}),g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(im,0,0,c.width,c.height);const x=c.toDataURL("image/webp",.9);if(okImg(x))return x}throw 0}finally{URL.revokeObjectURL(u)}}
function delBook(b){const mine_=[...notes.values()].filter(n=>bookOf(n).id===b.id),act_=mine_.filter(n=>!n.trash),to=opt(live().filter(x=>x.id!==b.id).map(x=>[x.id,x.name]),null,"bt");
  open(`¿Borrar «${b.name}»?`,h("form",{onsubmit:e=>{e.preventDefault();const t=books.get(to.value);for(const n of mine_)moveTo(n,t.id);b.hidden=true;touchBook(b);if(ls.get("nb")===b.id)ls.set("nb",t.id);shut();go(null);toast(act_.length?`Cuaderno borrado. Sus notas están en «${t.name}».`:"Cuaderno borrado.")}},
    h("p",{style:"margin:0"},act_.length?`Tiene ${count(act_.length)}. No se borran: pasan a otro cuaderno.`:"No tiene notas."),h("div",{hidden:!act_.length},lab("Mover notas a",to)),h("div",{className:"row"},h("button",{className:"dan"},"Borrar cuaderno"),cancel())))}

/* ---------- diálogos ---------- */
const dlg=$("dlg");
let turn=0;function open(t,...k){turn++;const av=dlg.contains(TO)&&!TO.hidden;document.body.append(TO);dlg.replaceChildren(h("h2",{},t),...k.flat().filter(Boolean));if(!dlg.open)dlg.showModal();if(av)dlg.append(TO)}
dlg.addEventListener("close",()=>document.body.append(TO));
const shut=()=>dlg.close();const cancel=(t="Cancelar")=>h("button",{type:"button",onclick:shut},t);
const lab=(t,i)=>h("label",{},t,i),opt=(l,v,id)=>h("select",{id},l.map(o=>Array.isArray(o)?h("option",{value:o[0],selected:o[0]===v},o[1]):h("option",{value:o,selected:o===v},o)));
function trashDlg(n){open(n.title||"Sin título",h("p",{},localOnly?"Está en la papelera. Si la borras para siempre no se puede recuperar.":"Está en la papelera. Si la borras para siempre no se puede recuperar; lo que ya enviaste a Notion no se toca."),h("div",{className:"row wrap"},h("button",{className:"pri",onclick:()=>{n.trash=false;touchNote(n,"trash");shut();drawLib()}},"Recuperar"),h("button",{className:"dan",onclick:async()=>{shut();const arch=[];const todas=[...n.pages,...n.bor.map(b=>b.id)];for(const p of todas)try{for(const s of(await loadPage(p,n.id,false)).strokes)if(s.a)arch.push(s.a)}catch{}if(colN)try{for(const p of todas)await colP.doc(p).delete();await colN.doc("n-"+n.id).delete()}catch{toast("No se pudo borrar. Intenta de nuevo.");return}n.gone=true;for(const p of todas){const x=pages.get(p);if(x)x.gone=true;pages.delete(p);idb.del("p:"+p)}idb.del("n:"+n.id);notes.delete(n.id);drawLib();limpiaArchivos([...new Set(arch)])}},"Borrar para siempre"),cancel()))}
function hojaDlg(pi){const n=cur,id=n.pages[pi];let all=n.pages.length===1;const box_=h("div",{className:"hojas"}),tn=h("div",{className:"pick"});
  const mini=k=>{const c=h("canvas",{width:200,height:283}),g=c.getContext("2d");g.scale(.2,.2);drawPage(g,null,{...n,paper:k,hojas:{},pages:[],created:0});return c};
  const show=()=>{const m=plantDe(hojaDe(n,id));bor.hidden=!m;box_.replaceChildren(...[...Object.keys(HOJA),...[...plant.keys()].map(t=>"t:"+t)].map(k=>h("button",{type:"button","aria-pressed":String(hojaDe(n,id)===k),onclick:()=>{if(all){n.paper=k;n.hojas={};for(const p of n.pages)n.hojas[p]=k;ls.set("paper",k)}else n.hojas={...n.hojas,[id]:k};done("paper","hojas")}},mini(k),plantDe(k)?.name||HOJA[k])));
    tn.replaceChildren(...Object.entries(TONO).map(([k,v])=>{const b=h("button",{type:"button",title:v[0],"aria-label":v[0],"aria-pressed":String(n.tono===k),onclick:()=>{n.tono=k;ls.set("tono",k);tools();done("tono")}});b.style.setProperty("--c",pal({tono:k}).bg);return b}))};
  const bor=h("button",{type:"button",className:"dan",hidden:true,onclick:()=>{const m=plantDe(hojaDe(n,id));if(m)plantBorra(m,()=>hojaDlg(pi))}},"Borrar esta plantilla"),pg=pages.get(id);
  const done=(...f)=>{touchNote(n,...f);for(const p of plist())p.bmDirty=true;render();show()};
  open("Diseño de la hoja",h("div",{style:"display:grid;gap:14px"},n.pages.length>1&&h("label",{className:"row"},h("input",{type:"checkbox",id:"hall",onchange:e=>{all=e.target.checked}}),"Aplicar a todas las páginas de la nota"),box_,h("fieldset",{},h("legend",{},"Color del papel"),tn),h("div",{className:"row wrap"},h("button",{className:"pri",onclick:shut},"Listo"),(colN||localOnly)&&pg?.strokes.some(s=>s.t!=="b")&&h("button",{type:"button",className:"sec",onclick:()=>plantDlg(n,pg)},"Guardar esta página como plantilla"),bor)));show()}
function plantDlg(n,p){const nm=h("input",{id:"ptn",required:true,maxLength:40,placeholder:"Visita a cliente"}),ok=h("button",{className:"pri"},"Guardar plantilla");
  open("Nueva plantilla",h("form",{onsubmit:async e=>{e.preventDefault();const name=nm.value.trim();if(!name)return;const k=hojaDe(n,p.id),m=plantDe(k),s=[...(m?m.items:[]),...p.strokes.filter(x=>x.t!=="b")].map(x=>enc(copyS(x,0,0))),id=nid(),d={kind:"plantilla",name,base:m?m.base:k,s,rev:nid()};if(JSON.stringify(s).length>200000){toast("Esta página tiene demasiados trazos para ser plantilla.");return}ok.disabled=true;try{if(colN)await colN.doc("t-"+id).set(d);else if(!await idb.put("t:"+id,d))throw 0}catch{ok.disabled=false;toast("No se pudo guardar la plantilla. Revisa tu conexión.");return}plant.set(id,plantIn(id,d));shut();toast(`Plantilla «${name}» guardada. Elígela en Diseño de la hoja.`,6000)}},h("p",{style:"margin:0"},"Lo que dibujaste queda impreso en la hoja: podrás escribir encima sin borrarlo."),lab("Nombre",nm),h("div",{className:"row"},ok,cancel())));nm.focus()}
function plantBorra(m,volver){open(`¿Borrar la plantilla «${m.name}»?`,h("p",{},"Las páginas que la usan conservan tu letra y vuelven a la hoja de rayas."),h("div",{className:"row"},h("button",{className:"dan",onclick:async()=>{try{colN?await colN.doc("t-"+m.id).delete():await idb.del("t:"+m.id)}catch{toast("No se pudo borrar. Intenta de nuevo.");return}plant.delete(m.id);for(const p of pages.values())p.bmDirty=true;thumbs.clear();render();volver()}},"Borrar plantilla"),h("button",{onclick:volver},"Cancelar")))}
const pagAct=()=>Math.max(0,Math.min(cur.pages.length-1,Math.floor((H/2-V.y)/V.s/(PH+GAP))));
$("where").onclick=()=>$("more").click();
function moveTo(n,id){const b=books.get(id);if(!b)return;n.nb=b.id;n.area=b.area;touchNote(n,"nb","area")}
$("more").onclick=()=>{const n=cur;const pi=pagAct();
  open("Opciones de la nota",h("form",{onsubmit:e=>e.preventDefault()},h("div",{className:"two"},lab("Cuaderno",Object.assign(opt(live().map(b=>[b.id,b.name]),bookOf(n).id),{onchange:e=>{moveTo(n,e.target.value);theme()}})),h("button",{type:"button",className:"sec",style:"align-self:end",onclick:()=>hojaDlg(pi)},"Cambiar hoja")),
  h("label",{className:"row"},h("input",{type:"checkbox",id:"fmo",checked:formasOn(),onchange:e=>ls.set("formas",e.target.checked)}),"Enderezar líneas y figuras al dejar quieto el lápiz"),
  dl&&h("div",{className:"row wrap"},h("button",{type:"button",className:"sec",onclick:()=>exp("pdf")},"Descargar PDF"),h("button",{type:"button",className:"sec",onclick:()=>exp("png",pi)},`Descargar página ${pi+1} en PNG`)),
  h("div",{className:"row wrap"},h("button",{type:"button",className:"sec",onclick:paginasDlg},"Páginas"),h("button",{type:"button",className:"dan",onclick:()=>{shut();quitarPags(n,[n.pages[pi]])}},`Borrar página ${pi+1}`),h("button",{type:"button",className:"dan",onclick:()=>{shut();aPapelera(n)}},"Mover nota a la papelera"),cancel("Cerrar"))))};

