// Desafíos y medallas. Todo se calcula desde el historial: no hay nada extra que guardar.
import {norm,pickDay,duration} from './core.js';
import {defaultUnit} from './figures.js';
const monday=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7)};
const dayKey=t=>new Date(t).toDateString();
const sets=h=>h.reduce((a,w)=>a+w.exercises.reduce((b,e)=>b+e.done.length,0),0);

// Más peso que nunca en un ejercicio ya hecho antes.
export function records(history){
  const best=new Map(),out=[];
  for(const w of history) for(const e of w.exercises){
    const k=norm(e.name),top=Math.max(0,...e.done.map(d=>d.weight)),old=best.get(k)??0;
    if(old>0&&top>old) out.push({name:e.name,weight:top,t:w.start});
    if(top>old) best.set(k,top);
  }
  return out;
}

export function streak(history,now){
  const weeks=new Set(history.map(w=>monday(w.start).getTime()));
  const before=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-7).getTime()};
  const run=t=>{let n=0;while(weeks.has(t)){n++;t=before(t)}return n};
  const cur=monday(now).getTime();
  return {now:run(weeks.has(cur)?cur:before(cur)),best:Math.max(0,...[...weeks].map(run))};
}

export function weekGoals(state,now){
  const from=monday(now).getTime(),week=state.history.filter(w=>w.start>=from);
  const days=state.days.filter(d=>d.exercises.length),planned=days.reduce((a,d)=>a+d.exercises.reduce((b,e)=>b+e.sets,0),0);
  const goal=days.length?Math.min(5,Math.max(2,days.length)):3;
  return [
    {id:'dias',label:`Entrena ${goal} días`,have:new Set(week.map(w=>dayKey(w.start))).size,goal},
    {id:'series',label:`Completa ${planned||40} series`,have:sets(week),goal:planned||40},
    {id:'marca',label:'Supera tu mejor peso en un ejercicio',have:records(state.history).filter(r=>r.t>=from).length,goal:1},
  ];
}

const MEDALS=[
  ['entrenos','Constancia','entrenamientos',[1,10,25,50,100,250],s=>s.history.length],
  ['racha','Racha','semanas seguidas',[2,4,8,12,26,52],(s,now)=>streak(s.history,now).best],
  ['series','Trabajo duro','series',[50,250,1000,2500,5000],s=>sets(s.history)],
  ['kilos','Toneladas','kg levantados',[1000,10000,50000,100000,500000],s=>Math.round(s.history.reduce((a,w)=>a+w.exercises.reduce((b,e)=>b+e.done.reduce((c,d)=>c+(d.unit==='secs'?0:d.reps*d.weight),0),0),0))],
  ['marcas','Récord','marcas superadas',[1,5,15,30,60],s=>records(s.history).length],
  ['plancha','Aguante','segundos en una serie',[30,60,120,180,300],s=>Math.max(0,...s.history.flatMap(w=>w.exercises.flatMap(e=>e.done.filter(d=>d.unit==='secs'&&defaultUnit(e.name)==='secs').map(d=>d.reps))))],
];
export const medals=(state,now)=>MEDALS.map(([id,label,unit,steps,count])=>{
  const have=count(state,now),level=steps.filter(x=>have>=x).length;
  return {id,label,unit,one:{entrenos:'entrenamiento',marcas:'marca superada'}[id],have,level,top:steps.length,next:steps[level]??null,got:steps[level-1]??0};
});
export function newMedals(before,after,now){
  const old=new Map(medals(before,now).map(m=>[m.id,m.level]));
  return medals(after,now).filter(m=>m.level>old.get(m.id));
}

export function weekDays(history,now){
  const m=monday(now),done=new Set(history.map(w=>dayKey(w.start)));
  return Array.from({length:7},(_,i)=>{const k=new Date(m.getFullYear(),m.getMonth(),m.getDate()+i).toDateString();return {done:done.has(k),today:k===dayKey(now)}});
}

// Avisos para la pantalla de inicio, del más urgente al menos. go: pantalla que abre.
export function reminders(state,now){
  const h=state.history,out=[]; if(!h.length) return out;
  const midnight=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
  const idle=Math.round((midnight(now)-midnight(h.at(-1).start))/864e5),run=streak(h,now).now,goal=weekGoals(state,now)[0],left=goal.goal-goal.have;
  if(run&&!goal.have&&[5,6,0].includes(now.getDay())) out.push({id:'racha',text:`Entrena antes del domingo para no perder tu racha de ${run===1?'1 semana':`${run} semanas`}.`});
  if(idle>=4) out.push({id:'pausa',text:`Llevas ${idle} días sin entrenar. Hoy es un buen día para volver.`});
  if(left===1&&goal.have) out.push({id:'semana',text:'Te falta 1 día para cumplir el desafío de la semana.',go:'desafios'});
  if(h.length>=5&&now-(state.backupAt??0)>30*864e5) out.push({id:'copia',text:'Guarda una copia de tus datos: están solo en este teléfono.',go:'cuenta'});
  const m=medals(state,now)[0],need=m.next-m.have;
  if(m.next>1&&need<=2) out.push({id:'medalla',text:`Estás a ${need===1?'1 entrenamiento':`${need} entrenamientos`} de tu próxima medalla.`,go:'desafios'});
  return out.slice(0,3);
}

// Texto de la notificación diaria. Lo usa sw.js dentro del teléfono.
// Alerta de Vigía para el dueño, a partir de lo que cuenta la función vigia. null = no hay nada nuevo.
export function alertOf(v){
  if(!v?.reciente||!Array.isArray(v.fallas)) return null;
  return v.fallas.length?{title:'⚠️ 1•paso tiene un problema',body:`Falló: ${v.fallas.slice(0,3).join(', ')}.`}:{title:'✅ 1•paso volvió a funcionar',body:'Vigía revisó y todo responde.'};
}
export function notice(state,now){
  const h=state.history,days=state.days.filter(d=>d.exercises.length),run=streak(h,now).now,weeks=run===1?'1 semana':`${run} semanas`;
  const thisWeek=h.some(w=>w.start>=monday(now).getTime()),wd=now.getDay();
  if(h.some(w=>dayKey(w.start)===dayKey(now))) return {title:'¡Ya entrenaste hoy!',body:run?`Tu racha va en ${weeks}. A descansar.`:'A descansar.'};
  if(run&&!thisWeek&&[5,6,0].includes(wd)) return {title:`¡Perderás tu racha de ${weeks}!`,body:wd===0?'Hoy es el último día para salvarla. Un entrenamiento corto basta.':'Entrena antes del domingo para salvarla.'};
  const fixed=days.some(d=>d.weekday!==null),day=days.length?pickDay({days,history:h},now):null;
  if(!day) return {title:'¿Entrenas hoy?',body:'Crea tu rutina en 1•paso y empieza.'};
  if(fixed&&day.weekday!==wd) return {title:'Hoy es día de descanso',body:`Lo próximo es ${day.name}.`};
  return {title:'Recuerda: hoy tienes entrenamiento',body:`Te toca ${day.name}.${run>1?` Llevas ${weeks} de racha.`:''}`};
}

// Resumen de los últimos 7 días para mandarle al coach. No lleva datos personales.
export function weekReport(state,now){
  const from=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6).getTime(),h=state.history.filter(w=>w.start>=from); if(!h.length) return null;
  const n=x=>String(Math.round(x*100)/100).replace('.',','),set=d=>d.unit==='secs'?duration(d.reps):d.weight?`${d.reps} × ${n(d.weight)} kg`:`${d.reps} reps`;
  return [`Mi semana en 1•paso: ${h.length===1?'1 entrenamiento':`${h.length} entrenamientos`}, ${sets(h)} series.`,
    ...h.map(w=>`\n*${w.dayName}* (${new Date(w.start).toLocaleDateString('es',{weekday:'short',day:'numeric',month:'short'})})\n${w.exercises.map(e=>`• ${e.name}: ${e.done.map(set).join(', ')}`).join('\n')}`)].join('\n').slice(0,3500);
}
