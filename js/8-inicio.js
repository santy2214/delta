"use strict";
/* DELTA. Arranque. Los archivos comparten ámbito y se cargan en orden. */

/* ---------- ícono de la app instalada en el computador ---------- */
async function dockIcon(d){if(!d?.app?.dock)return;try{const im=$("mark");await im.decode();const c=h("canvas",{width:512,height:512});c.getContext("2d").drawImage(im,20,20,472,472);await d.app.dock.setIcon(c.toDataURL("image/png"))}catch(e){console.warn("ícono",e)}}

/* ---------- arranque ---------- */
addEventListener("online",()=>{flush();if(ls.get("okSync"))autoSync()});document.addEventListener("visibilitychange",()=>{if(document.hidden){guardaPos();clearTimeout(fT);flush();autoSync(true)}else if(cur){for(const p of plist())p.bmDirty=true;render()}});
async function start(st){
  st=st||{};drawLib();agenda();
  for(const k of (await idb.keys())||[])if(String(k).startsWith("c:")){const o=await idb.get(k);if(o){const b=bookIn(String(k).slice(2),o);b.dirty=true;b.loc=nid();books.set(b.id,b)}}else if(String(k).startsWith("t:")){const o=await idb.get(k),id=String(k).slice(2);if(o)plant.set(id,plantIn(id,o))}else if(String(k).startsWith("n:")){const o=await idb.get(k);if(!o)continue;const id=String(k).slice(2);if(!notes.has(id)){const n=noteIn(id,o.note);n.isNew=o.isNew;n.patch=new Set(o.patch);notes.set(id,n)}}
  drawLib();const want=st.note||null;const U0=n=>claude.use(n).catch(()=>null);const has=!!window.claude?.use;
  if(has){U0("sample").then(s=>{sample=s;if(cur)panel()});U0("mcp").then(m=>{mcp=m;agenda();syncUI();if(gotRemote&&ls.get("okSync"))autoSync()});U0("downloads").then(d=>dl=d);U0("assets").then(a=>{assets=a;$("pdfb").hidden=!a;if(cur)tools()});U0("dictation").then(d=>{if(d)conDictado(d)});U0("desktop").then(dockIcon);
    slow=setTimeout(()=>{if(!gotRemote&&!localOnly)$("libmsg").textContent="Tarda más de lo normal en responder. Puedes escribir: se guarda aquí y se sube después."},10000);
    const[d,u]=await Promise.all([U0("db"),U0("user")]);uid=u?await u.id().catch(()=>null):null;db=d}
  if(!db||!uid){localOnly=true;assets=archivosLocal;$("pdfb").hidden=false;for(const k of(await idb.keys())||[])if(String(k).startsWith("x:")){const t=await idb.get(k);if(typeof t==="string")TXP.set(String(k).slice(2),t)}dl=dl||{async save({filename,data}){const a=h("a",{href:URL.createObjectURL(data),download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast("Guardado en Descargas.")}};clearTimeout(slow);drawLib();if(want&&notes.has(want))openNote(want);await retomaFoco();if(!FOCO)recibidos();return}
  colN=db.collection("data/users/"+uid);colP=db.collection("data/users/"+uid+"/lists/pages");colL=db.collection("data/users/"+uid+"/lists/locks");
  for(const k of (await idb.keys())||[])if(String(k).startsWith("p:")){const o=await idb.get(k);if(o)await loadPage(String(k).slice(2),o.note,false)}
  if(cur)for(const i of cur.pages)loadPage(i,cur.id,true);
  let first=true;colN.onSnapshot(s=>{onNotes(s);if(first&&want&&!cur&&notes.has(want)){first=false;openNote(want)}},()=>{clearTimeout(slow);$("libmsg").textContent="Se perdió la conexión con tus notas. Recarga la página; lo último que escribiste sigue guardado aquí."})}
$("pdfb").onclick=()=>pdfIn.click();setTimeout(semRevisa,9000);setTimeout(purgaPags,20000);semUI();
window.claude?.hot?.snapshot(()=>({note:cur?.id||null}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
