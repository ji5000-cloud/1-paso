import * as core from './core.js';
import {parseSheets,parseRest,parseReps} from './rows.js';
import {readXlsx,makeTemplate,SAMPLE} from './xlsx.js';
import {FIGURES,figureSvg,matchFigure,defaultUnit} from './figures.js';
import * as store from './store.js';
import * as sound from './sound.js';
import * as push from './push.js';
import * as nat from './nativo.js';
import {GUIDES,CLIPS,clip,poster} from './guias.js';
import * as cloud from './cloud.js';
import {merge,forCloud} from './merge.js';
import {TERMS,LEGAL} from './legal.js';
import {TOUR} from './tour.js';
import {weekGoals,medals,newMedals,records,streak,weekDays,reminders,notice,weekReport} from './goals.js';
import {tipFor} from './tips.js';
import {VERSION,DATE,NEWS} from './version.js';

const $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const DAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const num=n=>String(Math.round(n*100)/100).replace('.',',');
const mmss=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const kg=w=>w?`${num(w)} kg`:'sin peso';
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const setText=d=>d.unit==='secs'?`${core.duration(d.reps)}${d.weight?` con ${num(d.weight)} kg`:''}`:d.weight?`${d.reps} × ${num(d.weight)} kg`:`${d.reps} reps`;
const goal=e=>`${e.sets} × ${e.unit!=='secs'?esc(e.target||e.reps):/^\d+$/.test(e.target??'')?core.duration(+e.target):esc(e.target||e.reps)+' s'}`;
const still=matchMedia('(prefers-reduced-motion:reduce)');

let state=store.load();
let view={tab:'hoy',train:false,dayId:null,editDay:null,sub:null,shown:30,pupil:null,entry:null,profe:false};
let endUntil=0;

let failed=false;
function save(){state.editedAt=Date.now();failed=!store.save(state);push.mirror(state);setAlarm();soon();if(failed)toast('No se pudo guardar: el teléfono no tiene espacio o la navegación es privada.',6000)}
let toastT;
function toast(t,ms=3200){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms)}
// En Android instalado, el teléfono toca la alarma aunque la app esté detrás o la pantalla bloqueada.
function setAlarm(){
  if(!nat.native) return;
  const s=state.session,c=state.settings,rest=s?.restEnd!=null,at=rest?s.restEnd:s?.work?.end;
  nat.alarmAt(at>Date.now()?{at,title:rest?'Terminó el descanso':'¡Tiempo!',body:rest?'A la siguiente serie.':'Terminó el contrarreloj.',sound:c.sound?c[rest?'restAlarm':'workAlarm']:''}:null);
}
const okToast=t=>{if(!failed)toast(t)}; // no tapa el aviso de que no se guardó
const pic=(e,move=false)=>e.photo&&store.photos.has(e.photo)?`<img src="${store.photos.get(e.photo)}" alt="${esc(e.name)}">`:drawn(e.figure??matchFigure(e.name),move&&!still.matches);
// Animación 3D si existe; si no, o si no se pudo bajar, el dibujo.
const drawn=(k,move)=>CLIPS.has(k)?`<img class="clip" loading="lazy" decoding="async" data-fig="${k}" src="${move?clip(k):poster(k)}"${move?` style="background-image:url(${poster(k)})"`:''} alt="${FIGURES[k].label}">`:figureSvg(k,move);
document.addEventListener('error',ev=>{const i=ev.target;if(i.matches?.('img.clip')){const t=document.createElement('template');t.innerHTML=figureSvg(i.dataset.fig,i.src.includes('?')&&!still.matches);i.replaceWith(t.content)}},true);
// Deja guardadas las animaciones de la rutina, para que funcionen sin señal en el gimnasio.
let warming=false;
async function warm(){
  if(warming||nat.native||!navigator.serviceWorker?.controller||navigator.onLine===false||navigator.connection?.saveData) return;
  warming=true;try{for(const k of new Set(state.days.flatMap(d=>d.exercises).map(e=>e.figure??matchFigure(e.name)))) if(CLIPS.has(k)) await fetch(clip(k),{priority:'low'}).then(r=>r.blob())}catch{}warming=false;
}
const guideList=k=>{const g=GUIDES[k];return g?`<p class="works"><i></i>Trabaja: <b>${g[0]}</b></p><ul class="guide"><li>${g[1]}</li><li>${g[2]}</li><li class="no">${g[3]}</li></ul>`:''};
function howTo(e){
  const k=e.figure??matchFigure(e.name);
  openDlg(`<h2>${esc(e.name)}</h2><div class="hero big">${pic(e,true)}</div>${guideList(k)||'<p>Pídele a tu profe que te muestre la técnica.</p>'}<button class="main" data-dlg="close">Entendido</button>`);
}
const plan=e=>`${goal(e)} · ${kg(e.weight)} · descanso ${mmss(e.rest)}`;
const usedPhotos=()=>new Set([...state.days.flatMap(d=>d.exercises),...(state.session?.exercises??[])].map(e=>e.photo).filter(Boolean));

/* ---------- pantallas ---------- */
function render(){
  const s=state.session;
  if(view.train&&!s) view.train=false;
  app.className=view.train?'full':view.tab==='hoy'?'wide':''; $('#nav').hidden=view.train;
  document.querySelectorAll('#nav button').forEach(b=>b.dataset.v===view.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  applyLook();
  if(view.entry){app.className='full';$('#nav').hidden=true;app.innerHTML=entryView();wake();return}
  app.innerHTML=view.train?trainView(s):`<div class="bar"><img class="logo" src="icons/logo.svg" alt="1•paso"><span class="grow"></span><button class="bare" data-act="goto" data-v="cuenta" aria-label="Mi perfil">${face()}</button><button class="bare" data-act="tab" data-v="config" aria-label="Configuración"${view.tab==='config'?' aria-current="page"':''}>${GEAR}</button></div>`+(view.tab==='config'?configView():view.tab==='hoy'?todayView():view.tab==='rutina'?(view.editDay&&dayBy(view.editDay)?dayView(dayBy(view.editDay)):routineView()):view.tab==='coach'?coachView():view.tab==='desafios'?goalsView():historyView());
  if(view.train) paintClock();
  wake();
}
// Foto de perfil, o la inicial del nombre, o una silueta.
function face(p=state.profile){
  const l=firstName(p.name)[0]??'';
  return `<span class="face" aria-hidden="true">${p.photo?`<img src="${p.photo}" alt="">`:l?esc(l):'<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4.2"/><path d="M4 21c.6-5 4-7 8-7s7.4 2 8 7"/></svg>'}</span>`;
}
const faceBox=()=>`<div class="face-box" id="face-box">${face()}<div class="grow"><button class="wide" data-act="pickFace">${state.profile.photo?'Cambiar foto':'Poner mi foto'}</button>${state.profile.photo?'<button class="wide bare danger" data-act="dropFace">Quitar foto</button>':`<p class="dim note">${!cloud.user()?'Solo la ves tú.':isTeacher()?'La ven tú y tus alumnos.':'La ven tú y tu profe, si tienes uno.'}</p>`}</div></div>`;
// Cambia solo la foto: lo que esté escrito en el formulario sigue ahí.
function setFace(photo){
  state.profile.photo=photo;save();
  const box=$('#face-box'),top=$('.bar .face');if(box)box.outerHTML=faceBox();if(top)top.outerHTML=face();
}
const dayBy=id=>state.days.find(d=>d.id===id);
// Qué teléfono es. El iPad se presenta como Mac, pero tiene pantalla táctil.
const UA=navigator.userAgent,ipad=/iPad/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),ios=ipad||/iPhone|iPod/.test(UA),android=/Android/.test(UA),device=ipad?'iPad':ios?'iPhone':android?'Android':'computador';
const installed=()=>nat.native||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let gone=false,installer=null;
const hidden=()=>{try{return localStorage.getItem('gym-instalar')==='no'}catch{return false}};
const installTip=()=>canInstall()&&!hidden()?`<div class="tip install"><b>Instala 1•paso en tu ${device}</b><button class="bare" data-act="hideInstall" aria-label="Ocultar aviso">✕</button><p>Se abre como cualquier app y funciona sin internet.</p><button class="wide" data-act="install">Instalar 1•paso</button></div>`:'';
// En iPhone y iPad los botones cambian según el navegador y la versión. Desde iOS 26, Compartir está dentro de ···.
const SHARE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.5L12 2.7l4 3.8M7 10H5v11h14V10h-2"/></svg>',DOTS='<span class="key" aria-hidden="true">···</span>',PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const inApp=ios&&!/Safari\//.test(UA),otherIos=/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\//.test(UA),safari=+(/Version\/(\d+)/.exec(UA)?.[1]??0);
function installSteps(){
  const add=[`Baja en la lista y toca ${PLUS} <b>Agregar a pantalla de inicio</b>. Si no aparece, toca <b>Ver más</b>.`,'Toca <b>Agregar</b>, arriba a la derecha.'];
  const steps=!ios?['Toca el menú <b>⋮</b> del navegador, arriba o abajo a la derecha.','Elige <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.','Confirma y ábrela desde el ícono nuevo.']
    :inApp?['Copia el enlace con el botón de abajo.','Abre <b>Safari</b> y pégalo en la barra de direcciones.','Ahí te mostraré cómo instalarla.']
    :[otherIos?`Toca ${SHARE} <b>Compartir</b>, en la barra de direcciones o en el menú.`:ipad?`Toca ${SHARE} <b>Compartir</b>, arriba a la derecha.`:safari>=26?`Toca ${DOTS} junto a la dirección y luego ${SHARE} <b>Compartir</b>.`:`Toca ${SHARE} <b>Compartir</b>, abajo al centro.`,...add];
  return `<ol class="how big">${steps.map(t=>`<li><span>${t}</span></li>`).join('')}</ol>${inApp?'<button class="wide" data-act="copyLink">Copiar el enlace</button>':''}`;
}
// Primera visita en iPhone o iPad: instalar va antes que entrar, porque la app instalada no comparte la sesión con el navegador.
const SEEN='gym-instalar-visto';
const welcome=()=>{try{return ios&&canInstall()&&!localStorage.getItem(SEEN)&&!state.days.length&&!state.history.length&&!state.session&&!cloud.user()}catch{return false}};
const welcomeView=()=>`<div class="entry"><div class="home-icon"><img src="icons/icon-180.png" alt=""><span>1•paso</span></div><h1>Instálala en tu ${device}</h1>
  <p class="dim">${inApp?'Estás dentro de otra app, y desde aquí Apple no deja instalarla.':'Queda con su ícono, como cualquier app. Son 20 segundos.'}</p>${installSteps()}
  <p class="dim note">${inApp?'':'Después ábrela desde el ícono y entra o crea tu cuenta ahí.'}</p><div class="links"><button class="bare" data-act="skipInstall">Ahora no, seguir en el navegador</button></div></div>`;
const canInstall=()=>!gone&&window.top===window&&!installed()&&(ios||android||!!installer);
const go=(o)=>{if(!failed)$('#toast').hidden=true;view={...view,...o};render();scrollTo(0,0)};

const routineStart=()=>`<p>Todavía no tienes una rutina. Créala aquí o súbela desde un Excel.</p>
  <div class="stack"><button class="main" data-act="newDay">Crear mi rutina</button>
  <button class="wide" data-act="pickXlsx">Subir desde Excel</button>
  <button class="wide line" data-act="template">Descargar plantilla de Excel</button>
  <button class="wide line" data-act="tour">Ver cómo se usa</button>
  <button class="wide bare" data-act="sample">Probar con una rutina de ejemplo</button></div>`;
const emptyRoutine=()=>`<div class="hero">${drawn('squat',!still.matches)}</div>${routineStart()}`;
const firstName=n=>{const f=String(n).trim().split(/\s+/)[0]??'';return f&&f[0].toLocaleUpperCase('es')+f.slice(1)};

// En pantallas anchas, .side va al lado; en el teléfono, entre el botón principal y los ejercicios.
function todayView(){
  const now=new Date(), date=now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'}), s=state.session;
  if(!state.days.length&&!s) return `<div class="home"><section class="first"><header class="top"><div><h1>Hola${state.profile.name?', '+esc(firstName(state.profile.name)):''}</h1><p class="dim">${date}</p></div></header><div class="hero">${drawn('squat',!still.matches)}</div>${routineStart()}</section><aside class="side">${alerts()}${tipCard([],now)}${firstSteps()}${newsCard()}</aside></div>`;
  const day=s?{id:s.dayId,name:s.dayName,exercises:s.exercises}:dayBy(view.dayId)??core.pickDay(state,now);
  const doneToday=state.history.some(w=>w.dayId===day.id&&new Date(w.end).toDateString()===now.toDateString());
  const go=s?`<div class="panel stack"><b>Entrenamiento en curso: ${esc(s.dayName)}</b><button class="main" data-act="resume">Continuar</button></div>`
    :day.exercises.length?`<button class="main" data-act="start" data-id="${esc(day.id)}">Iniciar</button>`
    :`<button class="wide" data-act="openDay" data-id="${esc(day.id)}">Agregar ejercicios a este día</button>`;
  return `<div class="home"><section class="first"><header class="top"><div><h1>${esc(day.name)}</h1><p class="dim">${date}${doneToday?' · ya lo entrenaste hoy':''}</p></div></header>
  ${state.days.length>1&&!s?`<div class="chips" role="group" aria-label="Elegir día">${state.days.map(d=>`<button data-act="chooseDay" data-id="${esc(d.id)}" aria-pressed="${d===day}">${esc(d.name)}</button>`).join('')}</div>`:''}
  ${go}</section>${s?'':`<aside class="side">${homeCards(now,day)}</aside>`}<section class="rest-of"><h2>Ejercicios</h2><ul class="exs">${day.exercises.map((e,i)=>`<li><button class="pic" data-act="howto" data-i="${i}" data-day="${esc(day.id)}" aria-label="Cómo se hace ${esc(e.name)}">${pic(e,true)}</button><div class="grow"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div></li>`).join('')}</ul></section></div>`;
}

// Lo que pide atención: instalar la app, profes por aprobar, rutina recibida.
let newVersion='';
if(nat.native) nat.latest().then(v=>{if(v&&nat.newer(v,VERSION)){newVersion=v;if(quiet()&&view.tab==='hoy')render()}}).catch(()=>{});
const alerts=()=>`${newVersion?`<div class="tip"><b>Hay una versión nueva: ${newVersion}</b><p>Descárgala y ábrela para actualizar. No pierdes nada.</p><a class="link" style="margin-top:10px" href="${nat.DOWNLOAD}" target="_blank" rel="noopener">Descargar</a></div>`:''}${installTip()}${queue.length?`<div class="tip"><b>${plural(queue.length,'profe espera','profes esperan')} tu aprobación</b><button class="wide" data-act="goto" data-v="coach" style="margin-top:10px">Revisar</button></div>`:''}${mine?.days?`<div class="tip"><b>${esc(mine.name)} te mandó una rutina</b>${mine.note?`<p>${esc(mine.note)}</p>`:''}<button class="wide" data-act="openInbox" style="margin-top:10px">Ver la rutina</button></div>`:''}`;
const tipCard=(figures,now)=>`<div class="tip"><b>Consejo del día</b><p>${tipFor(figures,now)}</p></div>`;
function firstSteps(){
  const p=state.profile,steps=[...(cloud.enabled?[['Crea tu cuenta',!!cloud.user(),'entry','entrar']]:[]),['Completa tus datos',!!(p.height&&p.weight),'goto','cuenta'],['Arma tu rutina',!!state.days.length,'goto','rutina'],...(cloud.enabled&&push.supported()?[['Activa el aviso diario',pushOn,'goto','alarmas']]:[]),['Termina tu primer entrenamiento',!!state.history.length,'','']];
  const left=steps.filter(x=>!x[1]).length;
  return left?`<h2>Primeros pasos</h2><div class="panel menu steps-list">${steps.map(([t,ok,act,v])=>ok||!act?`<div class="${ok?'ok':''}"><span class="tick">${ok?'✓':''}</span><b>${t}</b></div>`:`<button data-act="${act}" data-v="${v}"><span class="tick"></span><b>${t}</b><i aria-hidden="true">›</i></button>`).join('')}</div>`:'';
}
// Noticias que escribe el dueño, y lo nuevo de la app. Se guardan para verlas sin internet.
let news=[],owner=false;
try{news=cleanNews(JSON.parse(localStorage.getItem('gym-noticias')))}catch{}
function cleanNews(x){return (Array.isArray(x)?x:[]).filter(n=>typeof n?.titulo==='string'&&typeof n.texto==='string'&&typeof n.id==='string').slice(0,5).map(({id,titulo,texto,creado})=>({id,titulo:titulo.slice(0,80),texto:texto.slice(0,600),creado:String(creado)}))}
async function loadNews(){
  if(!cloud.enabled) return;
  const next=cleanNews(await cloud.news()),mine=cloud.user()?await cloud.isOwner().catch(()=>owner)===true:false;
  if(JSON.stringify(next)===JSON.stringify(news)&&mine===owner) return;
  if(mine!==owner){owner=mine;push.setBoss(mine);push.mirror(state)}news=next;try{localStorage.setItem('gym-noticias',JSON.stringify(news))}catch{}
  if(quiet()&&view.tab==='hoy') render();
}
function newsCard(){
  const when=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('es',{day:'numeric',month:'long'})};
  return `<h2>Noticias</h2><div class="panel news-list">${news.map(n=>`<article><b>${esc(n.titulo)}</b><p>${esc(n.texto)}</p><div class="row"><small class="dim grow">${when(n.creado)}</small>${owner?`<button class="bare danger" data-act="dropNews" data-id="${esc(n.id)}">Borrar</button>`:''}</div></article>`).join('')}<article><b>Nuevo en 1•paso ${VERSION}</b><p>${NEWS.slice(0,3).join('. ')}.</p></article>${owner?'<button class="wide" data-act="postNews">Publicar una noticia</button>':''}</div>`;
}

function homeCards(now,day){
  const won=medals(state,now).filter(m=>m.level).sort((a,b)=>b.level-a.level).slice(0,3),run=streak(state.history,now).now,auto=reminders(state,now);
  const week=weekDays(state.history,now).map((d,i)=>`<li class="${d.done?'on':''}${d.today?' now':''}" aria-label="${DAYS[(i+1)%7]}${d.done?', entrenado':''}">${d.done?'✓':'LMXJVSD'[i]}</li>`).join('');
  return `${alerts()}${tipCard(day.exercises.map(e=>e.figure??matchFigure(e.name)),now)}${state.history.length?'':firstSteps()}
  <h2>Recordatorios</h2><div class="panel notes">${auto.map(r=>`<div class="row"><p class="grow">${r.text}</p>${r.go?`<button data-act="goto" data-v="${r.go}">Ver</button>`:''}</div>`).join('')}${state.notes.map(n=>`<div class="row"><p class="grow">${esc(n.text)}</p><button data-act="doneNote" data-id="${esc(n.id)}" aria-label="Quitar: ${esc(n.text)}">✓</button></div>`).join('')}<button class="bare" data-act="addNote">+ Agregar recordatorio</button></div>
  <h2>Logros</h2><button class="panel wins" data-act="goto" data-v="desafios"><ul class="week">${week}</ul><span class="row">${won.length?won.map(m=>`<span class="mini">${disc(m)}<small>${m.label}</small></span>`).join(''):'<span class="dim">Tu primera medalla está a un entrenamiento.</span>'}</span>${run>1?`<span class="dim">Racha: ${run} semanas seguidas</span>`:''}</button>${newsCard()}`;
}

function routineView(){
  if(!state.days.length) return `<header class="top"><h1>Rutina</h1></header>${emptyRoutine()}`;
  return `<header class="top"><h1>Rutina</h1></header>
  <ul class="exs">${state.days.map((d,i)=>`<li><div class="pic">${d.exercises[0]?pic(d.exercises[0]):drawn('generic')}</div><button class="bare grow" style="text-align:left;color:inherit" data-act="openDay" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><span class="dim" style="font-weight:400">${plural(d.exercises.length,'ejercicio','ejercicios')}${d.weekday===null?'':' · '+DAYS[d.weekday]}</span></button>${i?`<button class="bare" data-act="moveDay" data-i="${i}" aria-label="Subir ${esc(d.name)}">↑</button>`:''}</li>`).join('')}</ul>
  <div class="stack" style="margin-top:14px"><button class="wide" data-act="newDay">Agregar día</button>
  <button class="wide" data-act="pickXlsx">Subir desde Excel</button>
  <button class="wide line" data-act="template">Descargar plantilla de Excel</button></div>`;
}

function dayView(d){
  return `<button class="bare" data-act="closeDay" style="margin-left:-10px">← Rutina</button>
  <div class="stack"><label>Nombre del día<input id="day-name" maxlength="80" value="${esc(d.name)}" autocomplete="off"></label>
  <label>Día de la semana<select id="day-week"><option value="">Sin día fijo (por turnos)</option>${[1,2,3,4,5,6,0].map(i=>`<option value="${i}"${d.weekday===i?' selected':''}>${DAYS[i]}</option>`).join('')}</select></label></div>
  <h2>Ejercicios</h2>
  <ul class="exs">${d.exercises.map((e,i)=>`<li><button class="pic" data-act="editEx" data-i="${i}" aria-label="Editar ${esc(e.name)}">${pic(e,true)}</button><div class="grow" data-act="editEx" data-i="${i}"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div>${i?`<button class="bare" data-act="moveEx" data-i="${i}" aria-label="Subir ${esc(e.name)}">↑</button>`:''}</li>`).join('')||'<li class="dim">Agrega el primer ejercicio de este día.</li>'}</ul>
  <div class="stack" style="margin-top:14px"><button class="main" data-act="editEx" data-i="-1">Agregar ejercicio</button>
  <button class="wide bare danger" data-act="delDay">Borrar este día</button></div>`;
}

function trainView(s){
  const e=s.exercises[s.index], all=core.isComplete(s), last=core.lastDone(state,e.name);
  const step=(k,label,val,mode)=>`<div class="step"><label for="in-${k}">${label}</label><input id="in-${k}" data-in="${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" value="${val}"><div><button data-act="step" data-k="${k}" data-d="-1" aria-label="Menos ${label}">−</button><button data-act="step" data-k="${k}" data-d="1" aria-label="Más ${label}">+</button></div></div>`;
  return `<div class="train"><div class="row"><button class="bare" data-act="minimize" style="margin-left:-10px">← Salir</button><span class="grow dim" style="text-align:center">Ejercicio ${s.index+1} de ${s.exercises.length}</span><button data-act="finish">Terminar</button></div>
  <div class="hero">${pic(e,true)}</div>
  <div class="row"><div class="grow"><h1>${esc(e.name)}</h1><button class="bare how-btn" data-act="howto">Cómo se hace</button><p class="dim">Meta: ${goal(e)}${last?` · Última vez: ${last.done.slice(0,5).map(setText).join(', ')}`:''}</p></div></div>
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
  :`<div class="hero">${drawn('deadlift',!still.matches)}</div><p>Aquí verás tus entrenamientos cuando termines el primero.</p>`}`;
}

const GEAR=`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6.6" stroke-width="2.4"/><circle cx="12" cy="12" r="2.4" stroke-width="2"/><path stroke-width="3.6" d="${[0,45,90,135,180,225,270,315].map(d=>{const a=d*Math.PI/180,p=r=>`${(12+r*Math.cos(a)).toFixed(2)} ${(12+r*Math.sin(a)).toFixed(2)}`;return `M${p(7.6)}L${p(10.6)}`}).join('')}"/></svg>`;
const LABELS={volume:{alto:'Alto',medio:'Medio',bajo:'Bajo'},color:{grafiti:'Grafiti',rojo:'Rojo',azul:'Azul',verde:'Verde',naranja:'Naranja',morado:'Morado',rosa:'Rosa'},
  ground:{oscuro:'Oscuro',negro:'Negro',claro:'Claro'},text:{chica:'Chica',normal:'Normal',grande:'Grande',enorme:'Muy grande'}};
const SECTIONS={cuenta:['Cuenta','Tus datos y copia de seguridad',accountView],sonido:['Sonido','Encender, apagar y volumen',soundView],diseno:['Diseño','Colores y tamaño de letra',lookView],alarmas:['Alarmas','Sonidos y notificaciones',alarmsView],ayuda:['Cómo se usa','Tutorial paso a paso',null],acerca:['Acerca de',`Versión ${VERSION}, términos y privacidad`,aboutView]};
const options=(k,keys=Object.keys(LABELS[k]))=>`<div class="picks" role="group">${keys.map(v=>`<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${state.settings[k]===v}">${k==='color'?`<i class="dot" data-color="${v}"></i>`:''}${LABELS[k][v]}</button>`).join('')}</div>`;
function configView(){
  const x=SECTIONS[view.sub];
  if(x?.[2]) return `<button class="bare" data-act="sub" data-v="" style="margin-left:-10px">← Configuración</button><header class="top"><h1>${x[0]}</h1></header>${x[2]()}`;
  return `<header class="top"><h1>Configuración</h1></header>${canInstall()?'<button class="main" data-act="install" style="margin-bottom:14px">Instalar 1•paso</button>':''}<div class="panel menu">${Object.entries(SECTIONS).map(([k,[t,d]])=>`<button data-act="sub" data-v="${k}"><span><b>${t}</b><small>${k==='cuenta'&&state.profile.name?esc(state.profile.name):d}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div>`;
}
/* ---------- cuentas ---------- */
let syncing=null,syncT,synced='';
function soon(){if(cloud.user()){clearTimeout(syncT);syncT=setTimeout(()=>sync().catch(()=>{}),3000)}}
// Baja lo de la cuenta, lo junta con lo del teléfono y sube el resultado.
function sync(){
  // Solo junta si el teléfono sigue con los datos y la sesión de la misma persona.
  const id=cloud.user()?.id,same=()=>cloud.user()?.id===id&&(!state.owner||state.owner===id);
  if(!id||!same()) return Promise.resolve();
  return syncing??=(async()=>{
    clearTimeout(syncT);
    try{
      const raw=await cloud.pull();if(!same())return;
      const before=JSON.stringify(forCloud(state));
      if(raw){const r=core.checkBackup({state:raw}).state;state=merge(state,{...r,editedAt:+raw.editedAt||0,backupAt:+raw.backupAt||0,gone:(Array.isArray(raw.gone)?raw.gone:[]).filter(x=>typeof x==='string')})}
      state.owner=id;store.save(state);push.mirror(state);
      const now=JSON.stringify(forCloud(state));
      if(now!==JSON.stringify(raw)) await cloud.push(forCloud(state));
      synced=new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});
      if(now!==before&&!view.train&&!view.entry&&!dlg.open&&!document.activeElement?.matches('input,select')) render();
    }finally{syncing=null}
  })();
}
const ENTRY={entrar:['Entrar','Entrar'],crear:['Crea tu cuenta','Crear cuenta'],olvide:['Recupera tu contraseña','Enviar correo'],nueva:['Nueva contraseña','Guardar contraseña'],correo:['Falta un paso',''],instalar:['Instálala','']};
// Cuenta creada sin confirmar: se recuerda el correo; la contraseña queda solo en memoria, para entrar apenas confirme.
const PENDING='gym-por-confirmar';
let pendingPass='';
const pending=()=>{try{return localStorage.getItem(PENDING)??''}catch{return ''}};
const setPending=(mail,pass='')=>{pendingPass=pass;try{mail?localStorage.setItem(PENDING,mail):localStorage.removeItem(PENDING)}catch{}};
const waitView=()=>`<div class="entry"><img class="big" src="icons/logo.svg" alt="1•paso"><h1>Falta un paso</h1>
  <p>Tu cuenta está creada. Te mandamos un mensaje a <b>${esc(pending())}</b> para confirmar que el correo es tuyo.</p>
  <ol class="news how"><li>Abre tu correo y busca el mensaje de <b>1•paso</b>. Si no está, mira en <b>Spam</b> o <b>No deseado</b>.</li><li>Toca el enlace del mensaje.</li><li>Vuelve aquí y toca el botón.</li></ol>
  <p class="err" id="en-err" role="alert" hidden></p><button class="main" data-act="confirmed">Ya confirmé, entrar</button>
  <div class="links"><button class="bare" data-act="resend">Mandar de nuevo</button><button class="bare" data-act="otherMail">Usar otro correo</button></div></div>`;
async function tryConfirmed(quietly){
  const b=$('[data-act=confirmed]'),fail=t=>{if(b)b.disabled=false;const e=$('#en-err');if(e&&!quietly){e.textContent=t;e.hidden=false}};
  if(b?.disabled) return;
  if(!pendingPass){if(!quietly)go({entry:'entrar'});return}
  if(b) b.disabled=true;
  try{await entered(await cloud.signIn(pending(),pendingPass),true)}
  catch(x){fail(x.code==='email_not_confirmed'?'Todavía no aparece confirmado. Toca el enlace del mensaje y vuelve.':x.message)}
}
function entryView(){
  if(view.entry==='instalar') return welcomeView();
  if(view.entry==='correo') return waitView();
  const m=view.entry,[title,action]=ENTRY[m],pass=(id,l,ac)=>`<label>${l}<input id="${id}" type="password" autocomplete="${ac}" required minlength="${ac==='new-password'?8:1}"></label>`;
  return `<div class="entry"><button class="bare dots" data-act="entryMenu" aria-label="Más opciones"><i></i><i></i><i></i></button>
  <img class="big" src="icons/logo.svg" alt="1•paso"><h1>${title}</h1>${view.profe&&m!=='nueva'?'<p class="badge">Profes</p>':''}
  <form id="entry" class="stack" novalidate>${m==='crear'?`<label>Nombre<input id="en-name" autocomplete="name" maxlength="60" value="${esc(state.profile.name)}"></label>`:''}
  ${m==='nueva'?'':'<label>Correo<input id="en-mail" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="'+esc(pending())+'"></label>'}
  ${m==='entrar'?pass('en-pass','Contraseña','current-password'):m==='olvide'?'':pass('en-pass','Contraseña (8 caracteres o más)','new-password')}
  ${m==='crear'?'<label class="check"><input type="checkbox" id="en-terms"><span>Leí y acepto los <button type="button" data-act="legal" data-v="terminos">Términos</button> y la <button type="button" data-act="legal" data-v="privacidad">Política de privacidad</button></span></label>':''}
  ${m==='entrar'?`<label class="check"><input type="checkbox" id="en-stay"${cloud.locked()?'':' checked'}><span>Mantener mi cuenta activa<small>Si la quitas, te pediremos la contraseña cada vez que abras la app, y necesitarás internet para entrar.</small></span></label>`:''}
  <p class="err" id="en-err" role="alert" hidden></p><button class="main" type="submit">${action}</button></form>
  <div class="links">${m==='entrar'?'<button class="bare" data-act="entry" data-v="crear">Crear cuenta</button><button class="bare" data-act="entry" data-v="olvide">Olvidé mi contraseña</button>':'<button class="bare" data-act="entry" data-v="entrar">Ya tengo cuenta</button>'}</div></div>`;
}
let recoveryToken=null;
async function submitEntry(){
  const m=view.entry,b=$('#entry [type=submit]'),val=id=>$(id)?.value??'',mail=val('#en-mail').trim().toLowerCase(),pass=val('#en-pass'),fail=t=>{const e=$('#en-err');if(e){e.textContent=t;e.hidden=false}};
  if(b.disabled) return;
  if(m!=='nueva'&&!/^\S+@\S+\.\S+$/.test(mail)) return fail('Escribe tu correo.');
  if(m==='crear'&&!val('#en-name').trim()) return fail('Escribe tu nombre.');
  if(m==='entrar'&&!pass) return fail('Escribe tu contraseña.');
  if((m==='crear'||m==='nueva')&&pass.length<8) return fail('La contraseña debe tener 8 caracteres o más.');
  if(m==='crear'&&!$('#en-terms').checked) return fail('Para crear tu cuenta debes aceptar los términos.');
  b.disabled=true;
  try{
    if(m==='olvide'){await cloud.recover(mail);go({entry:'entrar'});return toast('Si ese correo tiene cuenta, te llegará un enlace.',6000)}
    if(m==='nueva'){await cloud.newPassword(recoveryToken,pass);recoveryToken=null;go({entry:'entrar'});return toast('Contraseña cambiada. Ahora entra con ella.',6000)}
    const name=val('#en-name').trim(),u=m==='crear'?await cloud.signUp(mail,pass,name,view.profe?'profe':'alumno',TERMS):await cloud.signIn(mail,pass,$('#en-stay').checked);
    if(!u){if(!state.owner&&!state.profile.name){state.profile.name=name.slice(0,60);save()}setPending(mail,pass);return go({entry:'correo'})}
    await entered(u,m==='crear',name);
  }catch(x){
    if(x.code==='email_not_confirmed'){setPending(mail,pass);return go({entry:'correo'})}
    b.disabled=false;fail(x.message);
  }
}
async function entered(u,created,name=''){
    setPending('');
    if(state.owner&&state.owner!==u.id){state=core.emptyState();store.save(state);push.mirror(state);store.clearPhotos();forgetPeople()} // otra persona usaba este teléfono
    if(name&&!state.profile.name){state.profile.name=name.slice(0,60);save()}
    go({entry:null,tab:'hoy',sub:null});
    refreshCoach();registerPush().catch(()=>{});
    try{await sync();render();toast(`Hola${state.profile.name?', '+firstName(state.profile.name):''}. Tus datos están en tu cuenta.`)}catch(x){toast(x.message,6000)}
    if(created) tour(); else checkTerms();
}
// Quien ya tenía cuenta acepta los términos una vez.
function checkTerms(){
  const u=cloud.user(); if(!u||u.terms===TERMS||view.train||view.entry||dlg.open) return;
  openDlg('<h2>Términos y privacidad</h2><p>Para seguir usando tu cuenta, revisa cómo funciona 1•paso y cómo cuidamos tus datos.</p><div class="stack" style="margin-top:14px"><button class="wide" data-dlg="t">Leer los términos</button><button class="wide" data-dlg="p">Leer la política de privacidad</button><button class="main" data-dlg="ok">Acepto</button><button class="wide bare" data-dlg="close">Ahora no</button></div>',
    {t(){legal('terminos',checkTerms)},p(){legal('privacidad',checkTerms)},async ok(b){b.disabled=true;try{await cloud.acceptTerms(TERMS);closeDlg()}catch(x){b.disabled=false;toast(x.message)}}});
}
function legal(k,after){
  const [title,parts]=LEGAL[k],[y,m,d]=TERMS.split('-').map(Number);
  openDlg(`<h2>${title}</h2><p class="dim">Desde el ${new Date(y,m-1,d).toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'})}</p>${parts().map(([h,t])=>`<h3>${h}</h3><p>${esc(t)}</p>`).join('')}<button class="main" data-dlg="done" style="margin-top:16px">Listo</button>`,{done(){closeDlg();after?.()}});
}
function tour(i=0){
  const [fig,title,text,android]=TOUR[i],end=i===TOUR.length-1;
  openDlg(`<div class="tour"><div class="hero">${drawn(fig,!still.matches)}</div><h2>${title}</h2><p>${ios?text:android??text}</p><div class="steps-dots" role="img" aria-label="Paso ${i+1} de ${TOUR.length}">${TOUR.map((_,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</div><button class="main" data-dlg="next">${end?'¡A entrenar!':'Siguiente'}</button><div class="row"><button class="bare grow" data-dlg="prev"${i?'':' hidden'}>← Anterior</button><button class="bare grow" data-dlg="skip"${end?' hidden':''}>Saltar</button></div></div>`,
    {next(){if(end){closeDlg();checkTerms()}else tour(i+1)},prev(){tour(i-1)},skip(){closeDlg()}});
}
function sessionPanel(){
  if(!cloud.enabled) return '';
  const u=cloud.user();
  return u?`<div class="panel stack" style="margin-bottom:16px"><div><b style="overflow-wrap:anywhere">${esc(u.email)}</b><br><span class="dim">${u.role==='profe'?'Cuenta de profe. ':''}${synced?`Guardado en tu cuenta a las ${synced}`:'Se guarda en tu cuenta cuando hay internet'}</span></div><button class="wide" data-act="role">${u.role==='profe'?'Volver a modo alumno':'Soy profe'}</button><button class="wide" data-act="logout">Cerrar sesión</button><button class="wide bare danger" data-act="deleteAccount">Eliminar mi cuenta</button></div>`
    :'<div class="panel stack" style="margin-bottom:16px"><p>Con una cuenta recuperas tus datos si cambias de teléfono.</p><button class="wide" data-act="entry" data-v="entrar">Entrar o crear cuenta</button></div>';
}
function accountView(){
  const p=state.profile,now=new Date(),age=core.ageOf(p.birth,now),b=core.basal(p,now),fact=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
  const facts=[p.weight&&fact(`${num(p.weight)} kg`,'Peso'),p.height&&fact(`${num(p.height)} cm`,'Altura'),age!==null&&fact(`${age}`,'Edad'),b&&fact(b.toLocaleString('es',{useGrouping:'always'}),'Basal, kcal al día')].filter(Boolean);
  const opt=(v,t)=>`<option value="${v}"${p.sex===v?' selected':''}>${t}</option>`;
  return `${faceBox()}${sessionPanel()}${facts.length?`<div class="facts">${facts.join('')}</div>`:''}
  <div class="stack"><label>Nombre<input id="pf-name" maxlength="60" autocomplete="name" value="${esc(p.name)}"></label>
  <div class="grid4"><label>Altura (cm)<input id="pf-height" inputmode="decimal" value="${p.height?num(p.height):''}" placeholder="170"></label><label>Peso (kg)<input id="pf-weight" inputmode="decimal" value="${p.weight?num(p.weight):''}" placeholder="70"></label>
  <label>Fecha de nacimiento<input id="pf-birth" type="date" value="${esc(p.birth)}"></label><label>Sexo<select id="pf-sex">${opt('','Sin indicar')}${opt('hombre','Hombre')}${opt('mujer','Mujer')}</select></label></div>
  <p class="err" id="pf-err" role="alert" hidden></p><p class="dim note">Altura, peso y basal son datos de salud y son opcionales. Al guardarlos aceptas que los usemos para tus cálculos${cloud.user()?' y los guardemos en tu cuenta':''}.</p><button class="main" data-act="saveProfile">Guardar</button>
  <p class="dim note">${b?'El basal es una estimación de lo que gasta tu cuerpo en reposo (fórmula de Mifflin-St Jeor).':age!==null&&age<18?'El basal se calcula desde los 18 años.':'Completa altura, peso, nacimiento y sexo para calcular tu basal.'} ${cloud.user()?who():'Tus datos se quedan en este teléfono.'}</p></div>
  <h2>Copia de seguridad</h2><div class="stack"><button class="wide" data-act="export">Guardar una copia</button><button class="wide line" data-act="pickBackup">Restaurar una copia</button><button class="wide bare danger" data-act="wipe">Borrar todos mis datos</button></div>`;
}
function soundView(){
  return `<div class="panel opts"><label class="opt"><span>Sonidos de la app<small>Alarmas del descanso y del contrarreloj</small></span><input type="checkbox" role="switch" id="set-sound"${state.settings.sound?' checked':''}></label></div>
  <h2>Volumen de la alarma</h2>${options('volume')}<button class="wide" data-act="testSound" data-k="restAlarm">Probar el sonido</button>
  <p class="dim note">También depende del volumen del ${ios?'iPhone':'teléfono'}: súbelo mientras suena. Con el teléfono en silencio puede no oírse.</p>`;
}
let pushOn=false;
const checkPush=async()=>{const on=await push.active();if(on!==pushOn){pushOn=on;if(view.sub==='alarmas'&&!dlg.open)render()}};
// Deja anotado este teléfono en el servidor. Es seguro repetirlo: no manda avisos de más.
async function registerPush(){if(cloud.user()&&await push.active()){const d=await push.device();if(d)await cloud.saveNotice(d,push.hour())}}
async function stopPush(){if(!push.known())return;try{const d=await push.device();if(d&&cloud.user())await cloud.dropNotice(d.endpoint)}catch{}await push.disable();pushOn=false}
function pushView(){
  const at=push.hour(),body=!push.supported()?`<p>${ios?'Para activarlas, instala 1•paso y ábrela desde su ícono.':'Este navegador no permite notificaciones. Prueba con Chrome.'}</p>${canInstall()?'<button class="wide" data-act="install">Instalar 1•paso</button>':''}`
    :!nat.native&&!cloud.user()?`<p>${cloud.enabled?'Entra con tu cuenta para recibir un aviso diario.':'No disponibles sin conexión a las cuentas.'}</p>${cloud.enabled?'<button class="wide" data-act="entry" data-v="entrar">Entrar o crear cuenta</button>':''}`
    :pushOn?`<label class="opt"><span>Aviso diario<small>Llega unos minutos después de esa hora</small></span><select id="set-hour">${Array.from({length:17},(_,i)=>i+6).map(h=>`<option value="${h}"${h===at?' selected':''}>${h}:00</option>`).join('')}</select></label><button class="wide" data-act="pushTest">Probar una notificación</button><button class="wide bare danger" data-act="pushOff">Desactivar</button>`
    :'<p>Te avisan si hoy tienes entrenamiento o si vas a perder tu racha.</p><button class="main" data-act="pushOn">Activar notificaciones</button>';
  return `<h2>Notificaciones</h2><div class="panel stack">${body}</div>`;
}
function alarmsView(){
  const list=(k,t)=>`<h2>${t}</h2><div class="panel menu" role="group" aria-label="${t}">${Object.entries(sound.ALARMS).map(([v,a])=>`<button data-act="setAlarm" data-k="${k}" data-v="${v}" aria-pressed="${state.settings[k]===v}"><b>${a.label}</b><i aria-hidden="true">${state.settings[k]===v?'✓':''}</i></button>`).join('')}</div>`;
  return `${pushView()}<h2>Sonidos</h2><p class="dim">Toca uno para escucharlo y elegirlo.${state.settings.sound?'':' Los sonidos están apagados: solo sonarán aquí.'}</p>${list('restAlarm','Fin del descanso')}${list('workAlarm','Fin del contrarreloj')}`;
}
function lookView(){return `<h2>Color</h2>${options('color')}<h2>Fondo</h2>${options('ground')}<h2>Tamaño de letra</h2>${options('text')}`}
function aboutView(){
  const [y,m,d]=DATE.split('-').map(Number);
  return `<img class="big" src="icons/logo.svg" alt=""><p style="text-align:center"><b>Versión ${VERSION}</b><br><span class="dim">${new Date(y,m-1,d).toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'})}</span></p>
  <p>1•paso te muestra los ejercicios del día, cuenta tus series y descansos y guarda tu historial.</p>
  <h2>Novedades</h2><ul class="news">${NEWS.map(n=>`<li>${n}</li>`).join('')}</ul>
  <h2>Privacidad</h2><p>${cloud.user()?'Tu rutina, tus entrenamientos y tus datos personales se guardan en este teléfono y en tu cuenta, para recuperarlos si cambias de teléfono. '+who()+' Las fotos de tus ejercicios se quedan solo en este teléfono.':'Tu rutina, tus fotos, tus entrenamientos y tus datos personales se guardan solo en este teléfono. La app no los envía a ninguna parte.'}</p>
  <div class="stack" style="margin-top:14px"><button class="wide" data-act="legal" data-v="terminos">Términos y condiciones</button><button class="wide" data-act="legal" data-v="privacidad">Política de privacidad</button></div>
  <h2>Créditos</h2><p class="dim note">Ilustraciones y logo propios. Letras: Barlow Condensed y Knewave (licencia OFL). Lectura de Excel: fflate (licencia MIT).</p>`;
}
function applyLook(){const d=document.documentElement.dataset,c=state.settings;d.color=c.color;d.ground=c.ground;d.text=c.text;$('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()}

// Medalla: un disco de pesas que cambia de color con el nivel.
const METAL=[['#6b5a5e','#54464a'],['#b8733a','#8a5226'],['#9fabb5','#75818b'],['#e0a91a','#a87a08'],['#2f6fd6','#1f4f9e'],['#d92b33','#a91d25'],['#8746d6','#6430a6']];
const short=n=>n>=1000?`${num(Math.floor(n/100)/10)}k`:String(n);
const disc=m=>{const [a,b]=METAL[Math.min(m.level,6)];return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="${b}"/><circle cx="50" cy="50" r="42" fill="${a}"/><circle cx="50" cy="50" r="27" fill="#191314"/><path d="M20 32a36 36 0 0 1 20-15" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/>${m.level?`<text x="50" y="59" text-anchor="middle" fill="#fff" font-size="25">${short(m.got)}</text>`:'<path d="M42 48v-5a8 8 0 0 1 16 0v5M39 48h22v15H39z" fill="none" stroke="#a99a9c" stroke-width="4" stroke-linejoin="round"/>'}</svg>`};
const meter=(have,goal)=>`<div class="meter"><i style="width:${Math.min(100,have/goal*100)}%"></i></div>`;
function goalsView(){
  const now=new Date(),goals=weekGoals(state,now),run=streak(state.history,now).now,last=records(state.history).slice(-3).reverse(),big=n=>n.toLocaleString('es',{useGrouping:'always'});
  return `<header class="top"><div><h1>Desafíos</h1><p class="dim">${run>1?`Llevas ${run} semanas seguidas entrenando`:'Cada lunes empiezan de nuevo'}</p></div></header>
  <h2 style="margin-top:0">Esta semana</h2><div class="panel goals">${goals.map(g=>{const ok=g.have>=g.goal;return `<div class="${ok?'ok':''}"><div class="row"><b class="grow">${g.label}</b><span>${ok?'✓ Logrado':`${g.have} de ${g.goal}`}</span></div>${meter(g.have,g.goal)}</div>`}).join('')}</div>
  <h2>Medallas</h2><div class="medals">${medals(state,now).map(m=>`<div class="${m.level?'':'off'}">${disc(m)}<b>${m.label}</b><span>${m.next?`${big(m.have)} de ${big(m.next)} ${m.unit}`:`${big(m.have)} ${m.unit}. ¡Completa!`}</span>${m.next?meter(m.have,m.next):''}</div>`).join('')}</div>
  ${last.length?`<h2>Tus últimas marcas</h2><ul class="exs">${last.map(r=>`<li><div class="pic">${pic(r)}</div><div class="grow"><b>${esc(r.name)}</b><span class="dim">${num(r.weight)} kg · ${new Date(r.t).toLocaleDateString('es',{day:'numeric',month:'short'})}</span></div></li>`).join('')}</ul>`:''}`;
}
/* ---------- profes y alumnos ---------- */
// mine: lo que ve un alumno (su profe y la rutina que le mandó). team: lo que ve un profe.
let mine=null,team=null,pupil=null,queue=[];
const forgetPeople=()=>{mine=team=pupil=null;queue=[];owner=false;push.setBoss(false);faces={};facesKey=''};
const isTeacher=()=>cloud.user()?.role==='profe';
// Lo que llega de otra persona se valida igual que una copia antes de mostrarlo.
const clean=(o)=>{const p=o.profile??{},n=k=>typeof p[k]==='number'&&Number.isFinite(p[k])?p[k]:null;return {...core.checkBackup({state:{v:1,days:o.days??[],history:o.history??[]}}).state,profile:{height:n('height'),weight:n('weight'),age:n('age'),basal:n('basal')}}};
const quiet=()=>!view.train&&!view.entry&&!dlg.open&&!document.activeElement?.matches('input,select,textarea');
// Fotos de mis alumnos o de mi profe, por cuenta. Solo en memoria; se piden si cambió la gente o pasaron 10 minutos.
let faces={},facesKey='',facesAt=0;
async function loadFaces(ids,get){
  const u=cloud.user()?.id,k=u+ids.join();if(!ids.length||(k===facesKey&&Date.now()-facesAt<6e5)) return;
  const list=await get();if(cloud.user()?.id!==u) return;
  const next={...faces};for(const id of ids)next[id]='';for(const [id,f] of list)if(ids.includes(id))next[id]=core.readFace(f);
  facesKey=k;facesAt=Date.now();
  if(JSON.stringify(next)!==JSON.stringify(faces)){faces=next;if(quiet()&&view.tab==='coach')render()}
}
async function loadMine(){
  const u=cloud.user()?.id;if(!u) return;
  const [t,r]=await Promise.all([cloud.teacher(),cloud.inbox()]);let days=null;
  if(cloud.user()?.id!==u) return;
  if(t&&r) try{days=clean({days:r.dias}).days}catch{}
  const next=t?{id:t.profe,name:t.profe_nombre,share:t.comparte_perfil,days:days?.length?days:null,note:days?.length?String(r.nota??''):''}:{};
  if(JSON.stringify(next)!==JSON.stringify(mine)){mine=next;if(quiet()&&(view.tab==='coach'||view.tab==='hoy'))render()}
  if(t) await loadFaces([t.profe],async()=>[[t.profe,await cloud.teacherFace()]]).catch(()=>{});
}
async function loadTeam(){
  const u=cloud.user()?.id,same=()=>cloud.user()?.id===u;if(!u) return;
  cloud.toReview().then(q=>{if(same()&&JSON.stringify(q)!==JSON.stringify(queue)){queue=q;if(quiet()&&(view.tab==='coach'||view.tab==='hoy'))render()}}).catch(()=>{});
  if(!isTeacher()) return;
  let next;try{const ask=await cloud.myRequest();next={ask,list:ask?.estado==='verificado'?await cloud.students():[]}}catch(x){next={...(team??{list:[]}),error:x.message}}
  if(!same()) return;
  team=next;
  if(view.tab==='coach'&&!view.pupil&&quiet()) render();
  loadFaces(team.list.map(a=>a.alumno),async()=>(await cloud.studentFaces()).map(f=>[f.alumno,f.foto])).catch(()=>{});
}
async function openPupil(id){
  pupil=null;go({pupil:id});let next;
  try{const d=await cloud.student(id);if(!d)throw new Error('Este alumno ya no está contigo.');next={id,name:String(d.nombre),shared:!!d.profile,...clean(d)}}catch(x){next={id,error:x.message}}
  if(view.pupil!==id) return; // ya abrió a otro
  pupil=next;if(!dlg.open) render();
}
const ago=t=>{if(!t)return 'Todavía no entrena';const n=Math.round((new Date().setHours(0,0,0,0)-new Date(+t).setHours(0,0,0,0))/864e5);return n<=0?'Entrenó hoy':n===1?'Entrenó ayer':`Entrenó hace ${n} días`};
const who=()=>mine?.id?`Tu profe ${esc(mine.name)} puede ver tu rutina, tus entrenamientos y tu foto${mine.share?', y también tu altura, peso, edad y basal':''}. Nadie más.`:'En la app, solo tú puedes verlos.';
function teamView(){
  if(!team) return '<p class="dim">Cargando tus alumnos…</p>';
  if(!team.error&&team.ask?.estado!=='verificado') return requestView(team.ask);
  return `${team.error?`<p class="err">${esc(team.error)}</p><button class="wide" data-act="reloadTeam">Reintentar</button>`:''}
  ${team.ask?.estado==='verificado'?`<div class="panel code"><span class="dim">✓ Profe verificado · Tu código</span><b>${esc(team.ask.codigo)}</b><button class="wide" data-act="shareCode">Compartir con un alumno</button></div>`:''}
  <h2>Mis alumnos</h2>${team.list.length?`<div class="panel menu">${team.list.map(a=>`<button data-act="pupil" data-id="${esc(a.alumno)}">${face({name:String(a.nombre),photo:faces[a.alumno]})}<span class="grow"><b>${esc(a.nombre)}</b><small>${ago(a.ultimo)}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div>`:'<p class="dim">Comparte tu código. Cuando un alumno lo escriba en su pestaña Coach, aparecerá aquí.</p>'}`;
}
function requestView(r){
  if(r?.estado==='pendiente') return `<div class="panel stack"><b>Tu solicitud está en revisión</b><p>Cuando la aprobemos aparecerá aquí tu código para sumar alumnos.</p><p class="dim">${esc(r.nombre)}<br>${esc(r.acredita)}</p><button class="wide" data-act="askTeacher">Corregir mi solicitud</button></div>`;
  return `<div class="panel stack">${r?'<b>Tu solicitud no fue aprobada</b><p>Puedes corregirla y mandarla otra vez.</p>':'<b>Verifica que eres profe</b><p>Cuéntanos tu formación o certificaciones. La revisamos antes de que puedas recibir alumnos.</p>'}<button class="main" data-act="askTeacher">${r?'Corregir mi solicitud':'Pedir verificación'}</button></div>`;
}
const queueView=()=>queue.length?`<h2 style="margin-top:0">Profes por aprobar</h2>${queue.map(q=>`<div class="panel stack" style="margin-bottom:12px"><p><b>${esc(q.nombre)}</b><br><span class="dim" style="overflow-wrap:anywhere">${esc(q.correo)}</span></p><p>${esc(q.acredita)}</p><div class="row"><button class="grow" data-act="reviewTeacher" data-id="${esc(q.id)}" data-ok="1">Aprobar</button><button class="grow bare danger" data-act="reviewTeacher" data-id="${esc(q.id)}">Rechazar</button></div></div>`).join('')}`:'';
function pupilView(){
  const back='<button class="bare" data-act="tab" data-v="coach" style="margin-left:-10px">← Mis alumnos</button>',p=pupil;
  if(!p) return `${back}<p class="dim">Cargando…</p>`;
  if(p.error) return `${back}<p class="err">${esc(p.error)}</p>`;
  const h=[...p.history].reverse(),{age,basal:b}=p.profile,fact=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`,f=p.profile;
  const facts=[f.weight&&fact(num(f.weight)+' kg','Peso'),f.height&&fact(num(f.height)+' cm','Altura'),age!==null&&fact(age,'Edad'),b&&fact(b.toLocaleString('es',{useGrouping:'always'}),'Basal, kcal al día')].filter(Boolean);
  return `${back}<header class="top who"><span>${face({name:p.name,photo:faces[p.id]})}</span><div class="grow"><h1>${esc(p.name)}</h1><p class="dim">${ago(h[0]?.end)} · ${plural(h.length,'entrenamiento','entrenamientos')}</p></div></header>
  <button class="main" data-act="sendRoutine">Mandar una rutina</button>
  <h2>Datos</h2>${facts.length?`<div class="facts">${facts.join('')}</div>`:`<p class="dim">${p.shared?'Todavía no los completa.':'Prefiere no compartir sus datos personales.'}</p>`}
  <h2>Últimos entrenamientos</h2>${h.length?`<ul class="stack">${h.slice(0,15).map(w=>`<li class="panel"><details><summary><b>${esc(w.dayName)}</b><br><span class="dim">${new Date(w.start).toLocaleDateString('es',{weekday:'short',day:'numeric',month:'short'})} · ${plural(w.exercises.reduce((a,e)=>a+e.done.length,0),'serie','series')}</span></summary>${w.exercises.map(e=>`<p><b>${esc(e.name)}</b><br><span class="dim">${e.done.map(setText).join(' · ')}</span></p>`).join('')}</details></li>`).join('')}</ul>`:'<p class="dim">Aquí verás lo que entrene.</p>'}
  <h2>Su rutina</h2>${p.days.length?p.days.map(d=>`<p><b>${esc(d.name)}</b><br><span class="dim">${d.exercises.map(e=>`${esc(e.name)} (${goal(e)})`).join(' · ')||'Sin ejercicios'}</span></p>`).join(''):'<p class="dim">Todavía no tiene.</p>'}
  <button class="wide bare danger" data-act="dropPupil" style="margin-top:12px">Dejar de ser su profe</button>`;
}
function myTeacher(){
  if(!cloud.enabled) return '';
  if(!cloud.user()) return '<div class="panel stack"><p>¿Tu profe usa 1•paso? Entra con tu cuenta para unirte a él.</p><button class="wide" data-act="entry" data-v="entrar">Entrar o crear cuenta</button></div>';
  if(!mine) return '';
  if(!mine.id) return '<div class="panel stack"><p>¿Tu profe usa 1•paso? Pídele su código para que vea tus avances y te mande rutinas.</p><button class="wide" data-act="join">Unirme con un código</button></div>';
  return `<div class="panel stack"><div class="row who">${face({name:mine.name,photo:faces[mine.id]})}<div class="grow"><span class="dim">Tu profe en 1•paso · ✓ Verificado</span><br><b style="font-size:20px">${esc(mine.name)}</b></div></div>${mine.days?`<div class="tip" style="margin:0"><b>Te mandó una rutina</b>${mine.note?`<p>${esc(mine.note)}</p>`:''}</div><button class="main" data-act="openInbox">Ver la rutina</button>`:'<p class="dim">Ve tu rutina, tus entrenamientos y tu foto.</p>'}
  <label class="opt"><span>Compartir mis datos<small>Altura, peso, edad y basal</small></span><input type="checkbox" role="switch" id="set-share"${mine.share?' checked':''}></label><button class="wide bare danger" data-act="leave">Dejar a este profe</button></div>`;
}
function coachView(){
  if(isTeacher()&&view.pupil) return pupilView();
  if(isTeacher()) return `<header class="top"><h1>Profe</h1></header>${queueView()}${teamView()}<details class="own"><summary>Mi propio coach</summary>${myTeacher()}${contactView()}</details>`;
  return `<div class="stack">${contactView(queueView()+myTeacher())}</div>`;
}
function contactView(extra=''){
  const c=state.coach,head=`<header class="top"><h1>${c?esc(c.name):'Tu coach'}</h1></header>`;
  if(!c) return `${isTeacher()?'':head}${mine?.id?'':`<div class="hero">${drawn('dbpress',!still.matches)}</div>`}${extra}<p>Agrega el WhatsApp y el link de pago de tu coach para escribirle, mandarle tu progreso y pagarle desde aquí.</p><button class="wide" data-act="editCoach">Agregar a mi coach</button>`;
  const wa=t=>`https://wa.me/${c.phone}${t?`?text=${encodeURIComponent(t)}`:''}`,report=weekReport(state,new Date()),link=(href,t,cls='link')=>`<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${t}</a>`;
  return `${head}${extra}<div class="stack" style="margin-top:14px">${c.phone?link(wa(''),'Escribirle por WhatsApp'):''}
  ${!report?'<p class="dim">Cuando entrenes, podrás mandarle tu progreso de la semana.</p>':c.phone?link(wa(report),'Mandar mi progreso de la semana','link soft'):'<button class="wide" data-act="shareReport">Compartir mi progreso de la semana</button>'}
  <button class="wide" data-act="pickXlsx">Cargar la rutina que me mandó</button></div>
  <h2>Pago</h2><div class="panel stack">${c.price?`<p><span class="dim">Plan</span><br><b class="price">${esc(c.price)}</b></p>`:''}${c.link?`${link(c.link,'Pagar a mi coach')}<p class="dim note">Se abre ${esc(new URL(c.link).hostname)}, fuera de la app. Antes de pagar, revisa que el nombre y el monto sean los de tu coach.</p>`:'<p>Pídele su link de pago (Mercado Pago, Flow u otro) y agrégalo aquí.</p>'}</div>
  <button class="wide bare" data-act="editCoach" style="margin-top:12px">Editar datos del coach</button>`;
}
function celebrate(list){
  openDlg(`<h2 style="text-align:center">${list.length>1?'¡Nuevas medallas!':'¡Nueva medalla!'}</h2><div class="medals won">${list.map(m=>`<div>${disc(m)}<b>${m.label}</b><span>${m.got===1?`1 ${m.one}`:`${m.got.toLocaleString('es',{useGrouping:'always'})} ${m.unit}`}</span></div>`).join('')}</div><button class="main" data-dlg="close">¡Vamos!</button>`);
}

/* ---------- diálogos ---------- */
let dlgActs={};
function openDlg(html,acts={}){dlgActs=acts;dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const closeDlg=()=>dlg.close();
function ask(title,text,buttons){
  openDlg(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="stack" style="margin-top:16px">${buttons.map((b,i)=>`<button class="wide ${b.cls??''}" data-dlg="b${i}">${esc(b.label)}</button>`).join('')}<button class="wide bare" data-dlg="close">${buttons.length?'Cancelar':'Entendido'}</button></div>`,
    Object.fromEntries(buttons.map((b,i)=>['b'+i,()=>{closeDlg();b.run()}])));
}

let draft=null;
function editExercise(day,i){
  const e=i<0?{id:core.uid(),name:'',sets:3,reps:10,target:'10',unit:'reps',weight:0,rest:90,figure:null,photo:null}:day.exercises[i];
  draft={figure:e.figure,photo:e.photo,newPhoto:null};
  const list=()=>dayBy(day.id)?.exercises??[]; // otra pestaña pudo cambiar la rutina
  openDlg(`<h2>${i<0?'Nuevo ejercicio':'Editar ejercicio'}</h2><div class="stack">
  <div class="hero" id="ex-pic" style="height:150px;margin:0"></div>
  <div class="row"><button class="grow" data-dlg="figs">Elegir dibujo</button><button class="grow" data-dlg="photo">Usar mi foto</button></div>
  <div class="figs" id="ex-figs" hidden><button data-dlg="fig" data-k="">Automático según el nombre</button>${Object.entries(FIGURES).map(([k,f])=>`<button data-dlg="fig" data-k="${k}">${drawn(k)}${f.label}</button>`).join('')}</div>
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
      const name=$('#ex-name').value.trim(),sets=core.parseNum($('#ex-sets').value),rv=$('#ex-reps').value.trim(),reps=parseReps($('#ex-unit').value==='secs'&&/^\d+$/.test(rv)?rv+' s':rv),wt=$('#ex-weight').value.trim(),weight=wt?core.parseNum(wt):0,rest=parseRest($('#ex-rest').value,90);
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
  const unit=$('#ex-unit'),label=()=>{$('#ex-reps-l').textContent=unit.value==='secs'?'Tiempo (30 o 20 min)':'Reps (10 o 8-12)'};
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
    save(){const r=core.parseNum($('#set-reps').value),w=core.parseNum($('#set-weight').value||'0');if(!(Number.isInteger(r)&&r>=0&&r<=core.maxOf(d.unit)&&w>=0&&w<=2000)){$('#set-err').hidden=false;return}const v=live();if(v){v.reps=r;v.weight=w}save();closeDlg();render()},
    del(){if(live())core.removeSet(state.session,x,i);save();closeDlg();render()}});
}

/* ---------- archivos ---------- */
async function saveFile(name,blob){
  try{
    if(nat.native){await nat.shareFile(name,blob);return true}
    if(window.claude?.use){const d=await window.claude.use('downloads');if(!d)return toast('Aquí no se pueden descargar archivos.');await d.save({filename:name,data:blob});return true}
    const file=new File([blob],name,{type:blob.type});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return true}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true;
  }catch(x){if(x?.name!=='AbortError'&&x?.code!=='declined')toast('No se pudo guardar el archivo.')}
}
const refreshCoach=()=>{loadMine().catch(()=>{});loadTeam();loadNews().catch(()=>{})};
const preview=days=>days.map(d=>`<h2>${esc(d.name)}</h2><ul class="exs">${d.exercises.map(e=>`<li><div class="pic">${pic(e)}</div><div class="grow"><b>${esc(e.name)}</b><span class="dim">${plan(e)}</span></div></li>`).join('')}</ul>`).join('');
function putRoutine(days,replace){
  // Conserva la imagen que ya habías elegido para el mismo ejercicio.
  const pics=new Map(state.days.flatMap(d=>d.exercises).filter(e=>e.photo||e.figure).map(e=>[core.norm(e.name),e]));
  for(const d of days){d.id=core.uid();for(const e of d.exercises){e.id=core.uid();const p=pics.get(core.norm(e.name));if(p){e.photo=p.photo;e.figure=p.figure}else e.photo=null;if(e.weight)e.weightAt=Date.now()}}
  state.days=replace?days:[...state.days,...days];save();go({tab:'rutina',editDay:null,dayId:null});okToast('Rutina guardada.');
}
function confirmSend(days,errs){
  const p=pupil;
  openDlg(`<h2>Rutina para ${esc(p.name)}</h2>${errs.length?`<p class="err">${plural(errs.length,'fila quedó','filas quedaron')} fuera por errores: ${errs.slice(0,5).map(e=>esc(`fila ${e.row}`)).join(', ')}.</p>`:''}${preview(days)}<div class="stack" style="margin-top:16px"><label>Mensaje para tu alumno (opcional)<input id="se-note" maxlength="500" autocomplete="off" placeholder="Parte con poco peso esta semana"></label><button class="main" data-dlg="send">Mandar</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{async send(b){
    b.disabled=true;
    try{await cloud.sendRoutine(p.id,days.map(d=>({...d,exercises:d.exercises.map(({photo,weightAt,...e})=>e)})),$('#se-note').value.trim());closeDlg();toast(`Rutina enviada a ${p.name}.`)}catch(x){b.disabled=false;toast(x.message)}
  }});
}
async function importXlsx(file,send){
  let r;
  try{if(file.size>1e7)throw new Error('El archivo es demasiado grande para ser una rutina.');r=parseSheets(readXlsx(await file.arrayBuffer()))}
  catch(x){return ask('No se pudo leer el Excel',x.message,[{label:'Descargar plantilla',run:acts.template}])}
  const n=r.days.reduce((a,d)=>a+d.exercises.length,0);
  const errs=r.errors.length?`<h2>${plural(r.errors.length,'fila con problemas','filas con problemas')}</h2><ul class="err">${r.errors.slice(0,20).map(e=>`<li>${e.row?`Fila ${e.row}${e.sheet?` (${esc(e.sheet)})`:''}: `:''}${esc(e.message)}</li>`).join('')}</ul>${n?'<p class="dim">Si guardas ahora, esas filas quedan fuera.</p>':''}`:'';
  if(!n) return openDlg(`<h2>No pude importar la rutina</h2>${errs}<div class="stack" style="margin-top:16px"><button class="wide" data-dlg="tpl">Descargar plantilla</button><button class="wide bare" data-dlg="close">Cerrar</button></div>`,{tpl(){closeDlg();acts.template()}});
  if(send) return send(r.days,r.errors);
  const old=state.days.length;
  openDlg(`<h2>Así quedó tu rutina</h2><p class="dim">${plural(r.days.length,'día','días')}, ${plural(n,'ejercicio','ejercicios')}</p>${errs}${preview(r.days)}
  <div class="stack" style="margin-top:16px"><button class="main" data-dlg="add">${old?'Agregar a mi rutina':'Guardar rutina'}</button>${old?'<button class="wide danger" data-dlg="replace">Reemplazar mi rutina actual</button>':''}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,{
    add(){apply(false)},replace(){apply(true)}});
  function apply(replace){
    closeDlg();putRoutine(r.days,replace);
  }
}
async function importBackup(file){
  let b;
  try{b=core.checkBackup(JSON.parse(await file.text()))}catch(x){return ask('No se pudo restaurar',x instanceof SyntaxError?'Este archivo no es una copia válida de la app.':x.message,[])}
  ask('Restaurar copia',`La copia tiene ${plural(b.state.days.length,'día','días')} de rutina y ${plural(b.state.history.length,'entrenamiento','entrenamientos')}. Reemplazará todo lo que hay ahora en la app.`,[{label:'Reemplazar todo',cls:'danger',async run(){
    let ok=true;
    try{for(const [k,v] of Object.entries(b.photos))await store.putPhoto(k,v)}catch{ok=false}
    replaceAll(store.upgrade(b.state));save();go({tab:'hoy',sub:null,editDay:null,dayId:null});okToast(ok?'Copia restaurada.':'Copia restaurada, pero no se pudieron guardar sus fotos.');
  }}]);
}

/* ---------- aviso y pantalla encendida ---------- */
let lock=null,holding=false;
async function wake(){
  if(nat.native) return nat.keepAwake(view.train);
  if(!view.train){lock?.release().catch(()=>{});lock=null;return}
  if((lock&&!lock.released)||document.visibilityState!=='visible') return;
  try{const l=await navigator.wakeLock?.request('screen');if(l){if(view.train&&(!lock||lock.released))lock=l;else l.release()}}catch{}
}
const behind=(title,body)=>{if(!nat.native&&document.visibilityState==='hidden')push.show({title,body},'alarma')}; // si la app quedó detrás de otra pero sigue viva
const alarm=notes=>{if(state.settings.sound&&!(nat.native&&document.visibilityState==='hidden'))sound.ring(notes,state.settings.volume)};
setInterval(()=>{
  const s=state.session; if(!s) return;
  const i=s.index,go=s.work&&Date.now()>=s.work.start;
  if(go&&!holding) alarm(sound.START); // empieza la cuenta
  holding=!!go;
  if(core.finishWork(s,Date.now())){holding=false;save();alarm(sound.ALARMS[state.settings.workAlarm].notes);behind('¡Tiempo!','Serie guardada. Empieza el descanso.');if(view.train)refreshTrain(s.index!==i||core.isComplete(s));else toast('¡Tiempo! Serie guardada.')}
  else if(core.finishRest(s,Date.now())){endUntil=Date.now()+3500;save();alarm(sound.ALARMS[state.settings.restAlarm].notes);behind('Terminó el descanso','A la siguiente serie.');if(view.train)refreshTrain(s.index!==i);else toast('Terminó el descanso.')}
  else if(view.train) paintClock();
},250);
// Si está escribiendo un número, no se lo borramos al terminar el descanso, salvo que toque otro ejercicio.
let stale=false;
function refreshTrain(moved){if(!moved&&document.activeElement?.dataset?.in){stale=true;paintClock()}else{stale=false;render()}}

/* ---------- acciones ---------- */
const LIMIT={reps:[1,1000,1],weight:[0,2000,2.5],rest:[0,3600,15]};
const limitOf=k=>k==='reps'?core.maxOf(state.session.exercises[state.session.index].unit):LIMIT[k][1];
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
// Quita del teléfono todo lo de la cuenta.
function forget(){clearTimeout(syncT);state=core.emptyState();store.save(state);push.mirror(state);store.clearPhotos();synced='';forgetPeople();go({entry:'entrar',tab:'hoy',sub:null,editDay:null,pupil:null})}
// Con cuenta, lo borrado se anota para que no vuelva desde otro teléfono.
const bury=ids=>{state.gone=[...new Set([...(state.gone??[]),...ids])].slice(-2000)};
function replaceAll(next){
  const old=state,gone=new Set(old.gone);
  for(const w of next.history) if(gone.has(w.id)) w.id=core.uid();
  const ids=new Set(next.history.map(w=>w.id));
  state={...next,owner:old.owner,gone:old.gone}; bury(old.history.filter(w=>!ids.has(w.id)).map(w=>w.id));
}
const acts={
  entry(b){go({entry:b.dataset.v})},
  confirmed(){tryConfirmed()},
  resend(){cloud.resend(pending()).then(()=>toast('Mensaje enviado de nuevo. Revisa también Spam.',6000)).catch(x=>toast(x.message,6000))},
  otherMail(){setPending('');go({entry:'crear'})},
  entryMenu(){openDlg(`<h2>Más opciones</h2><div class="stack"><button class="wide" data-dlg="role">${view.profe?'Soy alumno':'Soy profe'}</button><button class="wide" data-dlg="skip">Seguir sin cuenta</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{role(){closeDlg();go({profe:!view.profe})},skip(){closeDlg();const free=()=>{try{localStorage.setItem('gym-sin-cuenta','1')}catch{}go({entry:null})};
    if(!cloud.locked()) return free();
    ask('¿Seguir sin cuenta?','Se quitarán de este teléfono la rutina y los entrenamientos de la cuenta anterior. Lo que ya se guardó en esa cuenta no se pierde.',[{label:'Quitar los datos y seguir',cls:'danger',async run(){await push.disable();pushOn=false;await cloud.signOut();forget();free()}}])}})},
  async logout(){
    if(state.session) return toast('Primero termina tu entrenamiento.');
    let ok=true;try{await sync()}catch{ok=false}
    ask('¿Cerrar sesión?',(ok?'Tus datos están guardados en tu cuenta y se quitarán de este teléfono.':'No hay conexión: los últimos cambios no se guardaron en tu cuenta y se perderán.')+(store.photos.size?' Las fotos de tus ejercicios están solo aquí y se borrarán.':''),[{label:'Cerrar sesión',cls:'danger',async run(){clearTimeout(syncT);await stopPush();await cloud.signOut();forget()}}]);
  },
  tab(b){go({tab:b.dataset.v,sub:null,editDay:null,dayId:null,pupil:null});if(b.dataset.v==='coach')refreshCoach()},
  chooseDay(b){view.dayId=b.dataset.id;const x=$('.chips').scrollLeft;render();$('.chips').scrollLeft=x},
  start(b){if(state.session)return acts.resume();if(!dayBy(b.dataset.id)?.exercises.length)return;sound.unlock();core.startSession(state,b.dataset.id,Date.now());save();nat.permission().catch(()=>{});go({train:true})},
  resume(){sound.unlock();go({train:true})},
  minimize(){go({train:false,tab:'hoy'})},
  // Un toque para saltar que llega justo cuando el descanso terminó no es una serie.
  clock(){if(endUntil-Date.now()>2700)return;sound.unlock();const r=core.tapClock(state.session,Date.now());if(r==='ignored')return;sound.hush();endUntil=0;navigator.vibrate?.(40);save();render()},
  undo(){if(core.undoSet(state.session)){save();render();okToast('Quitaste la última serie.')}},
  addSet(){state.session.exercises[state.session.index].sets++;save();render()},
  nav(b){const s=state.session;core.stopWork(s);s.index=Math.min(s.exercises.length-1,Math.max(0,s.index+ +b.dataset.d));save();go({})},
  editSet(b){editSet(+b.dataset.i)},
  step(b){const k=b.dataset.k,[lo,,by]=LIMIT[k],hi=limitOf(k),s=state.session,e=s.exercises[s.index],v=Math.min(hi,Math.max(lo,e[k]+(k==='reps'&&e.unit==='secs'?(e.reps>=300?60:5):by)*b.dataset.d));setValue(k,v);const i=$('#in-'+k);i.value=num(v);if(k==='rest')commitRest()},
  finish(){
    const n=state.session.order.length;
    if(!n) return ask('Salir sin guardar','Todavía no marcaste ninguna serie.',[{label:'Cancelar entrenamiento',cls:'danger',run(){state.session=null;save();go({train:false})}}]);
    ask('¿Terminar el entrenamiento?',`Llevas ${plural(n,'serie marcada','series marcadas')}.`,[{label:'Guardar entrenamiento',cls:'main',run:acts.saveWorkout},{label:'Descartar todo',cls:'danger',run(){state.session=null;save();go({train:false})}}]);
  },
  saveWorkout(){const before={days:state.days,history:[...state.history]},w=core.finishSession(state,Date.now());save();go({train:false,tab:'historial',dayId:null});okToast(w?'Entrenamiento guardado.':'No había series para guardar.');if(w&&!failed){const won=newMedals(before,state,new Date());if(won.length)celebrate(won)}},
  newDay(){const d={id:core.uid(),name:`Día ${state.days.length+1}`,weekday:null,exercises:[]};state.days.push(d);save();go({tab:'rutina',editDay:d.id});$('#day-name').select()},
  openDay(b){go({tab:'rutina',editDay:b.dataset.id})},
  closeDay(){go({editDay:null})},
  moveDay(b){const i=+b.dataset.i;state.days.splice(i-1,0,...state.days.splice(i,1));save();render()},
  moveEx(b){const i=+b.dataset.i,x=dayBy(view.editDay).exercises;x.splice(i-1,0,...x.splice(i,1));save();render()},
  editEx(b){editExercise(dayBy(view.editDay),+b.dataset.i)},
  delDay(){const d=dayBy(view.editDay);ask(`¿Borrar "${d.name}"?`,'Se borra el día con sus ejercicios. Tu historial se conserva.',[{label:'Borrar día',cls:'danger',run(){state.days=state.days.filter(x=>x.id!==d.id);save();go({editDay:null})}}])},
  delWorkout(b){ask('¿Borrar este entrenamiento?','No se puede deshacer.',[{label:'Borrar',cls:'danger',run(){state.history=state.history.filter(w=>w.id!==b.dataset.id);bury([b.dataset.id]);save();render()}}])},
  wipe(){ask('¿Borrar todos tus datos?','Se borran tu rutina, tu historial, tus fotos y tu configuración. No se puede deshacer. Si dudas, guarda una copia antes.',[{label:'Borrar todo',cls:'danger',run(){replaceAll(core.emptyState());save();store.clearPhotos();go({tab:'hoy',sub:null,editDay:null,dayId:null});okToast('Se borró todo.')}}])},
  async pushOn(){try{await push.enable();try{await registerPush()}catch(x){await push.disable();throw x}pushOn=true;render();toast(`Listo. Te avisaré cada día cerca de las ${push.hour()}:00.`,5000)}catch(x){toast(x.message||'No se pudieron activar.',6000)}},
  async pushOff(){await stopPush();render();toast('Notificaciones desactivadas.')},
  async pushTest(){if(!await push.show(notice(state,new Date())))toast('No se pudo mostrar la notificación.')},
  howto(b){const e=b.dataset.i===undefined?state.session?.exercises[state.session.index]:(state.session?.dayId===b.dataset.day?state.session:dayBy(b.dataset.day))?.exercises[b.dataset.i];if(e)howTo(e)},
  goto(b){const v=b.dataset.v;if(v==='coach')refreshCoach();go(SECTIONS[v]?{tab:'config',sub:v}:{tab:v,sub:null})},
  postNews(){openDlg(`<h2>Publicar una noticia</h2><p class="dim">La verán todos en su inicio.</p><div class="stack" style="margin-top:12px"><label>Título<input id="nw-title" maxlength="80" autocomplete="off"></label><label>Texto<textarea id="nw-text" maxlength="600" rows="5"></textarea></label><p class="err" id="nw-err" role="alert" hidden></p><button class="main" data-dlg="save">Publicar para todos</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{async save(b){
    const title=$('#nw-title').value.trim(),text=$('#nw-text').value.trim(),fail=t=>{b.disabled=false;const e=$('#nw-err');if(e){e.textContent=t;e.hidden=false}};
    if(!title||!text) return fail('Escribe el título y el texto.');
    b.disabled=true;try{await cloud.postNews(title,text);closeDlg();await loadNews();render();toast('Noticia publicada.')}catch(x){fail(x.message)}
  }})},
  dropNews(b){ask('¿Borrar esta noticia?','Dejará de verse para todos.',[{label:'Borrar',cls:'danger',async run(){try{await cloud.dropNews(b.dataset.id);await loadNews();render()}catch(x){toast(x.message)}}}])},
  tour(){tour()},
  async install(){
    if(!installer) return openDlg(`<h2>Instalar en tu ${device}</h2>${installSteps()}<p class="dim">Así ocupa toda la pantalla y funciona sin internet.</p><button class="main" data-dlg="close">Entendido</button>`);
    const p=installer;installer=null;try{await p.prompt();gone=(await p.userChoice)?.outcome==='accepted'}catch{}render();
  },
  skipInstall(){try{localStorage.setItem(SEEN,'1')}catch{}go({entry:cloud.enabled?'entrar':null})},
  async copyLink(){try{await navigator.clipboard.writeText(location.origin+location.pathname);toast('Enlace copiado. Ahora ábrelo en Safari.',5000)}catch{toast('No se pudo copiar. Escribe 1-paso.vercel.app en Safari.',6000)}},
  hideInstall(){try{localStorage.setItem('gym-instalar','no')}catch{}render()},
  legal(b){
    if(!view.entry) return legal(b.dataset.v);
    legal(b.dataset.v); // el formulario sigue detrás con lo escrito
  },
  askTeacher(){
    const r=team?.ask;
    openDlg(`<h2>Verificación de profe</h2><div class="stack"><label>Tu nombre completo<input id="at-name" maxlength="60" autocomplete="name" value="${esc(r?.nombre??state.profile.name??'')}"></label><label>Título, institución, año o certificaciones<textarea id="at-proof" maxlength="500" rows="5" placeholder="Preparador físico, Instituto X, 2020. Instagram @…">${esc(r?.acredita??'')}</textarea></label><p class="dim">No pongas tu RUT ni números de documentos. Si hace falta algo más, te escribiremos a tu correo.</p><p class="err" id="at-err" role="alert" hidden></p><button class="main" data-dlg="save">Mandar</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{async save(b){
      const name=$('#at-name').value.trim(),proof=$('#at-proof').value.trim(),fail=t=>{b.disabled=false;const e=$('#at-err');if(e){e.textContent=t;e.hidden=false}};
      if(name.length<2) return fail('Escribe tu nombre.');
      if(proof.length<10) return fail('Cuéntanos un poco más de tu formación.');
      b.disabled=true;
      try{await cloud.askTeacher(name,proof);closeDlg();await loadTeam();render();toast(team?.ask?.estado==='verificado'?'Listo, ya eres profe verificado.':'Solicitud enviada.')}catch(x){fail(x.message)}
    }});
  },
  reviewTeacher(b){
    const q=queue.find(x=>x.id===b.dataset.id),ok=!!b.dataset.ok;if(!q)return;
    ask(ok?`¿Aprobar a ${q.nombre}?`:`¿Rechazar a ${q.nombre}?`,ok?'Podrá recibir alumnos y ver sus entrenamientos. Aprueba solo si comprobaste quién es.':'Verá que no fue aprobado y podrá corregir su solicitud.',[{label:ok?'Aprobar':'Rechazar',cls:ok?'main':'danger',async run(){try{if(!await cloud.review(q.id,ok,q.pedido)){await loadTeam();return toast('La solicitud cambió. Revísala de nuevo.',6000)}queue=queue.filter(x=>x!==q);render();toast(ok?'Profe aprobado.':'Solicitud rechazada.')}catch(x){toast(x.message)}}}]);
  },
  deleteAccount(){
    if(state.session) return toast('Primero termina tu entrenamiento.');
    ask('¿Eliminar tu cuenta?',`Se borran para siempre tu cuenta y tus datos del servidor y de este teléfono.${isTeacher()?' Tus alumnos dejarán de estar contigo.':''} Si quieres conservarlos, guarda una copia antes.`,[{label:'Continuar',cls:'danger',run(){ask('Última confirmación','Esto no se puede deshacer.',[{label:'Eliminar mi cuenta para siempre',cls:'danger',async run(){
      try{clearTimeout(syncT);await syncing?.catch(()=>{});await stopPush();await cloud.deleteAccount();forget();toast('Tu cuenta fue eliminada.')}catch(x){toast(x.message)}
    }}])}}]);
  },
  reloadTeam(){team=null;render();loadTeam()},
  async shareCode(){const text=`Únete conmigo en 1•paso: abre https://1-paso.vercel.app, crea tu cuenta y en la pestaña Coach escribe el código ${team.ask.codigo}`;try{if(nat.native)await nat.shareText(text);else if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Mensaje copiado.')}}catch(x){if(x?.name!=='AbortError')toast('No se pudo compartir.')}},
  pupil(b){openPupil(b.dataset.id)},
  dropPupil(){const p=pupil;ask(`¿Dejar de ser profe de ${p.name}?`,'Ya no verás su rutina ni sus entrenamientos. Sus datos no se borran.',[{label:'Dejar de ser su profe',cls:'danger',async run(){try{await cloud.unlink(p.id);team=null;go({pupil:null});loadTeam()}catch(x){toast(x.message)}}}])},
  sendRoutine(){
    const own=state.days.filter(d=>d.exercises.length).length;
    openDlg(`<h2>Mandar una rutina a ${esc(pupil.name)}</h2><p class="dim">La recibe en su pestaña Coach y decide si la usa.</p><div class="stack" style="margin-top:14px"><button class="wide" data-dlg="xl">Subir un Excel</button>${own?`<button class="wide" data-dlg="own">Usar mi rutina (${plural(own,'día','días')})</button>`:''}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,{xl(){closeDlg();$('#f-send').click()},own(){confirmSend(state.days.filter(d=>d.exercises.length),[])}});
  },
  join(){
    openDlg(`<h2>Unirme a mi profe</h2><div class="stack"><label>Código<input id="jo-code" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC234"></label><label>Tu nombre<input id="jo-name" maxlength="60" autocomplete="name" value="${esc(state.profile.name||cloud.user().name)}"></label><p>Tu profe verá tu rutina, todos tus entrenamientos y tu foto de perfil. Puedes dejarlo cuando quieras.</p><label class="opt"><span>Compartir también mis datos<small>Altura, peso, edad y basal</small></span><input type="checkbox" role="switch" id="jo-share"></label><p class="err" id="jo-err" role="alert" hidden></p><button class="main" data-dlg="save">Unirme</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{async save(b){
      const code=$('#jo-code').value.replace(/\s/g,'').toUpperCase(),name=$('#jo-name').value.trim(),fail=t=>{const e=$('#jo-err');b.disabled=false;if(e){e.textContent=t;e.hidden=false}};
      if(!/^[A-Z2-9]{6}$/.test(code)) return fail('El código tiene 6 letras o números.');
      if(!name) return fail('Escribe tu nombre.');
      b.disabled=true;
      try{const t=await cloud.join(code,name,$('#jo-share').checked);if(!t)return fail('No encontré ese código. Revísalo con tu profe.');closeDlg();await sync().catch(()=>{});await loadMine();render();toast(`Listo, ahora entrenas con ${t}.`)}catch(x){fail(x.message)}
    }});
  },
  leave(){ask(`¿Dejar a ${mine.name}?`,'Ya no podrá ver tus entrenamientos. Tu rutina se queda contigo.',[{label:'Dejar a este profe',cls:'danger',async run(){try{await cloud.unlink();mine={};render()}catch(x){toast(x.message)}}}])},
  openInbox(){
    const days=mine.days;
    openDlg(`<h2>Rutina de ${esc(mine.name)}</h2>${mine.note?`<p>${esc(mine.note)}</p>`:''}${preview(days)}<div class="stack" style="margin-top:16px"><button class="main" data-dlg="use">Usar esta rutina</button>${state.days.length?'<button class="wide" data-dlg="add">Agregarla a la que tengo</button>':''}<button class="wide bare danger" data-dlg="no">No la quiero</button><button class="wide bare" data-dlg="close">Decidir después</button></div>`,{use(){take(true)},add(){take(false)},no(){done()}});
    function take(replace){putRoutine(days,replace);done()}
    function done(){closeDlg();mine={...mine,days:null,note:''};render();cloud.clearInbox().catch(()=>{})}
  },
  async role(){const next=isTeacher()?'alumno':'profe';try{await cloud.setRole(next);team=null;render();loadTeam();toast(next==='profe'?'Ahora eres profe: mira la pestaña Coach.':'Volviste al modo alumno.')}catch(x){toast(x.message)}},
  editCoach(){
    const c=state.coach??{name:'',phone:'',link:'',price:''};
    openDlg(`<h2>${state.coach?'Datos del coach':'Agregar a mi coach'}</h2><div class="stack"><label>Nombre<input id="co-name" maxlength="60" autocomplete="off" value="${esc(c.name)}"></label><label>WhatsApp<input id="co-phone" type="tel" inputmode="tel" autocomplete="off" placeholder="9 1234 5678" value="${c.phone?'+'+esc(c.phone):''}"></label><label>Plan y precio (opcional)<input id="co-price" maxlength="40" autocomplete="off" placeholder="$30.000 al mes" value="${esc(c.price)}"></label><label>Link de pago (opcional)<input id="co-link" type="url" inputmode="url" autocapitalize="none" autocomplete="off" placeholder="https://" value="${esc(c.link)}"></label><p class="err" id="co-err" role="alert" hidden></p><button class="main" data-dlg="save">Guardar</button>${state.coach?'<button class="wide bare danger" data-dlg="del">Quitar coach</button>':''}<button class="wide bare" data-dlg="close">Cancelar</button></div>`,{
      save(){
        const v=k=>$('#co-'+k).value.trim(),phone=core.phoneOf(v('phone')),link=core.linkOf(v('link')),fail=t=>{const e=$('#co-err');e.textContent=t;e.hidden=false};
        if(!v('name')) return fail('Escribe el nombre de tu coach.');
        if(v('phone')&&!phone) return fail('Revisa el WhatsApp, por ejemplo 9 1234 5678. Si es de otro país, empieza con + y el código.');
        if(v('link')&&!link) return fail('Revisa el link de pago: debe empezar con https://');
        state.coach=core.readCoach({name:v('name'),phone,link,price:v('price')});save();closeDlg();render();
      },
      del(){state.coach=null;save();closeDlg();render()}});
  },
  async shareReport(){const text=weekReport(state,new Date());try{if(nat.native)await nat.shareText(text);else if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Progreso copiado. Pégalo donde quieras.')}}catch(x){if(x?.name!=='AbortError')toast('No se pudo compartir.')}},
  addNote(){openDlg(`<h2>Nuevo recordatorio</h2><div class="stack"><label>Qué quieres recordar<input id="note-text" maxlength="200" placeholder="Bajar lento en la sentadilla" autocomplete="off"></label><button class="main" data-dlg="save">Guardar</button><button class="wide bare" data-dlg="close">Cancelar</button></div>`,{save(){const text=$('#note-text').value.trim();if(!text)return $('#note-text').focus();state.notes.push({id:core.uid(),text});save();closeDlg();render()}});$('#note-text').focus()},
  doneNote(b){state.notes=state.notes.filter(n=>n.id!==b.dataset.id);save();render()},
  sub(b){sound.hush();if(b.dataset.v==='ayuda')return tour();checkPush();go({sub:b.dataset.v||null})},
  set(b){state.settings[b.dataset.k]=b.dataset.v;save();render();if(b.dataset.k==='volume')acts.testSound({dataset:{k:'restAlarm'}})},
  setAlarm(b){state.settings[b.dataset.k]=b.dataset.v;save();render();acts.testSound(b)},
  testSound(b){sound.unlock();sound.ring(sound.ALARMS[state.settings[b.dataset.k]].notes,state.settings.volume)},
  pickFace(){$('#f-face').click()},
  dropFace(){ask('¿Quitar tu foto?','',[{label:'Quitar',cls:'danger',run(){setFace('');okToast('Foto quitada.')}}])},
  saveProfile(){
    const val=k=>$('#pf-'+k).value.trim(),number=k=>val(k)?core.parseNum(val(k).replace(/\s*cm$/i,'')):null,p={name:val('name'),height:number('height'),weight:number('weight'),birth:val('birth'),sex:val('sex')};
    if(p.height>0&&p.height<2.6) p.height=Math.round(p.height*100); // escribió 1,75
    const ok=core.readProfile(p),bad=['height','weight','birth'].find(k=>(p[k]??'')!==(ok[k]??''));
    if(bad){const e=$('#pf-err');e.textContent={height:'Revisa la altura en centímetros, por ejemplo 170.',weight:'Revisa el peso en kilos, por ejemplo 70,5.',birth:'Revisa la fecha de nacimiento.'}[bad];e.hidden=false;return}
    state.profile={...ok,photo:state.profile.photo};save();go({});okToast('Datos guardados.');
  },
  more(){view.shown+=30;render()},
  pickXlsx(){$('#f-xlsx').click()},
  pickBackup(){$('#f-backup').click()},
  template(){saveFile('plantilla-rutina.xlsx',new Blob([makeTemplate()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))},
  sample(){state.days=parseSheets([{name:'',rows:SAMPLE}]).days;save();go({tab:'hoy'})},
  async export(){const used=usedPhotos(),d=new Date(),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
    if(await saveFile(`1paso-copia-${day}.json`,new Blob([JSON.stringify({state:{...state,session:null},photos:Object.fromEntries([...store.photos].filter(([k])=>used.has(k)))})],{type:'application/json'}))===true){state.backupAt=Date.now();save()}},
};
document.addEventListener('click',ev=>{
  if(document.activeElement?.id==='in-rest')commitRest(); // en iPhone un botón no quita el foco
  const b=ev.target.closest('[data-act],[data-dlg]'); if(!b) return;
  if(b.dataset.dlg) return b.dataset.dlg==='close'?closeDlg():dlgActs[b.dataset.dlg]?.(b);
  acts[b.dataset.act]?.(b);
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.dataset.in&&state.session){const k=t.dataset.in,[lo]=LIMIT[k],hi=limitOf(k),v=core.parseNum(t.value);if(v>=lo&&v<=hi&&(k==='weight'||Number.isInteger(v)))setValue(k,v)}
  const d=view.editDay&&dayBy(view.editDay);
  if(d&&t.id==='day-name'&&t.value.trim()){d.name=t.value.trim();save()}
  if(d&&t.id==='day-week'){d.weekday=t.value===''?null:+t.value;save()}
});
document.addEventListener('change',ev=>{
  if(ev.target.id==='set-share'){const on=ev.target.checked;cloud.share(on).then(()=>{mine.share=on}).catch(x=>{toast(x.message);render()})}
  if(ev.target.id==='set-hour'){push.setHour(+ev.target.value);registerPush().then(()=>toast(`Te avisaré cerca de las ${push.hour()}:00.`)).catch(x=>toast(x.message))}
  if(ev.target.id==='set-sound'){state.settings.sound=ev.target.checked;if(!ev.target.checked)sound.hush();save()}
  if(ev.target.id==='in-rest')commitRest()});
document.addEventListener('focusin',ev=>{if(ev.target.dataset?.in)ev.target.select()});
document.addEventListener('focusout',ev=>{
  const k=ev.target.dataset?.in; if(!k||!state.session) return;
  ev.target.value=num(state.session.exercises[state.session.index][k]);
  if(stale) setTimeout(()=>{if(stale&&view.train)refreshTrain()},300); // después del toque que quitó el foco
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.dataset?.in)ev.target.blur()});
const onFile=(id,fn)=>$(id).addEventListener('change',ev=>{const f=ev.target.files[0];ev.target.value='';if(f)fn(f)});
onFile('#f-xlsx',f=>importXlsx(f)); onFile('#f-send',f=>importXlsx(f,confirmSend)); onFile('#f-backup',importBackup);
onFile('#f-photo',async f=>{const d=draft;try{const p=await store.shrink(f);if(draft===d&&dlg.open){draft={figure:d.figure,photo:null,newPhoto:p};paintDraft()}}catch(x){const p=$('#ex-err');if(p){p.textContent=x.message;p.hidden=false}}});
onFile('#f-face',async f=>{try{setFace(await store.shrink(f,true));okToast('Foto guardada.')}catch(x){toast(x.message)}});
addEventListener('online',()=>sync().catch(()=>{}));
document.addEventListener('submit',ev=>{ev.preventDefault();if(ev.target.id==='entry')submitEntry()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&view.entry==='correo')tryConfirmed(true);if(document.visibilityState==='visible'){sync().catch(()=>{});refreshCoach()}if(document.visibilityState==='visible'){if(view.train){wake();paintClock()}else if(view.tab==='hoy'&&!dlg.open)render()}});
store.onOtherTab(()=>{state=store.load();if(dlg.open)dlg.addEventListener('close',render,{once:true});else render()});

// Android ofrece instalar la app con un botón propio.
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;if(view.tab==='config'&&!view.sub&&!dlg.open)render()});
addEventListener('appinstalled',()=>{installer=null;gone=true;if(!dlg.open)render()});
// Botón atrás de Android: cierra lo que está encima; en el inicio, sale de la app. Cada nivel abierto es una entrada del historial.
if(!ios){
  let pushed=history.state?.n??0;
  const depth=()=>(dlg.open?1:0)+(view.entry?(view.entry==='entrar'?0:1):view.train?1:(view.tab==='hoy'?0:1)+(view.sub||view.editDay||view.pupil?1:0));
  const up=()=>dlg.open?closeDlg():view.entry?go({entry:'entrar'}):view.train?acts.minimize():view.sub||view.editDay||view.pupil?go({sub:null,editDay:null,pupil:null}):go({tab:'hoy'});
  document.addEventListener('click',()=>{while(pushed<depth())history.pushState({n:++pushed},'')}); // después del manejador de acciones, en el mismo toque
  addEventListener('popstate',e=>{pushed=e.state?.n??0;if(depth()>pushed)up();else history.back()});
}
const cover=$('#cover');
cover.addEventListener('click',()=>cover.remove());
cover.addEventListener('animationend',ev=>{if(ev.target===cover)cover.remove()});
const mailLink=cloud.fromMail();
if(mailLink?.kind==='nueva'){recoveryToken=mailLink.token;view.entry='nueva'}
else if(cloud.locked()&&!state.session) view.entry='entrar';
else if(cloud.enabled&&!cloud.user()&&!state.session){let skip=null;try{skip=localStorage.getItem('gym-sin-cuenta')}catch{}if(pending()&&!mailLink)view.entry='correo';else if(!skip||mailLink)view.entry='entrar'}
if(!mailLink&&welcome()) view.entry='instalar';
if(state.session){view.train=true;cover.remove()} // en pleno entrenamiento, directo al reloj
render();
push.mirror(state);checkPush();registerPush().catch(()=>{});sync().catch(()=>{}).then(()=>{if(quiet())checkTerms()});refreshCoach();
if(mailLink?.kind==='confirmado') ask('¡Correo confirmado!','Tu cuenta está lista. Si instalaste 1•paso en tu teléfono, vuelve a la app y entra con tu correo.',[]);
if(mailLink?.kind==='vencido') ask('El enlace venció','Pide uno nuevo desde la app.',[]);
store.openPhotos(usedPhotos()).then(()=>{if(store.photos.size&&!dlg.open&&!document.activeElement?.matches('input,select'))render()});
navigator.storage?.persist?.().catch(()=>{});
// Se actualiza sola: busca versión nueva al abrir y cada vez que vuelves a la app. Recarga solo cuando no interrumpe nada.
nat.onBack();setAlarm();setTimeout(warm,4000);
if(!nat.native&&'serviceWorker' in navigator&&window.top===window){
  const sw=navigator.serviceWorker;let had=!!sw.controller,fresh=false,last=0;
  const look=()=>{if(document.visibilityState==='visible'&&Date.now()-last>1000){last=Date.now();sw.getRegistration().then(r=>r?.update()).catch(()=>{})}};
  sw.addEventListener('controllerchange',()=>{if(had)fresh=true;had=true});
  sw.register('sw.js',{type:'module'}).catch(()=>{});
  document.addEventListener('visibilitychange',look);setInterval(look,30*60000);
  setInterval(()=>{if(fresh&&!state.session&&!dlg.open&&!view.entry&&!syncing&&!document.activeElement?.matches('input,select')){fresh=false;location.reload()}},700);
}
try{const v=localStorage.getItem('gym-version');if(v&&v!==VERSION)toast(`1•paso se actualizó a la versión ${VERSION}.`);localStorage.setItem('gym-version',VERSION)}catch{}
