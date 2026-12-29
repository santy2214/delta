"use strict";
/* DELTA. Editor: lápiz, herramientas y páginas. Los archivos comparten ámbito y se cargan en orden. */

/* ---------- entrada: lápiz, dedo, ratón ---------- */
const T={tool:"p",c:0,w:3,hc:0,finger:ls.get("finger",false)};Object.assign(T,ls.get("tool",{}));
let act=null,touches=new Map(),pinch=null,penAt=0,vel=0;
const at=(e,pi)=>{const r=stage.getBoundingClientRect(),x=(e.clientX-r.left-V.x)/V.s,y=(e.clientY-r.top-V.y)/V.s;const i=pi??Math.floor(y/(PH+GAP));return{i,x,y:y-top_(i)}};
const liveT=i=>gl.setTransform(D*V.s,0,0,D*V.s,D*V.x,D*(V.y+top_(i)*V.s));
const clearL=()=>{gl.setTransform(1,0,0,1,0,0);gl.clearRect(0,0,cl.width,cl.height)};
const size=p=>{let n=0;for(const s of p.strokes)n+=enc(s).length+3;return n};
cl.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});cl.addEventListener("contextmenu",e=>e.preventDefault());
cl.addEventListener("pointerdown",e=>{
  document.activeElement?.blur?.();const pen=e.pointerType==="pen",tch=e.pointerType==="touch";
  if(pen){penAt=Date.now();touches.clear();pinch=null}
  if(tch){if(act?.pen||Date.now()-penAt<500)return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size===2){if(act){act=null;clearL()}const[a,b]=[...touches.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1}}
    if(!T.finger||touches.size>1){try{cl.setPointerCapture(e.pointerId)}catch{}vel=0;return}}
  if(act&&(act.id===e.pointerId||pen)){act=null;clearL()}
  if(e.button===1||act||!cur)return;e.preventDefault();try{cl.setPointerCapture(e.pointerId)}catch{}
  const q=at(e),p=plist()[q.i];if(!p||q.x<0||q.x>PW||q.y>PH||q.y<0){sel=null;render();return}
  if(!p.loaded&&!p.isNew){toast("Esta página aún se está cargando.");return}
  let tool=T.tool;if(e.buttons&32||(pen&&e.buttons&2))tool="e";
  if(tool==="l"&&sel?.p===p&&unaFoto()){const m=marco(sel.s[0]),z=26/V.s;if(Math.abs(q.x-m[0]-m[2])<z&&Math.abs(q.y-m[1]-m[3])<z){act={id:e.pointerId,pen,k:"size",p,i:q.i,m,k_:1};return}}
  if(tool==="l"&&sel&&sel.p===p&&q.x>sel.b[0]&&q.x<sel.b[2]&&q.y>sel.b[1]&&q.y<sel.b[3]){act={id:e.pointerId,pen,k:"move",p,i:q.i,x:q.x,y:q.y,dx:0,dy:0};return}
  if(sel){sel=null;render()}
  if((tool==="p"||tool==="h")&&size(p)>FULL){toast("Esta página está llena. Agrega otra para seguir escribiendo.");return}
  act={id:e.pointerId,pen,k:tool,p,i:q.i,pts:[],pos:{x:e.clientX,y:e.clientY,t:e.timeStamp,largo:0}};
  if(tool==="p"||tool==="h")act.s={id:nid(),t:tool,c:tool==="h"?T.hc:T.c,w:tool==="h"?T.w*5+8:T.w,p:[]};
  if(tool==="e")act.del=[];feed(e);
});
function feed(e){const a=act;const q=at(e,a.i);if(a.pos)a.pos.largo=Math.max(a.pos.largo,Math.hypot(e.clientX-a.pos.x,e.clientY-a.pos.y));
  if(a.s){if(a.forma){if(a.forma.k==="linea"){a.s.p=recta(a.forma.a,[q.x,q.y]);pintaVivo(a)}return}
    const p=a.s.p,n=p.length;const w=presion(e,a,q);if(n&&Math.hypot(q.x-p[n-3],q.y-p[n-2])<.7){/* quieto pero apretando: el punto crece */if(w>p[n-1])p[n-1]=w;return}p.push(q.x,q.y,n?p[n-1]*.35+w*.65:w);vigila(a,q);liveT(a.i);const d=pd();
    if(a.s.t==="h"){clearL();liveT(a.i);stroke(gl,a.s,d)}else{gl.lineCap=gl.lineJoin="round";gl.strokeStyle=gl.fillStyle=col(a.s,d);const c=p.length/3;c>1?seg(gl,a.s,c-1):tail(gl,a.s)}}
  else if(a.k==="e"){const r=radio(),l=a.last||q;const hit=a.p.strokes.filter(s=>!s.a&&touchS(s,l,q,r));a.last=q;if(hit.length){const x=new Set(hit);a.p.strokes=a.p.strokes.filter(s=>!x.has(s));a.del.push(...hit);patch(a.p,hit);render()}clearL();liveT(a.i);gl.strokeStyle="#888";gl.lineWidth=1.5;gl.beginPath();gl.arc(q.x,q.y,r,0,7);gl.stroke()}
  else if(a.k==="l"){a.pts.push([q.x,q.y]);clearL();liveT(a.i);gl.strokeStyle=INK[1][pd()?1:0];gl.lineWidth=2/V.s;gl.setLineDash([7,6]);gl.beginPath();a.pts.forEach((p,i)=>i?gl.lineTo(...p):gl.moveTo(...p));gl.stroke();gl.setLineDash([])}
  else if(a.k==="size"){a.k_=Math.max(70/a.m[2],70/a.m[3],Math.min((PW*1.2)/a.m[2],Math.max((q.x-a.m[0])/a.m[2],(q.y-a.m[1])/a.m[3])));drawSel()}
  else if(a.k==="move"){a.dx=q.x-a.x;a.dy=q.y-a.y;drawSel()}}
const dseg=(px,py,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/l)):0;return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)};
function touchS(s,a,b,r){if(Math.max(a.x,b.x)+r<s.b[0]||Math.min(a.x,b.x)-r>s.b[2]||Math.max(a.y,b.y)+r<s.b[1]||Math.min(a.y,b.y)-r>s.b[3])return false;const p=s.p,R=r+s.w/2;for(let i=0;i<p.length;i+=3){if(dseg(p[i],p[i+1],a,b)<R)return true;if(i&&dseg(b.x,b.y,{x:p[i-3],y:p[i-2]},{x:p[i],y:p[i+1]})<R)return true}return false}
cl.addEventListener("pointermove",e=>{
  if(act&&e.pointerId===act.id){const l=e.getCoalescedEvents?.();if(l?.length&&act.s)for(const c of l)feed(c);else feed(e);if(act.pen)penAt=Date.now();return}
  const t=touches.get(e.pointerId);if(!t)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;t.x=e.clientX;t.y=e.clientY;
  if(touches.size===1){V.x+=dx;V.y+=dy;vel=dy}
  else if(pinch&&touches.size===2){const[a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,r=stage.getBoundingClientRect();V.x+=dx/2;V.y+=dy/2;zoom(d/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);pinch.d=d;return}
  moved()});
function zoom(f,x,y){const s=Math.max(.25,Math.min(5,V.s*f)),k=s/V.s;V.x=x-(x-V.x)*k;V.y=y-(y-V.y)*k;V.s=s;moved()}
stage.addEventListener("wheel",e=>{e.preventDefault();if(!cur)return;const r=stage.getBoundingClientRect();if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.004),e.clientX-r.left,e.clientY-r.top);else{V.x-=e.deltaX;V.y-=e.deltaY;moved()}},{passive:false});
function up(e){
  if(touches.delete(e.pointerId)){pinch=null;if(!touches.size&&Math.abs(vel)>4){const go=()=>{if(touches.size||act||!cur||Math.abs(vel)<.6)return;V.y+=vel;vel*=.94;moved();requestAnimationFrame(go)};requestAnimationFrame(go)}}
  if(!act||e.pointerId!==act.id)return;const a=act,can=e.type==="pointercancel";act=null;clearTimeout(a.tm);
  if(!can&&dosToques(a,e)){paint();return}
  if(a.s&&a.s.p.length&&!(can&&!a.pen)){aprende(a.raw);
    /* un punto o una tilde dura muy poco para que la presión suba: se le da grosor normal */if(a.s.p.length<=9&&!a.forma)for(let i=2;i<a.s.p.length;i+=3)a.s.p[i]=Math.max(.55,a.s.p[i]);box(a.s);commit(a.p,[a.s],[]);if(DT)DT.op=U.at(-1)}
  if(a.k==="e"&&a.del.length){const del=a.del;a.p.strokes.push(...del);commit(a.p,[],del);if(DT)DT.op=U.at(-1)}
  clearL();
  if(a.k==="l"){const[x,y]=a.pts[0]||[-1,-1],corto=a.pts.every(q=>Math.hypot(q[0]-x,q[1]-y)<8);if(corto){const f=a.p.strokes.filter(s=>s.t==="i"&&x>s.b[0]&&x<s.b[2]&&y>s.b[1]&&y<s.b[3]).at(-1);if(f)select(a.p,a.i,[f])}else if(a.pts.length>3)pick(a)}
  if(a.k==="size"&&a.k_!==1&&sel){const s=sel.s[0],add=[itemImg("i",s.a,a.m[0],a.m[1],a.m[2]*a.k_,a.m[3]*a.k_)];commit(a.p,add,[s]);select(a.p,a.i,add)}
  if(a.k==="move"&&(a.dx||a.dy)&&sel){const add=sel.s.map(s=>copyS(s,a.dx,a.dy));commit(a.p,add,sel.s);select(a.p,a.i,add)}
  paint()}
cl.addEventListener("pointerup",up);cl.addEventListener("pointercancel",up);cl.addEventListener("lostpointercapture",e=>{if(act?.id===e.pointerId||touches.has(e.pointerId))up(e)});
const copyS=(s,dx,dy)=>box({id:nid(),t:s.t,c:s.c,w:s.w,...(s.a?{a:s.a}:{}),p:s.p.map((v,i)=>i%3===0?v+dx:i%3===1?v+dy:v)});
function commit(p,add,del,hist=true){for(const s of del)p.dead.add(s.id);for(const s of add)if(p.dead.has(s.id)){s.id=nid();s.e=null}
  const x=new Set(del.map(s=>s.id));p.strokes=p.strokes.filter(s=>!x.has(s.id));const has=new Set(p.strokes.map(s=>s.id));p.strokes.push(...add.filter(s=>!has.has(s.id)));p.full=false;
  if(!del.length&&add.length===1&&add[0].t==="p"&&p.bm&&!p.bmDirty)stroke(p.bm.getContext("2d"),add[0],pd());else patch(p,[...add,...del]);
  if(!$("panel").hidden)convUI();if(hist){U.push({p,add,del});if(U.length>200)U.shift();R.length=0}touchPage(p);histUI();render()}
let U=[],R=[];
function undo(back){const o=(back?U:R).pop();if(!o)return;sel=null;clearL();back?commit(o.p,o.del,o.add,false):commit(o.p,o.add,o.del,false);(back?R:U).push(o);histUI();const i=cur.pages.indexOf(o.p.id),y=V.y+top_(i)*V.s;if(i>=0&&(y>H||y+PH*V.s<0)){V.y=12-top_(i)*V.s;clamp();render()}}
const inPoly=(x,y,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
const unaFoto=()=>sel?.s.length===1&&sel.s[0].t==="i";
function pick(a){const s=a.p.strokes.filter(s=>{if(s.t==="b")return false;let n=0,t=0;for(let i=0;i<s.p.length;i+=3){t++;if(inPoly(s.p[i],s.p[i+1],a.pts))n++}return n/t>.6});if(s.length)select(a.p,a.i,s)}
function select(p,i,s){sel={p,i,s,b:[Math.min(...s.map(k=>k.b[0])),Math.min(...s.map(k=>k.b[1])),Math.max(...s.map(k=>k.b[2])),Math.max(...s.map(k=>k.b[3]))]};drawSel()}
function drawSel(){const bar=$("selbar");if(act&&act.k!=="move"&&act.k!=="size")return;if(!sel){bar.hidden=true;return}clearL();liveT(sel.i);const dx=act?.dx||0,dy=act?.dy||0,g_=act?.k==="size"?act.k_:0,b=g_?[act.m[0],act.m[1],act.m[0]+act.m[2]*g_,act.m[1]+act.m[3]*g_]:sel.b;
  if(g_)drawImg(gl,itemImg("i",sel.s[0].a,b[0],b[1],b[2]-b[0],b[3]-b[1]));
  if(act&&!g_){gl.save();gl.translate(dx,dy);for(const s of sel.s)stroke(gl,s,pd());gl.restore()}
  gl.strokeStyle=INK[1][pd()?1:0];gl.lineWidth=1.5/V.s;gl.setLineDash([6,5]);gl.strokeRect(b[0]+dx,b[1]+dy,b[2]-b[0],b[3]-b[1]);gl.setLineDash([]);
  if(unaFoto()&&!dx&&!dy){const z=9/V.s;gl.fillStyle=INK[1][0];gl.beginPath();gl.arc(b[2],b[3],z,0,7);gl.fill();gl.lineWidth=2/V.s;gl.strokeStyle="#fff";gl.stroke()}
  bar.hidden=!!act;bar.style.left=Math.max(6,Math.min(W-210,V.x+b[0]*V.s))+"px";bar.style.top=Math.max(6,V.y+(top_(sel.i)+b[1])*V.s-52)+"px"}
$("seldel").onclick=()=>{const s=sel;sel=null;clearL();commit(s.p,[],s.s)};
$("seldup").onclick=()=>{const s=sel,add=s.s.map(k=>copyS(k,30,30));if(size(s.p)+add.reduce((a,k)=>a+enc(k).length+3,0)>FULL){toast("No caben más trazos en esta página.");return}commit(s.p,add,[]);select(s.p,s.i,add)};

/* ---------- lápiz: presión y botón lateral ---------- */
const SENS=[["0","Pareja",0],["1","Baja",.6],["2","Media",1],["3","Alta",1.4]];
/* tope: la fuerza máxima habitual de esta mano; fija: el equipo no mide presión */
const PZ={tope:ls.get("penTope",.6),fija:ls.get("penFija",false),planas:0};
const sens=()=>SENS.find(s=>s[0]===ls.get("sens","3"))?.[2]??1.4;
const lim01=v=>Math.min(1,Math.max(0,v));
/* fuerza de 0 a 1 ajustada a la mano y a la sensibilidad elegida; .5 es el grosor normal */
function fuerza(raw,v){const n=PZ.fija?lim01(.95-v*.42):lim01(raw/PZ.tope)**.85;return Math.min(1,Math.max(.03,.5+(n-.5)*sens()))}
function presion(e,a,q){if(e.pointerType!=="pen")return .5;const t=e.timeStamp,u=a.pu,dt=u?Math.max(1,t-u.t):1,v=u?Math.hypot(q.x-u.x,q.y-u.y)*V.s/dt:0;a.v=u?(a.v||0)*.7+v*.3:0;a.pu={x:q.x,y:q.y,t};const r=e.pressure||0;(a.raw=a.raw||[]).push(r);return fuerza(r,a.v)}
/* al terminar cada trazo aprende cuánto aprieta esta persona y si el equipo mide de verdad */
function aprende(raw){if(!raw||raw.length<12)return;const s=raw.filter(x=>x>0).sort((a,b)=>a-b);if(s.length<10){PZ.planas++;if(PZ.planas>=3&&!PZ.fija){PZ.fija=true;ls.set("penFija",true)}return}
  const alto=s[Math.floor(s.length*.92)],rango=s[s.length-1]-s[0];if(rango<.012){if(++PZ.planas>=3&&!PZ.fija){PZ.fija=true;ls.set("penFija",true)}return}PZ.planas=0;if(PZ.fija&&rango>.03){PZ.fija=false;ls.set("penFija",false)}
  PZ.tope=Math.min(1,Math.max(.12,PZ.tope+(alto*1.12-PZ.tope)*.12));ls.set("penTope",+PZ.tope.toFixed(3))}

/* Botón lateral. Chrome en Android no lo entrega como botón: con el lápiz en el aire llega como «buttons» distinto de 0
   sin que haya contacto, y si se mantiene y se toca, como menú contextual. En computador sí llega como botón 2, 4 o 5. */
const BT={on:false,toca:false,aire:0,ult:0,prueba:null};
function alterna(){const n=Date.now();if(n-BT.ult<260)return;BT.ult=n;if(BT.prueba){BT.prueba();return}if(!cur||dlg.open)return;
  if(act)up({pointerId:act.id,type:"pointerup"});if(T.tool==="e")T.tool=T.antes||"p";else{T.antes=T.tool==="h"?"h":"p";T.tool="e"}
  sel=null;clearL();ls.set("tool",{tool:T.tool,c:T.c,w:T.w,hc:T.hc,g:T.g});tools();render();toast(T.tool==="e"?"Borrador":T.tool==="h"?"Resaltador":"Lápiz",900);try{navigator.vibrate?.(10)}catch{}}
function botonPen(e){if(e.pointerType!=="pen")return;const t=e.type,extra=e.buttons&~33;
  if(t==="pointerdown"){if(!(e.buttons&33)&&extra){e.stopPropagation();e.preventDefault();if(!BT.on)alterna();BT.on=true;return}BT.toca=true;BT.on=!!extra;return}
  if(t==="pointerup"||t==="pointercancel"){BT.toca=false;BT.on=!!extra;return}
  if(t==="pointerout"){if(!BT.toca&&!e.relatedTarget)BT.on=false;return}
  if(BT.toca&&!act&&e.pressure===0)BT.toca=false;if(!BT.toca)BT.aire=Date.now();const on=BT.toca?!!extra:!!(e.buttons&~32);if(on&&!BT.on)alterna();BT.on=on}
for(const t of["pointerdown","pointermove","pointerup","pointercancel","pointerout"])addEventListener(t,botonPen,true);
addEventListener("contextmenu",e=>{if((e.pointerType===""||e.pointerType==="pen"||e.pointerType==null)&&!BT.toca&&!touches.size&&Date.now()-BT.aire<2500){e.preventDefault();if(!BT.on)alterna()}},true);
/* algunos lápices Bluetooth envían una tecla: se aprende en la prueba del lápiz */
const NOTECLA=new Set(["Tab","Escape","Enter"," ","Shift","Control","Alt","Meta","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Backspace"]);
addEventListener("keydown",e=>{const id=e.code||e.key+":"+e.keyCode;if(BT.prueba&&!NOTECLA.has(e.key)&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){e.preventDefault();ls.set("penTecla",id);BT.prueba();return}if(cur&&!e.repeat&&ls.get("penTecla")===id&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){e.preventDefault();e.stopPropagation();alterna()}},true);
/* Aprender el botón: compara lo que llega con el lápiz quieto en el aire y lo que llega al oprimirlo */
const MOV=new Set(["pointermove","pointerrawupdate","mousemove"]);
const senal=e=>e.type.startsWith("key")?`${e.type}|${e.key}|${e.code}|${e.keyCode}`:"buttons"in e?`${e.type}|${e.pointerType??""}|${e.button}|${e.buttons}`:e.type;
function oyeSenal(e){const s=senal(e);if(BT.graba){const g=BT.graba.get(s)||{n:0,p:e.pressure};g.n++;g.toca=BT.toca;BT.graba.set(s,g);if(e.type.startsWith("key")&&!NOTECLA.has(e.key))e.preventDefault();return}
  const L=ls.get("penSenal",["keyup|Unidentified||0"]);if(!L.length)return;if(MOV.has(e.type)&&BT.toca)return;const si=L.includes(s);if(MOV.has(e.type)){if(si&&!BT.sen){BT.sen=true;alterna()}else if(!si)BT.sen=false}else if(si&&!e.repeat){if(e.type.startsWith("key")){if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||""))return;e.preventDefault()}alterna()}}
for(const t of["pointermove","pointerdown","pointerup","pointerrawupdate","mousemove","mousedown","mouseup","auxclick","contextmenu","keydown","keyup","wheel"])addEventListener(t,oyeSenal,{capture:true,passive:false});
for(const t of["blur","visibilitychange"])(t==="blur"?window:document).addEventListener(t,()=>{if(BT.graba){const g=BT.graba.get(t)||{n:0};g.n++;BT.graba.set(t,g)}});
/* de lo nuevo, elige la señal más clara; ignora el contacto normal de la punta y los dedos */
function eligeSenal(A,B){const c=[...B.keys()].filter(s=>!A.has(s)&&!/^(blur|visibilitychange|keyup|pointerup|mouseup|pointerrawupdate)/.test(s)&&!/\|touch\|/.test(s)&&!B.get(s).toca&&!/^(pointerdown|mousedown)\|(pen|mouse|)\|0\|1$/.test(s)&&!/^(pointermove|mousemove)\|[^|]*\|-?\d+\|0$/.test(s));const o=["keydown","contextmenu","auxclick","pointerdown","mousedown","pointermove","mousemove","wheel"];return c.sort((a,b)=>o.indexOf(a.split("|")[0])-o.indexOf(b.split("|")[0]))[0]||null}
async function aprendeBoton(say,vive){const antes=BT.prueba;BT.prueba=()=>{};const esp=async(ms,m)=>{for(let k=Math.ceil(ms/1000);k>0;k--){if(!vive())return false;say(`${m} (${k})`);await new Promise(r=>setTimeout(r,1000))}return vive()};
  const A=BT.graba=new Map();let ok=await esp(4000,"1 de 2. Mueve el lápiz en el aire, cerca de la pantalla, sin oprimir nada.");const B=BT.graba=new Map();ok=ok&&await esp(7000,"2 de 2. Sin tocar la pantalla, oprime el botón tres veces.");BT.graba=null;BT.prueba=vive()?antes:null;if(!ok)return;
  const s=eligeSenal(A,B),hay=[...A.keys(),...B.keys()].some(k=>k.includes("|pen|")),fuera=B.has("blur")||B.has("visibilitychange");if(s)ls.set("penSenal",[s]);
  if(colN)colN.doc("d-lapiz").set({kind:"diag",at:Date.now(),ua:navigator.userAgent,senal:s,quieto:[...A].map(([k,v])=>`${k} x${v.n} p${v.p??""}`).slice(0,60),boton:[...B].map(([k,v])=>`${k} x${v.n} p${v.p??""}${v.toca?" toca":""}`).slice(0,60)}).catch(()=>{});
  say(s?"Listo. DELTA aprendió tu botón. Oprímelo otra vez para comprobarlo.":fuera?"Al oprimir el botón se abrió otra función de la tablet: el sistema se lo queda. Usa los dos toques.":hay?"El botón no le envía nada a DELTA: se lo queda la tablet. Usa los dos toques con la punta.":"No llegó ninguna señal del lápiz. Acércalo más a la pantalla e intenta de nuevo.")}

/* dos toques rápidos con la punta en el mismo sitio: alterna sin depender del botón */
let DT=null;const dosOn=()=>ls.get("dosToques",true)!==false;
function dosToques(a,e){if(!a.pen||!dosOn()||!["p","h","e"].includes(a.k)||a.forma)return false;const P=a.pos;if(!P||P.largo>5||e.timeStamp-P.t>220){DT=null;return false}
  const b=DT;if(b&&b.p===a.p&&P.t-b.fin<300&&Math.hypot(P.x-b.x,P.y-b.y)<9){DT=null;
    /* se deshace lo que haya hecho el primer toque */const x=U.at(-1);if(b.op&&x===b.op){U.pop();commit(b.op.p,b.op.del,b.op.add,false)}if(a.del?.length){a.p.strokes.push(...a.del);patch(a.p,a.del);a.del=[]}BT.ult=0;alterna();return true}
  DT={p:a.p,x:P.x,y:P.y,fin:e.timeStamp,op:null};return false}

/* con el borrador en el aire se ve qué tanto va a tocar */
const GOMA=[["pequeño",.45,7],["mediano",1,13],["grande",2.6,20]];
const radio=()=>(9/Math.min(1,V.s)+4)*(GOMA[T.g]||GOMA[1])[1];
function aro(e){if(e.pointerType!=="pen"||act||sel||T.tool!=="e"||!cur)return;const q=at(e);clearL();liveT(q.i);gl.strokeStyle="#888";gl.lineWidth=1.5/V.s;gl.beginPath();gl.arc(q.x,q.y,radio(),0,7);gl.stroke()}
cl.addEventListener("pointermove",aro);cl.addEventListener("pointerleave",()=>{if(!act&&!sel)clearL()});

/* prueba: muestra la presión real y si el botón llega hasta la app */
function lapizDlg(){const c=h("canvas",{className:"pad",width:960,height:380}),g=c.getContext("2d"),bar=h("i"),n=h("span",{className:"mut sm"},"Escribe en el recuadro apretando más y menos."),b=h("p",{role:"status",style:"margin:0"},"Acerca el lápiz sin tocar la pantalla y oprime su botón. Si no aparece nada, usa «Enseñar el botón»."),seg_=h("div",{className:"segs",role:"group","aria-label":"Sensibilidad"});let s=null,a=null,rep=0;
  const nivel=()=>seg_.replaceChildren(...SENS.map(([k,l])=>h("button",{type:"button","aria-pressed":String(ls.get("sens","3")===k),onclick:()=>{ls.set("sens",k);nivel()}},l)));nivel();
  const pt=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*960/r.width}};
  c.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
  c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{}a={};s={t:"p",c:0,w:7,p:[]};c.onpointermove(e)};
  c.onpointermove=e=>{if(!s)return;for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const q=pt(v),w=presion(v,a,q),k=s.p.length;if(k&&Math.hypot(q.x-s.p[k-3],q.y-s.p[k-2])<1.5)continue;s.p.push(q.x,q.y,k?s.p[k-1]*.35+w*.65:w);g.lineCap=g.lineJoin="round";g.strokeStyle=g.fillStyle=col(s,dark());const m=s.p.length/3;if(m>1)seg(g,s,m-1);bar.style.width=Math.round((v.pointerType==="pen"?v.pressure:.5)*100)+"%"}
    n.textContent=e.pointerType!=="pen"?"Eso no llegó como lápiz, sino como dedo o ratón.":PZ.fija?"Este equipo no informa la presión. DELTA varía el grosor según la velocidad.":`Presión que llega: ${Math.round(e.pressure*100)} %`};
  c.onpointerup=c.onpointercancel=()=>{if(a)aprende(a.raw);s=a=null};
  open("Lápiz",h("div",{style:"display:grid;gap:14px"},h("fieldset",{},h("legend",{},"Sensibilidad a la presión"),seg_),c,h("div",{className:"barra"},bar),n,h("div",{className:"row wrap"},b),h("button",{type:"button",className:"sec",id:"ensena",onclick:async e=>{const x=e.currentTarget,t=turn;x.disabled=true;await aprendeBoton(m=>b.textContent=m,()=>dlg.open&&turn===t);x.disabled=false}},"Enseñar el botón"),h("label",{className:"row"},h("input",{type:"checkbox",id:"dost",checked:dosOn(),onchange:e=>ls.set("dosToques",e.target.checked)}),"Dos toques rápidos con la punta cambian entre lápiz y borrador"),h("div",{className:"row"},h("button",{className:"pri",onclick:shut},"Listo"),h("button",{onclick:()=>g.clearRect(0,0,960,380)},"Limpiar"))));
  BT.prueba=()=>{b.textContent=`Botón detectado ${++rep===1?"":rep+" veces "}✓`};dlg.addEventListener("close",()=>{BT.prueba=null},{once:true})}

/* ---------- formas rectas: si dejas quieto el lápiz al final, el trazo se endereza ---------- */
const media=(P,f)=>{let t=0;for(const q of P)t+=f(q);return t/P.length};
const aSeg=(q,a,b)=>dseg(q[0],q[1],{x:a[0],y:a[1]},{x:b[0],y:b[1]});
const aPoli=(q,C)=>Math.min(...C.map((c,i)=>aSeg(q,c,C[(i+1)%C.length])));
function rdp(P,e){if(P.length<3)return P;let m=0,k=0;const a=P[0],b=P[P.length-1];for(let i=1;i<P.length-1;i++){const d=aSeg(P[i],a,b);if(d>m){m=d;k=i}}return m>e?[...rdp(P.slice(0,k+1),e).slice(0,-1),...rdp(P.slice(k),e)]:[a,b]}
/* une vértices con puntos seguidos; repite cada esquina para que quede en punta */
function trazar(C,cierra){const o=[],N=cierra?C.length:C.length-1;for(let i=0;i<N;i++){const a=C[i],b=C[(i+1)%C.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/14));for(let r=0;r<3;r++)o.push(a[0],a[1],.5);for(let j=1;j<n;j++)o.push(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,.5)}const z=cierra?C[0]:C[C.length-1];for(let r=0;r<3;r++)o.push(z[0],z[1],.5);return o}
function recta(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),g=Math.atan2(dy,dx),s=Math.round(g/(Math.PI/4))*(Math.PI/4);return trazar([a,Math.abs(g-s)<.09?[a[0]+L*Math.cos(s),a[1]+L*Math.sin(s)]:b])}
function formaDe(p){const P=[];for(let i=0;i<p.length;i+=3)P.push([p[i],p[i+1]]);const n=P.length;if(n<6)return null;
  const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),dg=Math.hypot(x1-x0,y1-y0);if(dg<60)return null;
  let len=0;for(let i=1;i<n;i++)len+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const a=P[0],b=P[n-1],ch=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(ch>.6*dg)return len/ch<1.18&&Math.max(...P.map(q=>aSeg(q,a,b)))/ch<.075?{k:"linea",p:recta(a,b),a}:null;
  if(ch>.2*len||Math.min(x1-x0,y1-y0)<24)return null;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)/2,ry=(y1-y0)/2,far=(c)=>P.reduce((m,q,i)=>Math.hypot(q[0]-c[0],q[1]-c[1])>Math.hypot(P[m][0]-c[0],P[m][1]-c[1])?i:m,0);
  const i0=far([cx,cy]),R0=[...P.slice(i0),...P.slice(0,i0)],k=R0.reduce((m,q,i)=>Math.hypot(q[0]-R0[0][0],q[1]-R0[0][1])>Math.hypot(R0[m][0]-R0[0][0],R0[m][1]-R0[0][1])?i:m,0),e=.08*dg;
  let C=[...rdp(R0.slice(0,k+1),e).slice(0,-1),...rdp([...R0.slice(k),R0[0]],e).slice(0,-1)];C=C.filter((c,i)=>{const d=C[(i+1)%C.length];return C.length<2||Math.hypot(c[0]-d[0],c[1]-d[1])>.14*dg});
  const eEl=media(P,q=>Math.abs(Math.hypot((q[0]-cx)/rx,(q[1]-cy)/ry)-1)),caja=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],ePo=C.length===3||C.length===4?media(P,q=>aPoli(q,C))/dg:1,eCa=media(P,q=>aPoli(q,caja))/dg;
  if(eCa<.032&&eCa*2.2<eEl)return{k:"rectangulo",p:trazar(caja,true)};
  if(ePo<.032&&ePo*2.2<eEl)return{k:C.length===3?"triangulo":"cuadrilatero",p:trazar(C,true)};
  if(eEl<.14){let a_=rx,b_=ry;if(Math.abs(rx/ry-1)<.18)a_=b_=(rx+ry)/2;const o=[],m=Math.max(28,Math.round((a_+b_)/5));for(let i=0;i<=m;i++){const t=i/m*2*Math.PI-Math.PI/2;o.push(cx+a_*Math.cos(t),cy+b_*Math.sin(t),.5)}return{k:"elipse",p:o}}
  return null}
function vigila(a,q){if(!a.q0||Math.hypot(q.x-a.q0.x,q.y-a.q0.y)>5){a.q0=q;clearTimeout(a.tm);if(formasOn())a.tm=setTimeout(()=>endereza(a),480)}}
const formasOn=()=>ls.get("formas",true)!==false;
function pintaVivo(a){clearL();liveT(a.i);stroke(gl,a.s,pd())}
function endereza(a){if(act!==a||a.forma||!a.s)return;const f=formaDe(a.s.p);if(!f)return;a.forma=f;a.s.p=f.p;pintaVivo(a);try{navigator.vibrate?.(12)}catch{}}

/* ---------- barra de herramientas ---------- */
const TOOLS=[["p","Lápiz (P)","M4 20l1-5L16 4l4 4L9 19z"],["h","Resaltador (H)","M4 21h8M7 17l-1-4 9-9 5 5-9 9z"],["e","Borrador (E)","M8 20h12M5 15l9-10 6 6-8 9H8z"],["l","Lazo: seleccionar y mover (L)","M12 4c5 0 8 2 8 5s-3 5-8 5-8-2-8-5 3-5 8-5zM8 14c-2 2-2 4 0 6"]];
function tools(){const b=$("tools");const sv=()=>{ls.set("tool",{tool:T.tool,c:T.c,w:T.w,hc:T.hc,g:T.g});tools()};const hi=T.tool==="h",d=pd();
  const B=(l,on,f,k,id)=>h("button",{type:"button",className:k.className==="dot"?"cl":null,title:l,"aria-label":l,"aria-pressed":on==null?null:String(on),onclick:f,id},k);
  b.replaceChildren(...[...TOOLS.map(([k,l,p])=>B(l,T.tool===k,()=>{T.tool=k;sel=null;clearL();sv();render()},ico(p))),h("i"),
  ...(hi?HI:INK).map((c,i)=>B(c[2],(hi?T.hc:T.c)===i&&(hi||T.tool==="p"),()=>{hi?T.hc=i:T.c=i;if(!hi)T.tool="p";sv()},h("span",{className:"dot",style:"background:"+c[d?1:0]}))),h("i"),
  ...(T.tool==="e"?GOMA.map(([l,,px],i)=>B("Borrador "+l,(T.g??1)===i,()=>{T.g=i;sv()},h("span",{style:`display:block;width:${px}px;height:${px}px;border-radius:50%;border:1.5px solid currentColor`}))):[1,2,3,5].map((w,i)=>B(["Extrafino","Fino","Medio","Grueso"][i],T.w===w,()=>{T.w=w;sv()},h("span",{className:"wd",style:`height:${Math.max(1,w+i-1)}px`})))),h("i"),
  B("Deshacer",null,()=>undo(true),ico("M8 5L4 9l4 4M4 9h10a6 6 0 010 11h-3"),"undo"),B("Rehacer",null,()=>undo(false),ico("M16 5l4 4-4 4M20 9H10a6 6 0 000 11h3"),"redo"),h("i"),
  B("Escribir también con el dedo",T.finger,()=>{T.finger=!T.finger;ls.set("finger",T.finger);tools();toast(T.finger?"El dedo escribe. Usa dos dedos para moverte.":"Solo escribe el lápiz. El dedo mueve la página.")},ico("M9 12V5a2 2 0 014 0v6l5 1.5c1.5 .5 2 1.5 1.5 3L18 21h-8l-5-6c1-1.5 2.5-1 4 .5z")),
  assets&&B("Pegar una foto",null,()=>fotoIn.click(),ico("M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 100-8 4 4 0 000 8")),
  dict&&B("Dictar",dicE!=="idle",dicta,ico("M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3"),"mic"),
  B("Ajustes del lápiz",null,lapizDlg,ico("M5 19l3-1L19 7l-2-2L6 16zM14 8l2 2M4 22h16")),
  B("Borrar esta página",null,()=>quitarPags(cur,[cur.pages[pagAct()]]),ico("M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6")),
  B("Páginas",null,paginasDlg,ico("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z")),
  B("Agregar página",null,()=>addPage(),ico("M6 3h9l4 4v14H6zM12.5 10v7M9 13.5h7")),
  B("Diseño de la hoja",null,()=>hojaDlg(pagAct()),ico("M6 3h9l4 4v14H6zM9 11h7M9 15h7")),
  B("Ajustar al ancho",null,()=>{fit();render()},ico("M4 5v14M20 5v14M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3"))].filter(Boolean));histUI()}
function histUI(){if($("undo")){$("undo").disabled=!U.length;$("redo").disabled=!R.length}}
addEventListener("keydown",e=>{if(!cur||$("dlg").open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==="z"){e.preventDefault();undo(!e.shiftKey)}else if((e.ctrlKey||e.metaKey)&&k==="y"){e.preventDefault();undo(false)}else if(!e.ctrlKey&&!e.metaKey&&"phel".includes(k)&&k.length===1){T.tool=k;sel=null;clearL();tools();render()}});

/* ---------- abrir, cerrar, páginas ---------- */
async function openNote(id){const n=notes.get(id);if(!n)return;cur=n;U=[];R=[];sel=null;W=0;$("lib").hidden=true;$("ed").hidden=false;$("title").value=n.title;$("panel").hidden=true;theme();status(localOnly?"Guardado en este dispositivo":"");tools();
  const r=stage.getBoundingClientRect();W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,2);for(const c of[cb,cl]){c.width=Math.round(W*D);c.height=Math.round(H*D)}V.y=12;fit();const pos_=ls.get("pos",{})[id];if(pos_>0&&pos_<n.pages.length){V.y=12-top_(pos_)*V.s;clamp()}
  if(!n.pages.length)addPage(false);await Promise.all(n.pages.map(i=>loadPage(i,id,true)));if(cur===n)render()}
function addPage(go=true){if(cur.pages.length>=maxNota()){toast(`Una nota admite ${maxNota()} páginas. Crea otra y relaciónalas.`,6000);return}const p=newPage(nid(),cur.id);p.isNew=p.loaded=true;pages.set(p.id,p);const last=cur.pages.at(-1);if(last&&hojaDe(cur,last)!==cur.paper)cur.hojas={...cur.hojas,[p.id]:hojaDe(cur,last)};cur.pages=[...cur.pages,p.id];for(const x of plist())x.bmDirty=true;touchNote(cur,"pages","hojas");touchPage(p);if(go){V.y=-top_(cur.pages.length-1)*V.s+12;clamp()}render()}
/* recuerda en qué página ibas; útil en PDF largos */
function guardaPos(){if(!cur)return;const o=ls.get("pos",{});delete o[cur.id];if(cur.pages.length>3)o[cur.id]=pagAct();ls.set("pos",Object.fromEntries(Object.entries(o).slice(-80)))}
function closeNote(){guardaPos();if(dict&&dicE!=="idle")dict.stop().catch(()=>{});for(const p of plist()){p.un?.();p.un=null;p.confirmed=p.dirty?p.confirmed:false;p.bm=null;p.bmS=0}act=null;touches.clear();sel=null;U=[];R=[];clearL();clearTimeout(fT);flush();const n=cur;cur=null;thumbs.delete(n.id);$("ed").hidden=true;$("lib").hidden=false;if(vacia(n))descarta(n);drawLib();if(!busy)evict();setTimeout(autoSync,250)}
/* una nota en la que nunca se escribió nada no se guarda. Ante la duda (una página sin cargar, algo borrado) se conserva */
function vacia(n){return localOnly&&!n.trash&&!n.title.trim()&&!n.voz.trim()&&!n.acta.trim()&&!n.event&&!n.notion&&!n.sent.length&&!n.links.length&&!n.reg.length&&!n.bor.length&&!Object.keys(n.conv).length&&!repasoOn(n)&&
  n.pages.every(id=>{const p=pages.get(id);return p&&(p.loaded||p.isNew)&&!p.strokes.length&&!p.dead.size})&&![...notes.values()].some(o=>o.links.includes(n.id))}
function descarta(n){n.gone=true;for(const id of n.pages){const p=pages.get(id);if(p)p.gone=true;pages.delete(id);idb.del("p:"+id)}idb.del("n:"+n.id);notes.delete(n.id);toast("Nota vacía descartada.",1800)}
function theme(){const b=bookOf(cur);paintNb($("ed"),b);$("where").textContent=b.name}
$("back").onclick=closeNote;$("addp").onclick=()=>addPage();$("title").oninput=e=>{cur.title=e.target.value.slice(0,200);touchNote(cur,"title")};
$("new").onclick=()=>create({});$("nbnew").onclick=()=>create({nb:view});
function create(o){const b=books.get(o.nb)||books.get(ls.get("nb"))||live()[0],k=b&&!b.hidden?b:live()[0];if(!k){bookDlg();return}ls.set("nb",k.id);const m=ls.get("papelNb",{})[k.id]||{},mp=m.paper&&okHoja(m.paper)?m.paper:null;const n=newNote({paper:mp||"rayas",...(TONO[m.tono]?{tono:m.tono}:{}),...o,nb:k.id,area:k.area,...(o.event?{paper:"reunion"}:{}),...(k.id==="a-Diario"&&!mp&&!o.paper&&!o.event?{paper:"journal"}:{})});n.isNew=true;notes.set(n.id,n);touchNote(n);openNote(n.id)}

/* ---------- borrar páginas: salen de la nota, pero se pueden recuperar durante 30 días ---------- */
const DIAS30=2592e6;
function quitarPags(n,ids){const L=n.pages.map((id,i)=>({id,i})).filter(x=>ids.includes(x.id));if(!L.length)return;const at_=Date.now(),conv={...n.conv},hojas={...n.hojas};
  n.bor=[...n.bor,...L.map(x=>({id:x.id,i:x.i,at:at_,k:hojaDe(n,x.id),v:JSON.stringify(n.conv[x.id]||null)}))];
  for(const{id}of L){const p=pages.get(id);p?.un?.();if(p){p.un=null;p.bm=null;p.bmS=0}delete conv[id];delete hojas[id]}
  U=U.filter(o=>!ids.includes(o.p.id));R=R.filter(o=>!ids.includes(o.p.id));n.conv=conv;n.hojas=hojas;n.pages=n.pages.filter(i=>!ids.includes(i));n.pdel=[...n.pdel,...L.map(x=>x.id)];thumbs.delete(n.id);touchNote(n,"pages","pdel","conv","bor","hojas");
  if(cur===n){sel=null;act=null;clearL();if(!n.pages.length)addPage(false);for(const p of plist())p.bmDirty=true;clamp();histUI();render();panel()}
  toast(L.length===1?"Página borrada.":`${L.length} páginas borradas.`,8000,{t:"Deshacer",f:()=>restaurar(n,L.map(x=>x.id))})}
/* vuelve con otro nombre interno: el anterior ya figura como borrado en los demás equipos. La letra conserva su lectura. */
async function restaurar(n,ids){const L=n.bor.filter(b=>ids.includes(b.id)).sort((a,b)=>a.i-b.i),hechas=[];for(const b of L){const v=await loadPage(b.id,n.id,false);if(!v.loaded&&!v.isNew){toast("No se pudo recuperar la página sin conexión.");break}
    const p=newPage(nid(),n.id);p.isNew=p.loaded=true;p.strokes=v.strokes.slice();pages.set(p.id,p);const g=n.pages.slice(),vacia=g.length===1&&!pages.get(g[0])?.strokes.length&&n.bor.some(x=>x.i===0);g.splice(Math.min(b.i,g.length),0,p.id);n.pages=g;if(vacia&&hechas.length===0){const z=n.pages.find(i=>i!==p.id);n.pages=n.pages.filter(i=>i!==z);n.pdel=[...n.pdel,z];const q=pages.get(z);if(q){q.gone=true;q.un?.();pages.delete(z)}colP?.doc(z).delete().catch(()=>{});idb.del("p:"+z)}
    let c=null;try{c=JSON.parse(b.v)}catch{}if(c)n.conv={...n.conv,[p.id]:c};n.hojas={...n.hojas,[p.id]:b.k};v.gone=true;pages.delete(b.id);idb.del("p:"+b.id);colP?.doc(b.id).delete().catch(()=>{});hechas.push(b.id);touchPage(p)}
  if(!hechas.length)return;n.bor=n.bor.filter(b=>!hechas.includes(b.id));thumbs.delete(n.id);touchNote(n,"pages","pdel","conv","bor","hojas");if(cur===n){for(const p of plist()){p.bmDirty=true;loadPage(p.id,n.id,true)}clamp();render();panel()}toast(hechas.length===1?"Página recuperada.":"Páginas recuperadas.")}
/* pasados 30 días se eliminan de verdad, con sus fotos */
async function purgaPags(){if(!localOnly&&(!colP||!gotRemote))return;const lim=Date.now()-DIAS30;for(const n of[...notes.values()]){const v=n.bor.filter(b=>b.at<lim);if(!v.length)continue;const arch=[];for(const b of v)try{const p=await loadPage(b.id,n.id,false);if(!p.loaded)continue;for(const s of p.strokes)if(s.a)arch.push(s.a);p.gone=true;colP?await colP.doc(b.id).delete():await idb.del("p:"+b.id);pages.delete(b.id);n.bor=n.bor.filter(x=>x.id!==b.id)}catch{}touchNote(n,"bor");await limpiaArchivos([...new Set(arch)])}}
function paginasDlg(){const n=cur,S=new Set([n.pages[pagAct()]]),G=h("div",{className:"hojas"}),B=h("div",{className:"row wrap"}),Z=h("div",{style:"display:grid;gap:8px"});
  const ojo=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){ojo.unobserve(e.target);mini(e.target,e.target.dataset.p)}},{rootMargin:"200px"});const mini=async(c,id)=>{const p=await loadPage(id,n.id,false);await listas(p,n);if(!c.isConnected)return;c.width=200;c.height=283;const g=c.getContext("2d");g.scale(.2,.2);drawPage(g,p,n)};
  const pinta=()=>{G.replaceChildren(...n.pages.map((id,i)=>{const c=h("canvas",{width:200,height:283});c.dataset.p=id;ojo.observe(c);return h("button",{type:"button","aria-pressed":String(S.has(id)),"aria-label":`Página ${i+1}`,onclick:e=>{S.has(id)?S.delete(id):S.add(id);e.currentTarget.setAttribute("aria-pressed",String(S.has(id)));botones()}},c,String(i+1))}));botones();
    Z.replaceChildren(...(n.bor.length?[h("h2",{style:"font-size:17px;margin:6px 0 0"},"Borradas"),h("p",{className:"mut sm",style:"margin:0"},"Se eliminan del todo a los 30 días."),...n.bor.slice().reverse().map(b=>h("div",{className:"row"},h("span",{className:"g"},`Página ${b.i+1}, borrada el ${fdate(b.at)}`),h("button",{className:"sec",onclick:async e=>{e.currentTarget.disabled=true;await restaurar(n,[b.id]);S.clear();pinta()}},"Recuperar")))]:[]))};
  const botones=()=>{const k=S.size,ids=[...S],T_=k===1?"página":"páginas";B.replaceChildren(...[h("button",{className:"pri",onclick:shut},"Listo"),k===1&&h("button",{className:"sec",onclick:()=>{shut();V.y=12-top_(n.pages.indexOf(ids[0]))*V.s;clamp();render()}},"Ir a la página"),h("button",{className:"dan",disabled:!k,onclick:()=>{quitarPags(n,ids);S.clear();pinta()}},k?`Borrar ${k} ${T_}`:"Borrar"),h("button",{className:"dan",disabled:!k,onclick:()=>{let t=0;for(const id of ids){const p=pages.get(id),d=p?.strokes.filter(s=>s.t!=="b")||[];if(d.length){commit(p,[],d);t++}}toast(t?"Hoja vaciada. Puedes deshacerlo con la flecha de la barra.":"Esa hoja ya estaba vacía.");pinta()}},"Vaciar contenido")].filter(Boolean))};
  open("Páginas",h("div",{style:"display:grid;gap:14px"},h("p",{className:"mut",style:"margin:0"},"Toca las que quieras elegir."),G,B,Z));pinta()}
/* menú de una nota sin tener que abrirla */
function notaDlg(n){const b=opt(live().map(x=>[x.id,x.name]),bookOf(n).id,"nmv");b.onchange=()=>{moveTo(n,b.value);drawLib()};open(n.title||"Sin título",h("div",{style:"display:grid;gap:14px"},lab("Cuaderno",b),h("div",{className:"row wrap"},h("button",{className:"pri",onclick:()=>{shut();openNote(n.id)}},"Abrir"),h("button",{className:"sec",onclick:()=>{shut();repToggle(n)}},repasoOn(n)?"Quitar del repaso":"Repasar esta nota"),h("button",{className:"dan",onclick:()=>{shut();aPapelera(n)}},"Borrar nota"),cancel("Cerrar"))))}
function aPapelera(n){n.trash=true;touchNote(n,"trash");if(cur===n)closeNote();else drawLib();toast("Nota en la papelera.",8000,{t:"Deshacer",f:()=>{n.trash=false;touchNote(n,"trash");drawLib()}})}
