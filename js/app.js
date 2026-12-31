import * as core from './core.js';
import {parseSheets,parseRest,parseReps} from './rows.js';
import {readXlsx,makeTemplate,SAMPLE} from './xlsx.js';
import {FIGURES,figureSvg,matchFigure,defaultUnit} from './figures.js';
import * as store from './store.js';
import * as sound from './sound.js';

const $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const DAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const num=n=>String(Math.round(n*100)/100).replace('.',',');
const mmss=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const kg=w=>w?`${num(w)} kg`:'sin peso';
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const setText=d=>d.unit==='secs'?`${d.reps} s${d.weight?` con ${num(d.weight)} kg`:''}`:d.weight?`${d.reps} × ${num(d.weight)} kg`:`${d.reps} reps`;
const goal=e=>`${e.sets} × ${esc(e.target||e.reps)}${e.unit==='secs'?' s':''}`;
const still=matchMedia('(prefers-reduced-motion:reduce)');

let state=store.load();
let view={tab:'hoy',train:false,dayId:null,editDay:null,shown:30};
let endUntil=0;

let failed=false;
function save(){failed=!store.save(state);if(failed)toast('No se pudo guardar: el teléfono no tiene espacio o la navegación es privada.',6000)}
let toastT;
function toast(t,ms=3200){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms)}
const okToast=t=>{if(!failed)toast(t)}; // no tapa el aviso de que no se guardó
const pic=(e,move=false)=>e.photo&&store.photos.has(e.photo)?`<img src="${store.photos.get(e.photo)}" alt="${esc(e.name)}">`:figureSvg(e.figure??matchFigure(e.name),move&&state.settings.move&&!still.matches);
const plan=e=>`${goal(e)} · ${kg(e.weight)} · descanso ${mmss(e.rest)}`;
const usedPhotos=()=>new Set([...state.days.flatMap(d=>d.exercises),...(state.session?.exercises??[])].map(e=>e.photo).filter(Boolean));

/* ---------- pantallas ---------- */
function render(){
  const s=state.session;
  if(view.train&&!s) view.train=false;
  app.className=view.train?'full':''; $('#nav').hidden=view.train;
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===view.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  app.innerHTML=view.train?trainView(s):`<div class="bar"><img class="logo" src="icons/logo.svg" alt="1•paso"><button class="bare" data-act="tab" data-v="config" aria-label="Configuración"${view.tab==='config'?' aria-current="page"':''}>${GEAR}</button></div>`+(view.tab==='config'?configView():view.tab==='hoy'?todayView():view.tab==='rutina'?(view.editDay&&dayBy(view.editDay)?dayView(dayBy(view.editDay)):routineView()):historyView());
  if(view.train) paintClock();
  wake();
}
const dayBy=id=>state.days.find(d=>d.id===id);
const go=(o)=>{if(!failed)$('#toast').hidden=true;view={...view,...o};render();scrollTo(0,0)};

const emptyRoutine=()=>`<div class="hero">${figureSvg('squat')}</div>
  <p>Todavía no tienes una rutina. Créala aquí o súbela desde un Excel.</p>
  <div class="stack"><button class="main" data-act="newDay">Crear mi rutina</button>
  <button class="wide" data-act="pickXlsx">Subir desde Excel</button>
  <button class="wide line" data-act="template">Descargar plantilla de Excel</button>
  <button class="wide bare" data-act="sample">Probar con una rutina de ejemplo</button></div>`;

function todayView(){
  const now=new Date(), date=now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'});
  const s=state.session;
  if(!state.days.length&&!s) return `<header class="top"><div><h1>Hola</h1><p class="dim">${date}</p></div></header>${emptyRoutine()}`;
  const day=s?{id:s.dayId,name:s.dayName,exercises:s.exercises}:dayBy(view.dayId)??core.pickDay(state,now);
  const doneToday=state.history.some(w=>w.dayId===day.id&&new Date(w.end).toDateString()===now.toDateString());
  const go=s?`<div class="panel stack"><b>Entrenamiento en curso: ${esc(s.dayName)}</b><button class="main" data-act="resume">Continuar</button></div>`
    :day.exercises.length?`<button class="main" data-act="start" data-id="${esc(day.id)}">Iniciar</button>`
    :`<button class="wide" data-act="openDay" data-id="${esc(day.id)}">Agregar ejercicios a este día</button>`;
  return `<header class="top"><div><h1>${esc(day.name)}</h1><p class="dim">${date}${doneToday?' · ya lo entrenaste hoy':''}</p></div></header>
  ${state.days.length>1&&!s?`<div class="chips" role="group" aria-label="Elegir día">${state.days.map(d=>`<button data-act="chooseDay" data-id="${esc(d.id)}" aria-pressed="${d===day}">${esc(d.name)}</button>`).join('')}</div>`:''}
  ${go}<ul class="exs" style="margin-top:14px">${day.exercises.map(e=>`<li><div class="pic">${pic(e)}</div><div class="grow"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div></li>`).join('')}</ul>`;
}

function routineView(){
  if(!state.days.length) return `<header class="top"><h1>Rutina</h1></header>${emptyRoutine()}`;
  return `<header class="top"><h1>Rutina</h1></header>
  <ul class="exs">${state.days.map((d,i)=>`<li><div class="pic">${d.exercises[0]?pic(d.exercises[0]):figureSvg('generic')}</div><button class="bare grow" style="text-align:left;color:inherit" data-act="openDay" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><span class="dim" style="font-weight:400">${plural(d.exercises.length,'ejercicio','ejercicios')}${d.weekday===null?'':' · '+DAYS[d.weekday]}</span></button>${i?`<button class="bare" data-act="moveDay" data-i="${i}" aria-label="Subir ${esc(d.name)}">↑</button>`:''}</li>`).join('')}</ul>
  <div class="stack" style="margin-top:14px"><button class="wide" data-act="newDay">Agregar día</button>
  <button class="wide" data-act="pickXlsx">Subir desde Excel</button>
  <button class="wide line" data-act="template">Descargar plantilla de Excel</button></div>`;
}

function dayView(d){
  return `<button class="bare" data-act="closeDay" style="margin-left:-10px">← Rutina</button>
  <div class="stack"><label>Nombre del día<input id="day-name" maxlength="80" value="${esc(d.name)}" autocomplete="off"></label>
  <label>Día de la semana<select id="day-week"><option value="">Sin día fijo (por turnos)</option>${[1,2,3,4,5,6,0].map(i=>`<option value="${i}"${d.weekday===i?' selected':''}>${DAYS[i]}</option>`).join('')}</select></label></div>
  <h2>Ejercicios</h2>
  <ul class="exs">${d.exercises.map((e,i)=>`<li><button class="pic" data-act="editEx" data-i="${i}" aria-label="Editar ${esc(e.name)}">${pic(e)}</button><div class="grow" data-act="editEx" data-i="${i}"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div>${i?`<button class="bare" data-act="moveEx" data-i="${i}" aria-label="Subir ${esc(e.name)}">↑</button>`:''}</li>`).join('')||'<li class="dim">Agrega el primer ejercicio de este día.</li>'}</ul>
  <div class="stack" style="margin-top:14px"><button class="main" data-act="editEx" data-i="-1">Agregar ejercicio</button>
  <button class="wide bare danger" data-act="delDay">Borrar este día</button></div>`;
}

function trainView(s){
  const e=s.exercises[s.index], all=core.isComplete(s), last=core.lastDone(state,e.name);
  const step=(k,label,val,mode)=>`<div class="step"><label for="in-${k}">${label}</label><input id="in-${k}" data-in="${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" value="${val}"><div><button data-act="step" data-k="${k}" data-d="-1" aria-label="Menos ${label}">−</button><button data-act="step" data-k="${k}" data-d="1" aria-label="Más ${label}">+</button></div></div>`;
  return `<div class="train"><div class="row"><button class="bare" data-act="minimize" style="margin-left:-10px">← Salir</button><span class="grow dim" style="text-align:center">Ejercicio ${s.index+1} de ${s.exercises.length}</span><button data-act="finish">Terminar</button></div>
  <div class="hero">${pic(e,true)}</div>
  <div class="row"><div class="grow"><h1>${esc(e.name)}</h1><p class="dim">Meta: ${goal(e)}${last?` · Última vez: ${last.done.slice(0,5).map(setText).join(', ')}`:''}</p></div></div>
  <div class="sets">${e.done.map((d,i)=>`<button data-act="editSet" data-i="${i}" aria-label="Corregir serie ${i+1}">${i+1}. ${setText(d)}</button>`).join('')}${Array.from({length:Math.max(0,e.sets-e.done.length)},(_,i)=>`<span class="todo${i?'':' now'}">Serie ${e.done.length+i+1}</span>`).join('')}${e.sets<20?'<button class="bare" data-act="addSet">+ serie</button>':''}</div>
  ${all?`<div class="panel stack"><h2 style="margin:0">¡Completaste todo!</h2><button class="main" data-act="saveWorkout">Guardar entrenamiento</button></div>`
  :`<button class="clock" id="clock" data-act="clock"><svg viewBox="0 0 100 100" aria-hidden="true"><circle id="arc" cx="50" cy="50" r="40" pathLength="100"/></svg><strong id="c-main"></strong><span id="c-sub"></span></button>`}
  <div class="steps">${step('reps',e.unit==='secs'?'Segundos':'Reps',e.reps,'numeric')}${step('weight','Peso (kg)',num(e.weight),'decimal')}${step('rest','Descanso (s)',e.rest,'numeric')}</div>
  <div class="row"><button class="grow line" data-act="nav" data-d="-1"${s.index?'':' disabled hidden'}>← Anterior</button><button class="grow line" data-act="nav" data-d="1"${s.index<s.exercises.length-1?'':' disabled hidden'}>Siguiente →</button>${s.order.length?'<button class="bare" data-act="undo">Deshacer</button>':''}</div></div>`;
}

function paintClock(){
  const c=$('#clock'),s=state.session; if(!c||!s) return;
  const e=s.exercises[s.index], now=Date.now(), rest=s.restEnd!==null, w=s.work, prep=w&&now<w.start, secs=e.unit==='secs';
  const until=t=>Math.max(0,Math.ceil((t-now)/1000)), left=rest?until(s.restEnd):0;
  c.classList.toggle('rest',rest); c.classList.toggle('end',!!prep||(!rest&&!w&&now<endUntil));
  const full=e.done.length>=e.sets;
  const main=rest?mmss(left):prep?String(until(w.start)):w?mmss(until(w.end)):full?'Listo':secs?mmss(e.reps):`${e.done.length+1}/${e.sets}`;
  const sub=rest?'Descansa. Toca para saltar':prep?'Prepárate. Toca para cancelar':w?'¡Aguanta! Toca para parar':full?'Elige otro ejercicio':secs?`Serie ${e.done.length+1} de ${e.sets}. Toca para empezar`:now<endUntil?'¡A la serie!':'Toca al terminar la serie';
  if($('#c-main').textContent!==main) $('#c-main').textContent=main;
  if($('#c-sub').textContent!==sub) $('#c-sub').textContent=sub;
  const pct=rest?(s.restEnd-now)/10/s.restTotal:w&&!prep?(w.end-now)/10/w.secs:0;
  $('#arc').style.strokeDasharray=`${Math.max(0,Math.min(100,pct))} 100`;
  $('#arc').style.opacity=pct>0?1:0;
}

function historyView(){
  const list=[...state.history].reverse();
  return `<header class="top"><h1>Historial</h1></header>
  ${list.length?`<ul class="stack">${list.slice(0,view.shown).map(w=>`<li class="panel"><details><summary><b>${esc(w.dayName)}</b><br><span class="dim">${new Date(w.start).toLocaleDateString('es',{weekday:'short',day:'numeric',month:'short',year:'numeric'})} · ${plural(w.exercises.reduce((a,e)=>a+e.done.length,0),'serie','series')} · ${Math.max(1,Math.round((w.end-w.start)/60000))} min</span></summary>
  ${w.exercises.map(e=>`<p><b>${esc(e.name)}</b><br><span class="dim">${e.done.map(setText).join(' · ')}</span></p>`).join('')}<button class="bare danger" data-act="delWorkout" data-id="${esc(w.id)}">Borrar</button></details></li>`).join('')}</ul>${list.length>view.shown?'<button class="wide" data-act="more" style="margin-top:12px">Ver más</button>':''}`
  :`<div class="hero">${figureSvg('deadlift')}</div><p>Aquí verás tus entrenamientos cuando termines el primero.</p>`}`;
}

const GEAR=`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6.6" stroke-width="2.4"/><circle cx="12" cy="12" r="2.4" stroke-width="2"/><path stroke-width="3.6" d="${[0,45,90,135,180,225,270,315].map(d=>{const a=d*Math.PI/180,p=r=>`${(12+r*Math.cos(a)).toFixed(2)} ${(12+r*Math.sin(a)).toFixed(2)}`;return `M${p(7.6)}L${p(10.6)}`}).join('')}"/></svg>`;
function configView(){
  const c=state.settings;
  const pick=(k,label,fmt)=>`<label class="opt"><span>${label}</span><select data-set="${k}">${core.CHOICES[k].map(v=>`<option value="${v}"${v===c[k]?' selected':''}>${fmt(v)}</option>`).join('')}</select></label>`;
  const flag=(k,label,note)=>`<label class="opt"><span>${label}<small>${note}</small></span><input type="checkbox" role="switch" data-set="${k}"${c[k]?' checked':''}></label>`;
  return `<header class="top"><h1>Configuración</h1></header>
  <h2>Entrenamiento</h2><div class="panel opts">${pick('rest','Descanso de los ejercicios nuevos',mmss)}${pick('prep','Preparación del contrarreloj',v=>`${v} s`)}${pick('step','Botones + y − del peso',v=>`${num(v)} kg`)}${flag('move','Dibujos animados','Al entrenar')}${flag('awake','Pantalla encendida','Al entrenar. Si se apaga, la alarma puede no sonar')}</div>
  <h2>Sonido</h2><div class="panel opts">${flag('alarm','Alarma','Al terminar el descanso y el contrarreloj')}<button class="wide" data-act="testSound">Probar el sonido</button><p class="dim">Mientras suena, súbelo con los botones de volumen del iPhone. Con el teléfono en silencio puede no oírse.</p></div>
  <h2>Copia de seguridad</h2><p class="dim">Tus datos están solo en este teléfono. Guarda una copia de vez en cuando.</p>
  <div class="stack"><button class="wide" data-act="export">Guardar una copia</button><button class="wide line" data-act="pickBackup">Restaurar una copia</button><button class="wide bare danger" data-act="wipe">Borrar todos mis datos</button></div>`;
}

/* ---------- diálogos ---------- */
let dlgActs={};
function openDlg(html,acts={}){dlgActs=acts;dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const closeDlg=()=>dlg.close();
function ask(title,text,buttons){
  openDlg(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="stack" style="margin-top:16px">${buttons.map((b,i)=>`<button class="wide ${b.cls??''}" data-dlg="b${i}">${esc(b.label)}</button>`).join('')}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,
    Object.fromEntries(buttons.map((b,i)=>['b'+i,()=>{closeDlg();b.run()}])));
}

let draft=null;
function editExercise(day,i){
  const e=i<0?{id:core.uid(),name:'',sets:3,reps:10,target:'10',unit:'reps',weight:0,rest:state.settings.rest,figure:null,photo:null}:day.exercises[i];
  draft={figure:e.figure,photo:e.photo,newPhoto:null};
  const list=()=>dayBy(day.id)?.exercises??[]; // otra pestaña pudo cambiar la rutina
  openDlg(`<h2>${i<0?'Nuevo ejercicio':'Editar ejercicio'}</h2><div class="stack">
  <div class="hero" id="ex-pic" style="height:150px;margin:0"></div>
  <div class="row"><button class="grow" data-dlg="figs">Elegir dibujo</button><button class="grow" data-dlg="photo">Usar mi foto</button></div>
  <div class="figs" id="ex-figs" hidden><button data-dlg="fig" data-k="">Automático según el nombre</button>${Object.entries(FIGURES).map(([k,f])=>`<button data-dlg="fig" data-k="${k}">${figureSvg(k)}${f.label}</button>`).join('')}</div>
  <label>Nombre<input id="ex-name" maxlength="80" value="${esc(e.name)}" placeholder="Press de banca" autocomplete="off"></label>
  <label>Se mide por<select id="ex-unit"><option value="reps">Repeticiones</option><option value="secs">Tiempo (contrarreloj)</option></select></label>
  <div class="grid4"><label>Series<input id="ex-sets" inputmode="numeric" value="${e.sets}"></label><label><span id="ex-reps-l"></span><input id="ex-reps" value="${esc(e.target||e.reps)}" autocomplete="off"></label><label>Peso (kg)<input id="ex-weight" inputmode="decimal" value="${num(e.weight)}"></label><label>Descanso (segundos)<input id="ex-rest" inputmode="numeric" value="${e.rest}"></label></div>
  <p class="err" id="ex-err" role="alert" hidden></p>
  <button class="main" data-dlg="save">Guardar</button>${i<0?'':'<button class="wide bare danger" data-dlg="del">Borrar ejercicio</button>'}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,{
    figs(){const f=$('#ex-figs');f.hidden=!f.hidden},
    fig(b){draft={figure:b.dataset.k||null,photo:null,newPhoto:null};$('#ex-figs').hidden=true;paintDraft()},
    photo(){$('#f-photo').click()},
    del(){closeDlg();const at=list().findIndex(x=>x.id===e.id);if(at>=0)list().splice(at,1);save();render();okToast(`Borraste ${e.name}.`)},
    async save(){
      const fail=m=>{const p=$('#ex-err');p.textContent=m;p.hidden=false;p.scrollIntoView({block:'nearest'})};
      const name=$('#ex-name').value.trim(),sets=core.parseNum($('#ex-sets').value),reps=parseReps($('#ex-reps').value),wt=$('#ex-weight').value.trim(),weight=wt?core.parseNum(wt):0,rest=parseRest($('#ex-rest').value,90);
      if(!dayBy(day.id)) return fail('Este día ya no existe en tu rutina.');
      if(!name) return fail('Escribe el nombre del ejercicio.');
      if(!(Number.isInteger(sets)&&sets>=1&&sets<=20)) return fail('Series debe ser un número entre 1 y 20.');
      if(!reps||reps.date) return fail($('#ex-unit').value==='secs'?'Revisa el tiempo, en segundos, por ejemplo 30.':'Reps debe ser un número (10) o un rango (8-12).');
      if(!(weight>=0&&weight<=2000)) return fail('Revisa el peso, por ejemplo 12,5.');
      if(!(rest>=0&&rest<=3600)) return fail('Revisa el descanso, en segundos, por ejemplo 90.');
      const d=draft;
      if(d.newPhoto){const id=core.uid();try{await store.putPhoto(id,d.newPhoto);d.photo=id;d.newPhoto=null}catch(x){return fail(x.message||'No se pudo guardar la foto.')}}
      const next={id:e.id,name,sets,unit:$('#ex-unit').value,...reps,weight,weightAt:weight===e.weight?e.weightAt??0:Date.now(),rest,figure:d.figure,photo:d.photo};
      const at=list().findIndex(x=>x.id===e.id);
      if(at<0) list().push(next); else list()[at]=next;
      save();closeDlg();render();
    }});
  paintDraft();
  const unit=$('#ex-unit'),label=()=>{$('#ex-reps-l').textContent=unit.value==='secs'?'Segundos por serie':'Reps (10 o 8-12)'};
  let chosen=i>=0; // si ya eligió la medida, el nombre no se la cambia
  const setUnit=u=>{if(u===unit.value)return;const r=$('#ex-reps');if(r.value===(u==='secs'?'10':'30'))r.value=u==='secs'?'30':'10';unit.value=u;label()};
  unit.value=e.unit==='secs'?'secs':'reps';label();
  unit.addEventListener('change',()=>{chosen=true;const u=unit.value;unit.value=u==='secs'?'reps':'secs';setUnit(u)});
  $('#ex-name').addEventListener('input',()=>{paintDraft();if(!chosen)setUnit(defaultUnit($('#ex-name').value))});
}
function paintDraft(){const p=$('#ex-pic');if(p) p.innerHTML=draft.newPhoto?`<img src="${draft.newPhoto}" alt="Tu foto">`:pic({name:$('#ex-name').value,...draft},true)}

function editSet(i){
  const s=state.session,x=s.index,e=s.exercises[x],d=e.done[i]; if(!d) return;
  const live=()=>state.session?.start===s.start?state.session.exercises[x].done[i]:null;
  openDlg(`<h2>Serie ${i+1} de ${esc(e.name)}</h2><div class="stack"><div class="grid4"><label>${d.unit==='secs'?'Segundos':'Reps'}<input id="set-reps" inputmode="numeric" value="${d.reps}"></label><label>Peso (kg)<input id="set-weight" inputmode="decimal" value="${num(d.weight)}"></label></div><p class="err" id="set-err" hidden>Revisa los números.</p><button class="main" data-dlg="save">Guardar</button><button class="wide bare danger" data-dlg="del">Borrar serie</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{
    save(){const r=core.parseNum($('#set-reps').value),w=core.parseNum($('#set-weight').value||'0');if(!(Number.isInteger(r)&&r>=0&&r<=1000&&w>=0&&w<=2000)){$('#set-err').hidden=false;return}const v=live();if(v){v.reps=r;v.weight=w}save();closeDlg();render()},
    del(){if(live())core.removeSet(state.session,x,i);save();closeDlg();render()}});
}

/* ---------- archivos ---------- */
async function saveFile(name,blob){
  try{
    if(window.claude?.use){const d=await window.claude.use('downloads');if(!d)return toast('Aquí no se pueden descargar archivos.');await d.save({filename:name,data:blob});return}
    const file=new File([blob],name,{type:blob.type});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }catch(x){if(x?.name!=='AbortError'&&x?.code!=='declined')toast('No se pudo guardar el archivo.')}
}
async function importXlsx(file){
  let r;
  try{if(file.size>1e7)throw new Error('El archivo es demasiado grande para ser una rutina.');r=parseSheets(readXlsx(await file.arrayBuffer()))}
  catch(x){return ask('No se pudo leer el Excel',x.message,[{label:'Descargar plantilla',run:acts.template}])}
  const n=r.days.reduce((a,d)=>a+d.exercises.length,0);
  const errs=r.errors.length?`<h2>${plural(r.errors.length,'fila con problemas','filas con problemas')}</h2><ul class="err">${r.errors.slice(0,20).map(e=>`<li>${e.row?`Fila ${e.row}${e.sheet?` (${esc(e.sheet)})`:''}: `:''}${esc(e.message)}</li>`).join('')}</ul>${n?'<p class="dim">Si guardas ahora, esas filas quedan fuera.</p>':''}`:'';
  if(!n) return openDlg(`<h2>No pude importar la rutina</h2>${errs}<div class="stack" style="margin-top:16px"><button class="wide" data-dlg="tpl">Descargar plantilla</button><button class="wide bare" data-dlg="close">Cerrar</button></div>`,{tpl(){closeDlg();acts.template()}});
  const old=state.days.length;
  openDlg(`<h2>Así quedó tu rutina</h2><p class="dim">${plural(r.days.length,'día','días')}, ${plural(n,'ejercicio','ejercicios')}</p>${errs}${r.days.map(d=>`<h2>${esc(d.name)}</h2><ul class="exs">${d.exercises.map(e=>`<li><div class="pic">${pic(e)}</div><div class="grow"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div></li>`).join('')}</ul>`).join('')}
  <div class="stack" style="margin-top:16px"><button class="main" data-dlg="add">${old?'Agregar a mi rutina':'Guardar rutina'}</button>${old?'<button class="wide danger" data-dlg="replace">Reemplazar mi rutina actual</button>':''}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,{
    add(){apply(false)},replace(){apply(true)}});
  function apply(replace){
    // Conserva la imagen que ya habías elegido para el mismo ejercicio.
    const pics=new Map(state.days.flatMap(d=>d.exercises).filter(e=>e.photo||e.figure).map(e=>[core.norm(e.name),e]));
    for(const e of r.days.flatMap(d=>d.exercises)){const p=pics.get(core.norm(e.name));if(p){e.photo=p.photo;e.figure=p.figure}if(e.weight)e.weightAt=Date.now()}
    state.days=replace?r.days:[...state.days,...r.days];save();closeDlg();go({tab:'rutina',editDay:null,dayId:null});okToast('Rutina guardada.');
  }
}
async function importBackup(file){
  let b;
  try{b=core.checkBackup(JSON.parse(await file.text()))}catch(x){return ask('No se pudo restaurar',x instanceof SyntaxError?'Este archivo no es una copia válida de la app.':x.message,[])}
  ask('Restaurar copia',`La copia tiene ${plural(b.state.days.length,'día','días')} de rutina y ${plural(b.state.history.length,'entrenamiento','entrenamientos')}. Reemplazará todo lo que hay ahora en la app.`,[{label:'Reemplazar todo',cls:'danger',async run(){
    let ok=true;
    try{for(const [k,v] of Object.entries(b.photos))await store.putPhoto(k,v)}catch{ok=false}
    state=store.upgrade(b.state);save();go({tab:'hoy',editDay:null,dayId:null});okToast(ok?'Copia restaurada.':'Copia restaurada, pero no se pudieron guardar sus fotos.');
  }}]);
}

/* ---------- aviso y pantalla encendida ---------- */
let lock=null,holding=false;
async function wake(){
  if(!view.train||!state.settings.awake){lock?.release().catch(()=>{});lock=null;return}
  if((lock&&!lock.released)||document.visibilityState!=='visible') return;
  try{const l=await navigator.wakeLock?.request('screen');if(l){if(view.train&&(!lock||lock.released))lock=l;else l.release()}}catch{}
}
const alarm=notes=>{if(state.settings.alarm)sound.ring(notes)};
setInterval(()=>{
  const s=state.session; if(!s) return;
  const i=s.index,go=s.work&&Date.now()>=s.work.start;
  if(go&&!holding) alarm(sound.START); // empieza la cuenta
  holding=!!go;
  if(core.finishWork(s,Date.now())){holding=false;save();alarm();if(view.train)refreshTrain(s.index!==i||core.isComplete(s));else toast('¡Tiempo! Serie guardada.')}
  else if(core.finishRest(s,Date.now())){endUntil=Date.now()+3500;save();alarm();if(view.train)refreshTrain(s.index!==i);else toast('Terminó el descanso.')}
  else if(view.train) paintClock();
},250);
// Si está escribiendo un número, no se lo borramos al terminar el descanso, salvo que toque otro ejercicio.
let stale=false;
function refreshTrain(moved){if(!moved&&document.activeElement?.dataset?.in){stale=true;paintClock()}else{stale=false;render()}}

/* ---------- acciones ---------- */
const LIMIT={reps:[1,1000,1],weight:[0,2000,2.5],rest:[0,3600,15]};
function setValue(k,v){
  const s=state.session,e=s.exercises[s.index];
  if(k==='rest'){
    e.rest=v;
    const r=dayBy(s.dayId)?.exercises.find(x=>x.id===e.id);if(r)r.rest=v;
  }else e[k]=v;
  save();
}
// Mientras se escribe, el descanso en curso no cambia: "1" camino a "120" lo terminaría.
function commitRest(){if(state.session){core.applyRest(state.session);save();paintClock()}}
const acts={
  tab(b){go({tab:b.dataset.v,editDay:null,dayId:null})},
  chooseDay(b){view.dayId=b.dataset.id;const x=$('.chips').scrollLeft;render();$('.chips').scrollLeft=x},
  start(b){if(state.session)return acts.resume();if(!dayBy(b.dataset.id)?.exercises.length)return;sound.unlock();core.startSession(state,b.dataset.id,Date.now());save();go({train:true})},
  resume(){sound.unlock();go({train:true})},
  minimize(){go({train:false,tab:'hoy'})},
  // Un toque para saltar que llega justo cuando el descanso terminó no es una serie.
  clock(){if(endUntil-Date.now()>2700)return;sound.unlock();const r=core.tapClock(state.session,Date.now(),state.settings.prep);if(r==='ignored')return;sound.hush();endUntil=0;navigator.vibrate?.(40);save();render()},
  undo(){if(core.undoSet(state.session)){save();render();okToast('Quitaste la última serie.')}},
  addSet(){state.session.exercises[state.session.index].sets++;save();render()},
  nav(b){const s=state.session;core.stopWork(s);s.index=Math.min(s.exercises.length-1,Math.max(0,s.index+ +b.dataset.d));save();go({})},
  editSet(b){editSet(+b.dataset.i)},
  step(b){const k=b.dataset.k,[lo,hi]=LIMIT[k],by=k==='weight'?state.settings.step:LIMIT[k][2],s=state.session,e=s.exercises[s.index],v=Math.min(hi,Math.max(lo,e[k]+(k==='reps'&&e.unit==='secs'?5:by)*b.dataset.d));setValue(k,v);const i=$('#in-'+k);i.value=num(v);if(k==='rest')commitRest()},
  finish(){
    const n=state.session.order.length;
    if(!n) return ask('Salir sin guardar','Todavía no marcaste ninguna serie.',[{label:'Cancelar entrenamiento',cls:'danger',run(){state.session=null;save();go({train:false})}}]);
    ask('¿Terminar el entrenamiento?',`Llevas ${plural(n,'serie marcada','series marcadas')}.`,[{label:'Guardar entrenamiento',cls:'main',run:acts.saveWorkout},{label:'Descartar todo',cls:'danger',run(){state.session=null;save();go({train:false})}}]);
  },
  saveWorkout(){const w=core.finishSession(state,Date.now());save();go({train:false,tab:'historial',dayId:null});okToast(w?'Entrenamiento guardado.':'No había series para guardar.')},
  newDay(){const d={id:core.uid(),name:`Día ${state.days.length+1}`,weekday:null,exercises:[]};state.days.push(d);save();go({tab:'rutina',editDay:d.id});$('#day-name').select()},
  openDay(b){go({tab:'rutina',editDay:b.dataset.id})},
  closeDay(){go({editDay:null})},
  moveDay(b){const i=+b.dataset.i;state.days.splice(i-1,0,...state.days.splice(i,1));save();render()},
  moveEx(b){const i=+b.dataset.i,x=dayBy(view.editDay).exercises;x.splice(i-1,0,...x.splice(i,1));save();render()},
  editEx(b){editExercise(dayBy(view.editDay),+b.dataset.i)},
  delDay(){const d=dayBy(view.editDay);ask(`¿Borrar "${d.name}"?`,'Se borra el día con sus ejercicios. Tu historial se conserva.',[{label:'Borrar día',cls:'danger',run(){state.days=state.days.filter(x=>x.id!==d.id);save();go({editDay:null})}}])},
  delWorkout(b){ask('¿Borrar este entrenamiento?','No se puede deshacer.',[{label:'Borrar',cls:'danger',run(){state.history=state.history.filter(w=>w.id!==b.dataset.id);save();render()}}])},
  wipe(){ask('¿Borrar todos tus datos?','Se borran tu rutina, tu historial, tus fotos y tu configuración. No se puede deshacer. Si dudas, guarda una copia antes.',[{label:'Borrar todo',cls:'danger',run(){state=core.emptyState();save();store.clearPhotos();go({tab:'hoy',editDay:null,dayId:null});okToast('Se borró todo.')}}])},
  testSound(){sound.unlock();sound.ring()},
  more(){view.shown+=30;render()},
  pickXlsx(){$('#f-xlsx').click()},
  pickBackup(){$('#f-backup').click()},
  template(){saveFile('plantilla-rutina.xlsx',new Blob([makeTemplate()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))},
  sample(){state.days=parseSheets([{name:'',rows:SAMPLE}]).days;save();go({tab:'hoy'})},
  export(){const used=usedPhotos(),d=new Date(),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
    saveFile(`1paso-copia-${day}.json`,new Blob([JSON.stringify({state:{...state,session:null},photos:Object.fromEntries([...store.photos].filter(([k])=>used.has(k)))})],{type:'application/json'}))},
};
document.addEventListener('click',ev=>{
  if(document.activeElement?.id==='in-rest')commitRest(); // en iPhone un botón no quita el foco
  const b=ev.target.closest('[data-act],[data-dlg]'); if(!b) return;
  if(b.dataset.dlg) return b.dataset.dlg==='close'?closeDlg():dlgActs[b.dataset.dlg]?.(b);
  acts[b.dataset.act]?.(b);
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.dataset.in&&state.session){const k=t.dataset.in,[lo,hi]=LIMIT[k],v=core.parseNum(t.value);if(v>=lo&&v<=hi&&(k==='weight'||Number.isInteger(v)))setValue(k,v)}
  const d=view.editDay&&dayBy(view.editDay);
  if(d&&t.id==='day-name'&&t.value.trim()){d.name=t.value.trim();save()}
  if(d&&t.id==='day-week'){d.weekday=t.value===''?null:+t.value;save()}
});
document.addEventListener('change',ev=>{
  const k=ev.target.dataset?.set;if(k){state.settings[k]=ev.target.type==='checkbox'?ev.target.checked:+ev.target.value;save();return}
  if(ev.target.id==='in-rest')commitRest()});
document.addEventListener('focusin',ev=>{if(ev.target.dataset?.in)ev.target.select()});
document.addEventListener('focusout',ev=>{
  const k=ev.target.dataset?.in; if(!k||!state.session) return;
  ev.target.value=num(state.session.exercises[state.session.index][k]);
  if(stale) setTimeout(()=>{if(stale&&view.train)refreshTrain()},300); // después del toque que quitó el foco
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.dataset?.in)ev.target.blur()});
const onFile=(id,fn)=>$(id).addEventListener('change',ev=>{const f=ev.target.files[0];ev.target.value='';if(f)fn(f)});
onFile('#f-xlsx',importXlsx); onFile('#f-backup',importBackup);
onFile('#f-photo',async f=>{const d=draft;try{const p=await store.shrink(f);if(draft===d&&dlg.open){draft={figure:d.figure,photo:null,newPhoto:p};paintDraft()}}catch(x){const p=$('#ex-err');if(p){p.textContent=x.message;p.hidden=false}}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(view.train){wake();paintClock()}else if(view.tab==='hoy'&&!dlg.open)render()}});
store.onOtherTab(()=>{state=store.load();if(dlg.open)dlg.addEventListener('close',render,{once:true});else render()});

const cover=$('#cover');
cover.addEventListener('click',()=>cover.remove());
cover.addEventListener('animationend',ev=>{if(ev.target===cover)cover.remove()});
if(state.session){view.train=true;cover.remove()} // en pleno entrenamiento, directo al reloj
render();
store.openPhotos(usedPhotos()).then(()=>{if(store.photos.size&&!dlg.open&&!document.activeElement?.matches('input,select'))render()});
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&window.top===window) navigator.serviceWorker.register('sw.js').catch(()=>{});
