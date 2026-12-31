// Desafíos y medallas. Todo se calcula desde el historial: no hay nada extra que guardar.
import {norm} from './core.js';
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
  ['plancha','Aguante','segundos en una serie',[30,60,120,180,300],s=>Math.max(0,...s.history.flatMap(w=>w.exercises.flatMap(e=>e.done.filter(d=>d.unit==='secs').map(d=>d.reps))))],
];
export const medals=(state,now)=>MEDALS.map(([id,label,unit,steps,count])=>{
  const have=count(state,now),level=steps.filter(x=>have>=x).length;
  return {id,label,unit,one:{entrenos:'entrenamiento',marcas:'marca superada'}[id],have,level,top:steps.length,next:steps[level]??null,got:steps[level-1]??0};
});
export function newMedals(before,after,now){
  const old=new Map(medals(before,now).map(m=>[m.id,m.level]));
  return medals(after,now).filter(m=>m.level>old.get(m.id));
}
