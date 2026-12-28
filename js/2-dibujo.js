"use strict";
/* DELTA. Dibujo: trazos, hojas y lienzo. Los archivos comparten ámbito y se cargan en orden. */

/* ---------- dibujo ---------- */
const col=(s,d)=>SOL&&!d&&s.t!=="h"?INKSOL[s.c]||INKSOL[0]:(s.t==="h"?HI:INK)[s.c]?.[d?1:0]||INK[0][0];
/* .5 de presión da el grosor nominal; el rango va de 1 a 9 */
const wAt=(s,i)=>(SOL?1.3*s.w+.8:s.w)*(.2+1.56*s.p[i*3+2]);
const qw=(s,i)=>Math.max(.4,Math.round((wAt(s,i-1)+wAt(s,i))*2)/4);
function curve(g,p,i,mv){const X=k=>p[k*3],Y=k=>p[k*3+1];if(mv)g.moveTo(i>1?(X(i-2)+X(i-1))/2:X(0),i>1?(Y(i-2)+Y(i-1))/2:Y(0));g.quadraticCurveTo(X(i-1),Y(i-1),(X(i-1)+X(i))/2,(Y(i-1)+Y(i))/2)}
function seg(g,s,i){g.beginPath();g.lineWidth=qw(s,i);curve(g,s.p,i,true);g.stroke()}
function tail(g,s){const p=s.p,n=p.length/3;if(n<2){g.beginPath();g.arc(p[0],p[1],wAt(s,0)/2,0,7);g.fill();return}g.beginPath();g.lineWidth=wAt(s,n-1);g.moveTo((p[n*3-6]+p[n*3-3])/2,(p[n*3-5]+p[n*3-2])/2);g.lineTo(p[n*3-3],p[n*3-2]);g.stroke()}
function stroke(g,s,d){if(s.t==="i"||s.t==="b"){drawImg(g,s);return}g.lineCap=g.lineJoin="round";g.strokeStyle=g.fillStyle=col(s,d);const n=s.p.length/3;
  if(s.t==="h"){g.save();g.globalAlpha=.45;g.lineCap="butt";g.lineWidth=s.w;g.beginPath();g.moveTo(s.p[0],s.p[1]);for(let i=1;i<n;i++)g.lineTo(s.p[i*3],s.p[i*3+1]);if(n<2)g.lineTo(s.p[0]+1,s.p[1]);g.stroke();g.restore();return}
  let w=-1;for(let i=1;i<n;i++){const q=qw(s,i);if(q!==w){if(w>0)g.stroke();g.beginPath();g.lineWidth=w=q;curve(g,s.p,i,true)}else curve(g,s.p,i,false)}if(w>0)g.stroke();tail(g,s)}
/* ---------- hojas: cada plantilla es una lista de piezas que sirve para la pantalla, el PDF y la imagen de Notion ---------- */
const HOJA={rayas:"Rayas",cuadros:"Cuadrícula",puntos:"Puntos",liso:"Lisa",cornell:"Estudio",reunion:"Reunión",tareas:"Pendientes",semana:"Semana",journal:"Journalism"};
const mix=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*t+parseInt(b.slice(i,i+2),16)*(1-t)).toString(16).padStart(2,"0")).join("");
/* acerca un color a la tinta (o al blanco, en hoja oscura) hasta que se distinga del papel lo pedido */
const razon=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const nitido=(x,bg,d,min)=>{for(let i=0,b=x;;i++){if(razon(b,bg)>=min||i>19)return b;b=mix(d?"#ffffff":"#17152a",x,(i+1)*.05)}};
/* plantillas propias: una hoja base con lo que la persona dibujó, ya fijo */
const plantIn=(id,d)=>({id,rev:d.rev,name:String(d.name||"Mi hoja").slice(0,40),base:HOJA[d.base]?d.base:"liso",items:decAll(d.s)});
const plantOut=m=>({id:m.id,kind:"plantilla",name:m.name,base:m.base,s:m.items.map(enc),rev:m.rev});
const plantDe=k=>typeof k==="string"&&k.startsWith("t:")?plant.get(k.slice(2)):null;
const okHoja=k=>Object.hasOwn(HOJA,k||"")||!!plantDe(k);
const hojaDe=(n,id)=>okHoja(n?.hojas?.[id])?n.hojas[id]:okHoja(n?.paper)?n.paper:"rayas";
const CAPAS=["b","i","h","p"];
/* líneas parejas: usa el mínimo de color que da el contraste pedido, sin competir con la letra */
const linea=(q,bg,d,min)=>{for(let t=.25;t<=1;t+=.05){const x=mix(q,bg,t);if(razon(x,bg)>=min)return x}return nitido(q,bg,d,min)};
const tx0=(c,nb)=>c.d?"#f1effa":mix(nb,"#17152a",.25);
function piezas(k,c,nb,inf){k=plantDe(k)?.base||k;const o=[],bg=c.bg,q=c.d?mix(nb,"#ffffff",.55):nb,ln=linea(q,bg,c.d,SOL?2.6:1.75),st=nitido(mix(q,bg,c.d?.6:.85),bg,c.d,SOL?5:3),fx=nitido(mix(tx0(c,nb),bg,.8),bg,c.d,SOL?10:5),so=mix(q,bg,c.d?.24:.14),tx=SOL?"#000000":tx0(c,nb);
  const L=(x1,y1,x2,y2,w=1.5,s=ln,d)=>o.push({l:[x1,y1,x2,y2],w,s,d}),B=(x,y,w,h_,r,f,s)=>o.push({r:[x,y,w,h_,r],f,s}),X=(t,x,y,z=22,a="start",f=tx)=>o.push({t,x,y,z,a,f}),tag=(t,x,y)=>{B(x,y-27,t.length*12.5+30,38,19,so);X(t,x+15,y)};
  const rows=(y0,y1,x0=96,x1=960)=>{for(let y=y0;y<=y1;y+=44)L(x0,y,x1,y)};
  B(0,0,PW,18,0,q);
  for(const y of[226,707,1188])B(35,y-13,26,26,13,mix(c.d?"#ffffff":"#17152a",bg,.13));
  if(k==="rayas"){rows(130,PH-60);L(96,18,96,PH,2.2,st)}
  if(k==="cuadros"){for(let y=130,i=0;y<=PH-54;y+=34,i++)L(96,y,946,y,i%5?1.2:2);for(let x=96,i=0;x<=946;x+=34,i++)L(x,130,x,1354,i%5?1.2:2)}
  if(k==="puntos")for(let y=130;y<PH-50;y+=36)L(96,y,962,y,4,nitido(mix(q,bg,.8),bg,c.d,SOL?4:2.4),[.1,35.9]);
  if(k==="cornell"){tag("Ideas clave",96,104);tag("Notas",356,104);rows(174,1086,340);L(326,70,326,1106,2.2,st);L(96,1106,960,1106,2.2,st);tag("Resumen",96,1160);rows(1218,PH-60)}
  if(k==="reunion"){[["Tema",0,96,960],["Con",1,96,512],["Fecha",1,536,960]].forEach(([t,r,a,b])=>{const y=112+r*64;X(t,a,y,21,"start",tx);L(a+t.length*12+14,y+6,b,y+6,1.8,st)});tag("Notas",96,252);rows(310,926);tag("Acuerdos",96,1000);for(let y=1064;y<=1328;y+=66){B(98,y-26,28,28,8,null,st);L(144,y+6,960,y+6)}}
  if(k==="tareas"){tag("Pendientes",96,104);tag("Fecha",806,104);for(let y=180;y<=1340;y+=58){B(98,y-26,28,28,8,null,st);L(144,y+8,780,y+8);L(806,y+8,960,y+8)}}
  if(k==="semana")["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo","Notas"].forEach((t,i)=>{const x=96+(i%2)*440,y=64+(i>>1)*322;B(x,y,424,306,16,null,ln);tag(t,x+16,y+46);for(let j=0;j<5;j++)L(x+18,y+106+j*44,x+406,y+106+j*44)});
  if(k==="journal"){X("Fecha",96,112,21,"start",tx);L(96+5*12+14,118,500,118,1.8,st);X("Energía 1-5",560,112,21,"start",tx);L(560+11*12+14,118,960,118,1.8,st);[["1 · Qué pasó hoy (solo hechos)",200,3],["2 · Qué sentí",450,2],["3 · Qué aprendí o haría distinto",644,3],["4 · Algo que salió bien",894,2],["5 · Lo primero que haré mañana",1088,2]].forEach(([t,y,n])=>{tag(t,96,y);for(let j=1;j<=n;j++)L(96,y+j*56,960,y+j*56)})}
  if(inf?.date&&!["reunion","semana"].includes(k))X(inf.date,960,k==="cornell"?104:k==="tareas"?62:78,20,"end",fx);
  if(inf?.num)X(String(inf.num),960,PH-22,20,"end",fx);
  return o}
const rr=(g,x,y,w,h_,r)=>{g.beginPath();r&&g.roundRect?g.roundRect(x,y,w,h_,r):g.rect(x,y,w,h_)};
function paper(g,k,c,nb,inf){g.save();g.fillStyle=c.bg;rr(g,0,0,PW,PH,inf?.sq?0:20);g.fill();g.clip();g.lineCap="round";
  for(const e of piezas(k,c,nb,inf)){if(e.l){g.strokeStyle=e.s;g.lineWidth=e.w;g.setLineDash(e.d||[]);g.beginPath();g.moveTo(e.l[0],e.l[1]);g.lineTo(e.l[2],e.l[3]);g.stroke()}else if(e.r){rr(g,...e.r);if(e.f){g.fillStyle=e.f;g.fill()}if(e.s){g.setLineDash([]);g.strokeStyle=e.s;g.lineWidth=2.2;g.stroke()}}else{g.fillStyle=e.f;g.textAlign=e.a;g.font=`600 ${e.z}px Figtree,system-ui,sans-serif`;g.fillText(e.t,e.x,e.y)}}g.restore()}
const nbCol=n=>COL[bookOf(n).color]||COL.indigo;
const infOf=(n,p,sq)=>({date:n.created>1e9?new Date(n.created).toLocaleDateString("es-CO",{day:"numeric",month:"short",year:"numeric"}):"",num:n.pages?.length>1&&p?n.pages.indexOf(p.id)+1:0,sq});
/* n nulo: hoja en blanco para que Claude lea solo la letra */
function drawPage(g,p,n,exp,view){if(exp&&SOL){SOL=false;try{return drawPage(g,p,n,exp,view)}finally{SOL=true}}const c=pal(n,exp),ss=p?p.strokes:[];if(n)paper(g,hojaDe(n,p?.id||n.pages?.[0]),c,nbCol(n),infOf(n,p,exp));else{g.fillStyle="#fff";g.fillRect(0,0,PW,PH)}
  const pinta=L=>{for(const k of CAPAS)for(const s of L)if(s.t===k&&(!view||(s.b[0]<view[2]&&s.b[2]>view[0]&&s.b[1]<view[3]&&s.b[3]>view[1])))stroke(g,s,c.d)};
  const m=n&&plantDe(hojaDe(n,p?.id||n.pages?.[0]));if(m)pinta(m.items);pinta(ss)}
/* repinta solo la zona tocada: borrar en una página llena no redibuja todo */
function patch(p,ss){if(!p.bm||p.bmDirty){p.bmDirty=true;return}const b=[1e9,1e9,-1e9,-1e9];for(const s of ss){b[0]=Math.min(b[0],s.b[0]);b[1]=Math.min(b[1],s.b[1]);b[2]=Math.max(b[2],s.b[2]);b[3]=Math.max(b[3],s.b[3])}for(const i of[0,1])b[i]=Math.floor((b[i]-(SOL?8:2))*p.bmS)/p.bmS;for(const i of[2,3])b[i]=Math.ceil((b[i]+(SOL?8:2))*p.bmS)/p.bmS;const g=p.bm.getContext("2d");g.save();g.beginPath();g.rect(b[0],b[1],b[2]-b[0],b[3]-b[1]);g.clip();drawPage(g,p,cur,false,b);g.restore()}

const stage=$("stage"),cb=$("base"),cl=$("live"),gb=cb.getContext("2d"),gl=cl.getContext("2d");
const PG=h("button",{id:"pg",type:"button",hidden:true,title:"Ver las páginas",onclick:()=>paginasDlg()});stage.append(PG);
let V={s:1,x:0,y:0},W=0,H=0,D=1,sel=null,settle;
/* si Android descarta la memoria gráfica, se vuelve a pintar */
for(const c of[cb,cl])c.addEventListener("contextrestored",()=>{for(const p of pages.values())p.bmDirty=true;if(cur)render()});
const top_=i=>i*(PH+GAP);
const plist=()=>cur?cur.pages.map(i=>pages.get(i)).filter(Boolean):[];
function clamp(){const w=PW*V.s,m=W<600?4:12;V.x=w+2*m<=W?(W-w)/2:Math.min(m,Math.max(W-w-m,V.x));const th=(cur.pages.length*(PH+GAP))*V.s+90;V.y=Math.min(m,Math.max(Math.min(m,H-th),V.y))}
function fit(){V.s=Math.min(1,(W-(W<600?8:32))/PW);clamp()}
function bm(p){const want=Math.min(V.s*D,1.9);const zoomed=p.bmS&&Math.abs(p.bmS-want)/want>.02;if(p.bm&&!p.bmDirty&&(!zoomed||gest))return;
  if(!p.bm){p.bm=document.createElement("canvas");p.bm.addEventListener("contextrestored",()=>{p.bmDirty=true;if(cur)render()})}const c=p.bm;c.width=Math.round(PW*want);c.height=Math.round(PH*want);const g=c.getContext("2d");g.scale(want,want);drawPage(g,p,cur);p.bmS=want;p.bmDirty=false}
let gest=false,raf=0,fine=true;
function render(f=true){fine=f;if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})}
function paint(){if(!cur||!W)return;gb.setTransform(D,0,0,D,0,0);gb.clearRect(0,0,W,H);
  plist().forEach((p,i)=>{const y=V.y+top_(i)*V.s,hh=PH*V.s;if(y>H+hh||y+hh<-hh){p.bm=null;p.bmS=0;return}if(y>H||y+hh<0)return;bm(p);
    gb.fillStyle="#00000014";rr(gb,V.x-3,y,PW*V.s+6,hh+6,24*V.s);gb.fill();gb.fillStyle="#00000024";rr(gb,V.x-1,y,PW*V.s+2,hh+2.5,21*V.s);gb.fill();
    if(fine&&!gest&&V.s*D>p.bmS*1.1){gb.save();gb.translate(V.x,y);gb.scale(V.s,V.s);rr(gb,0,0,PW,PH,20);gb.clip();drawPage(gb,p,cur,false,[-V.x/V.s,-y/V.s,(W-V.x)/V.s,(H-y)/V.s]);gb.restore()}
    else gb.drawImage(p.bm,V.x,y,PW*V.s,hh)});
  const a=$("addp"),ay=V.y+top_(cur.pages.length)*V.s;a.style.left=Math.max(8,V.x+PW*V.s/2-80)+"px";a.style.top=ay+8+"px";a.hidden=ay>H;const np=cur.pages.length;PG.hidden=np<2;if(np>1)PG.textContent=`${pagAct()+1} / ${np}`;drawSel()}
function moved(){clamp();render();gest=true;clearTimeout(settle);settle=setTimeout(()=>{gest=false;render()},160)}
new ResizeObserver(()=>{if(!cur)return;const r=stage.getBoundingClientRect();const w0=W;W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,2);if(!W)return;for(const c of[cb,cl]){c.width=Math.round(W*D);c.height=Math.round(H*D)}if(!w0||PW*V.s>W||(PW*V.s>w0-40&&V.s<1))fit();clamp();render()}).observe(stage);
const repaint=()=>{for(const p of pages.values())p.bmDirty=true;thumbs.clear();if(cur){tools();render()}else drawLib()};
matchMedia("(prefers-color-scheme:dark)").addEventListener("change",repaint);new MutationObserver(repaint).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","data-tema"]});

