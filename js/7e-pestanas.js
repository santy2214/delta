"use strict";
/* DELTA. Inicio corto: Hoy y Cuadernos a la vista; pendientes, balance, repaso, respaldo y apariencia en la otra pestaña. */
let pest="inicio";
const PEST=h("div",{id:"pest",className:"segs",role:"group","aria-label":"Secciones del inicio"});$("libmsg").before(PEST);
function pestUI(){document.documentElement.dataset.pest=pest;const k=listo()?[...tareas().values()].filter(z=>!z.done).length:0;
  PEST.replaceChildren(...[["inicio","Inicio"],["mas",k?`Pendientes y más (${k})`:"Pendientes y más"]].map(([id,t])=>h("button",{type:"button","data-p":id,"aria-pressed":String(pest===id),onclick:()=>{pest=id;pestUI();scrollTo(0,0)}},t)))}
const _pendUI2=pendUI;pendUI=function(){_pendUI2();pestUI()};
const _drawLib4=drawLib;drawLib=function(){_drawLib4();pestUI()};
