// Lógica de entrenamiento, sin pantalla ni almacenamiento.
export const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
export const MAX_REPS=1000,MAX_SECS=7200;
export const maxOf=unit=>unit==='secs'?MAX_SECS:MAX_REPS;
export const duration=s=>s<120?`${s} s`:`${Math.floor(s/60)}${s%60?':'+String(s%60).padStart(2,'0'):''} min`;
export const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
// Configuración: lo que no calce con las opciones vuelve al valor por defecto (el primero).
export const CHOICES={volume:['alto','medio','bajo'],restAlarm:['fuerte','campana','silbato','bocina','sirena','digital'],
  color:['grafiti','rojo','azul','verde','naranja','morado','rosa'],ground:['oscuro','negro','claro'],text:['normal','chica','grande','enorme']};
CHOICES.workAlarm=CHOICES.restAlarm;
export const SETTINGS={sound:true,volume:'alto',restAlarm:'fuerte',workAlarm:'fuerte',color:'grafiti',ground:'oscuro',text:'normal',look:2};
export function readSettings(x){
  const out={...SETTINGS,sound:(x?.sound??x?.alarm)!==false};
  for(const k in CHOICES) if(CHOICES[k].includes(x?.[k])) out[k]=x[k];
  if(x?.look!==2&&out.color==='rojo') out.color='grafiti'; // rojo era el color de fábrica hasta la 1.22: se cambia una sola vez
  return out;
}

// Datos de la persona. Se quedan en el teléfono.
export const PROFILE={name:'',height:null,weight:null,birth:'',sex:'',photo:''};
// La foto de perfil va dentro de la cuenta: pequeña y solo JPEG.
export const FACE_MAX=60000;
export const readFace=x=>typeof x==='string'&&x.length<=FACE_MAX&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(x)?x:'';
const between=(v,lo,hi)=>typeof v==='number'&&v>=lo&&v<=hi;
export function validBirth(t,now=new Date()){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t); if(!m) return false;
  const d=new Date(+m[1],m[2]-1,+m[3]);
  return d.getMonth()===m[2]-1&&d<now&&now.getFullYear()-m[1]<=110;
}
export function readProfile(x){
  return {name:typeof x?.name==='string'?x.name.slice(0,60):'',height:between(x?.height,80,250)?x.height:null,weight:between(x?.weight,20,400)?x.weight:null,
    birth:typeof x?.birth==='string'&&validBirth(x.birth)?x.birth:'',sex:['hombre','mujer'].includes(x?.sex)?x.sex:'',photo:readFace(x?.photo)};
}
// Recordatorios que escribe la persona.
export const readNotes=x=>(Array.isArray(x)?x:[]).filter(n=>typeof n?.text==='string'&&n.text.trim()).slice(0,50).map(n=>({id:typeof n.id==='string'&&/^[\w-]{1,64}$/.test(n.id)?n.id:uid(),text:n.text.trim().slice(0,200)}));
// Coach: contacto por WhatsApp y su link de pago.
export function phoneOf(t){
  const d=String(t??'').replace(/[\s().-]/g,''),n=d.replace(/^\+/,'');
  if(!/^\d+$/.test(n)) return '';
  return !d.startsWith('+')&&/^9\d{8}$/.test(n)?'56'+n:n.length>=10&&n.length<=15?n:''; // 9 dígitos: celular de Chile
}
export function linkOf(t){
  t=String(t??'').trim(); if(!t) return '';
  try{const u=new URL(/^[a-z][a-z\d+.-]*:/i.test(t)?t:'https://'+t);return u.protocol==='https:'&&u.hostname.includes('.')&&!u.username&&!u.password?u.href.slice(0,500):''}catch{return ''}
}
export function readCoach(x){
  const s=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'',name=s(x?.name,60);
  return name?{name,phone:phoneOf('+'+s(x.phone,20).replace(/^\+/,'')),link:linkOf(s(x.link,500)),price:s(x.price,40)}:null;
}
export function ageOf(birth,now){
  if(!birth) return null;
  const [y,m,d]=birth.split('-').map(Number);
  return now.getFullYear()-y-(now.getMonth()+1<m||(now.getMonth()+1===m&&now.getDate()<d)?1:0);
}
// Fórmula de Mifflin-St Jeor, hecha para adultos: kcal al día en reposo.
export function basal(p,now){
  const age=ageOf(p.birth,now);
  if(!p.height||!p.weight||!p.sex||age===null||age<18) return null;
  return Math.round(10*p.weight+6.25*p.height-5*age+(p.sex==='hombre'?5:-161));
}
export const emptyState=()=>({v:1,days:[],history:[],session:null,settings:{...SETTINGS},profile:{...PROFILE},notes:[],coach:null});

export function parseNum(t){
  if(typeof t==='number') return t;
  const m=String(t??'').trim().replace(',','.').match(/^(\d+(?:\.\d+)?|\.\d+)\s*(kg|kgs|kilos?)?$/i);
  return m?Number(m[1]):NaN;
}

export function pickDay(state,date){
  const {days,history}=state;
  if(!days.length) return null;
  const today=days.find(d=>d.weekday===date.getDay());
  if(today) return today;
  const last=history.length?days.findIndex(d=>d.id===history.at(-1).dayId):-1;
  return days[(last+1)%days.length];
}

export function lastDone(state,name){
  const n=norm(name);
  for(let i=state.history.length-1;i>=0;i--){
    const e=state.history[i].exercises?.find(x=>norm(x.name)===n&&x.done.length);
    if(e) return {end:state.history[i].end,done:e.done};
  }
  return null;
}

// Lo último levantado, salvo que después se haya cambiado el peso en la rutina.
function startWeight(state,e){
  const last=lastDone(state,e.name);
  return last&&last.end>(e.weightAt??0)?last.done.at(-1).weight:e.weight;
}

export function startSession(state,dayId,now){
  const day=state.days.find(d=>d.id===dayId);
  state.session={dayId,dayName:day.name,start:now,index:0,restEnd:null,restTotal:0,work:null,lastTap:0,order:[],
    exercises:day.exercises.map(e=>({...e,weight:startWeight(state,e),done:[]}))};
  return state.session;
}

const pending=e=>e.done.length<e.sets;
export const isComplete=s=>!s.exercises.some(pending);

function advance(s){
  s.restEnd=null;
  if(pending(s.exercises[s.index])) return;
  const n=s.exercises.length;
  for(let i=1;i<n;i++){const j=(s.index+i)%n; if(pending(s.exercises[j])){s.index=j;return}}
}

const DOUBLE_TAP=800;
export const PREP=5000; // para ponerse en posición
export function tapClock(s,now){
  if(now-s.lastTap<DOUBLE_TAP&&s.lastTap) return 'ignored';
  if(s.restEnd!==null){s.lastTap=now;advance(s);return 'skipped'}
  const e=s.exercises[s.index];
  if(!pending(e)) return 'ignored';
  s.lastTap=now;
  if(e.unit!=='secs') return addSet(s,now,{reps:e.reps,weight:e.weight,at:now});
  if(!s.work){const start=now+PREP;s.work={start,end:start+e.reps*1000,secs:e.reps};return 'started'}
  const held=Math.min(s.work.secs,Math.floor((now-s.work.start)/1000));
  s.work=null;
  return held<1?'cancelled':addSet(s,now,{reps:held,weight:e.weight,at:now,unit:'secs'});
}

function addSet(s,now,set){
  const e=s.exercises[s.index];
  e.done.push(set); s.order.push(s.index);
  if(isComplete(s)) return 'complete';
  if(e.rest>0){s.restTotal=e.rest;s.restEnd=now+e.rest*1000}else advance(s);
  return 'saved';
}

// Contrarreloj: al llegar a cero guarda la serie; el descanso corre desde ese momento aunque el teléfono se haya dormido.
export function finishWork(s,now){
  if(!s.work||now<s.work.end) return false;
  const {end,secs}=s.work; s.work=null; s.lastTap=now;
  addSet(s,end,{reps:secs,weight:s.exercises[s.index].weight,at:end,unit:'secs'});
  return true;
}
export const stopWork=s=>{s.work=null};

export function finishRest(s,now){
  if(s.restEnd===null||now<s.restEnd) return false;
  advance(s); return true;
}

// Aplica al descanso en curso el nuevo valor del ejercicio que lo inició.
export function applyRest(s){
  const e=s.exercises[s.index];
  if(s.restEnd===null||s.order.at(-1)!==s.index||e.rest===s.restTotal) return;
  s.restEnd+=(e.rest-s.restTotal)*1000; s.restTotal=e.rest;
}

export function undoSet(s){
  const i=s.order.pop();
  if(i===undefined) return false;
  s.exercises[i].done.pop(); s.index=i; s.restEnd=null; s.work=null; s.lastTap=0;
  return true;
}

export function finishSession(state,now){
  const s=state.session; state.session=null;
  const exercises=s.exercises.filter(e=>e.done.length).map(e=>({name:e.name,done:e.done}));
  if(!exercises.length) return null;
  const w={id:uid(),dayId:s.dayId,dayName:s.dayName,start:s.start,end:now,exercises};
  state.history.push(w); return w;
}

// Reconstruye la copia campo por campo: nada desconocido entra al estado.
export function checkBackup(o){
  const bad=()=>{throw new Error('Este archivo no es una copia válida de la app.')};
  const str=x=>typeof x==='string'?x.slice(0,200):bad();
  const num=(x,max=1e15)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max?x:bad();
  const arr=x=>Array.isArray(x)?x:bad();
  const id=x=>typeof x==='string'&&/^[\w-]{1,64}$/.test(x)?x:uid();
  const opt=x=>typeof x==='string'&&/^[\w-]{1,64}$/.test(x)?x:null;
  if(!o||typeof o!=='object'||!o.state||o.state.v!==1) bad();
  const st=o.state;
  const days=arr(st.days).map(d=>({id:id(d?.id),name:str(d?.name),weekday:Number.isInteger(d.weekday)&&d.weekday>=0&&d.weekday<7?d.weekday:null,
    exercises:arr(d.exercises).map(e=>({id:id(e?.id),name:str(e?.name),sets:num(e.sets,20)||bad(),reps:num(e.reps,maxOf(e.unit)),unit:e.unit==='secs'||e.unit==='reps'?e.unit:null,target:str(e.target??String(e.reps)),weight:num(e.weight,2000),weightAt:num(e.weightAt??0),rest:num(e.rest,3600),figure:opt(e.figure),photo:opt(e.photo)}))}));
  const history=arr(st.history).map(w=>({id:id(w?.id),dayId:id(w?.dayId),dayName:str(w?.dayName),start:num(w.start),end:num(w.end),
    exercises:arr(w.exercises).map(e=>({name:str(e?.name),done:arr(e.done).map(d=>({reps:num(d?.reps,maxOf(d?.unit)),weight:num(d?.weight,2000),at:num(d?.at),...(d.unit==='secs'?{unit:'secs'}:{})}))}))}));
  const photos={};
  for(const [k,v] of Object.entries(o.photos??{})){
    if(!/^[\w-]{1,64}$/.test(k)||typeof v!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) bad();
    photos[k]=v;
  }
  return {state:{v:1,days,history,session:null,settings:readSettings(st.settings),profile:readProfile(st.profile),notes:readNotes(st.notes),coach:readCoach(st.coach)},photos};
}

export function removeSet(s,x,i){
  s.exercises[x].done.splice(i,1);
  const k=s.order.lastIndexOf(x); if(k>=0) s.order.splice(k,1);
}
