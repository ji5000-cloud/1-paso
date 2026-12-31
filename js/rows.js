// Convierte filas de una planilla en días de entrenamiento.
import {uid,norm,parseNum,MAX_SECS} from './core.js';
import {defaultUnit} from './figures.js';
const COLS={day:/^(dia|day|dias|rutina|entrenamiento)\b/,name:/^(ejercicios?|exercises?|movimiento)\b/,sets:/^(series?|sets?)\b/,reps:/^(reps?|repeticion(es)?|repetitions?)\b/,weight:/^(peso|kg|kilos|lbs?|libras|carga|weight)\b/,rest:/^(descansos?|desc|rest|pausa)\b/};
const head=c=>norm(c).replace(/^(nombre|numero|num\.?|nro\.?|no\.|n[°º.]|#|tiempo)\s*(del?\s+)?/,'');
const WEEK=[/\b(domingo|sunday)\b/,/\b(lunes|monday)\b/,/\b(martes|tuesday)\b/,/\b(miercoles|wednesday)\b/,/\b(jueves|thursday)\b/,/\b(viernes|friday)\b/,/\b(sabado|saturday)\b/];
export function weekdayOf(name){const i=WEEK.findIndex(r=>r.test(norm(name)));return i<0?null:i}
const dayName=v=>typeof v==='number'&&v>30000&&v<80000?new Date((v-25569)*864e5).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}):String(v).trim().slice(0,80);
const blank=v=>v===undefined||v===null||String(v).trim()==='';

export function parseRest(v,def=60,minutes=false){
  if(blank(v)) return def;
  const n=parseNum(v);
  if(!Number.isNaN(n)){
    if(minutes&&n>=.25) return Math.round(n*60); // menos que eso es una hora de Excel
    if(n>0&&n<1){ // Hora de Excel: 0:01:30, o 1:30 leído como horas:minutos
      const s=Math.round(n*86400); return s<=900?s:Math.round(n*1440);
    }
    return Math.round(n);
  }
  const t=norm(v).replace(',','.');
  let m;
  if(m=t.match(/^(\d+):(\d{2})(?::(\d{2}))?$/)) return m[3]!==undefined?m[1]*3600+m[2]*60+ +m[3]:m[1]*60+ +m[2];
  if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:s|segs?|segundos?|sec|seconds?|"|'')\.?$/)) return Math.round(m[1]);
  if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:m|mins?|minutos?|minutes?|')\.?\s*(?:y\s*)?(?:(\d{1,2})\s*(?:s|segs?|segundos?|"|'')?\.?)?$/)) return Math.round(m[1]*60+ +(m[2]??0));
  return NaN;
}

export function parseReps(v){
  const n=parseNum(v);
  if(!Number.isNaN(n)&&!(n>0&&n<1)) return n>=1&&n<=1000&&Number.isInteger(n)?{reps:n,target:String(n)}:n>30000?{date:true}:null;
  const m=String(v??'').trim().match(/^(\d{1,3})\s*(?:-|–|a|\/|to)\s*(\d{1,3})\s*(s|segs?\.?|segundos?|sec|seconds?)?$/i);
  if(m) return +m[1]>0&&+m[2]>=+m[1]?{reps:+m[1],target:`${+m[1]}-${+m[2]}`,...(m[3]?{unit:'secs'}:{})}:null;
  const s=blank(v)?NaN:parseRest(v); // "30 seg", "1 min", "0:45"
  return s>=1&&s<=MAX_SECS?{reps:s,target:String(s),unit:'secs'}:null;
}

function header(rows){
  for(let r=0;r<Math.min(rows.length,20);r++){
    const map={};
    (rows[r]??[]).forEach((c,i)=>{for(const k in COLS) if(!(k in map)&&COLS[k].test(head(c))){map[k]=i;break}});
    const day=(rows[r]??[]).findIndex(c=>/^(dia|day)\b/.test(norm(c))); if(day>=0) map.day=day; // antes que "Rutina"
    if('name' in map&&('sets' in map||'reps' in map)) return {r,map};
  }
  return null;
}

export function parseSheets(sheets){
  const days=[],errors=[]; let found=false;
  for(const {name:sheet,rows} of sheets){
    const h=header(rows); if(!h) continue;
    const pounds=/\b(lbs?|libras|pounds)\b/.test(norm(rows[h.r][h.map.weight]));
    const inMinutes=/\bmin(s|utos?|utes?)?\b(?!.*s(eg|s))/.test(norm(rows[h.r][h.map.rest]));
    found=true; let current='day' in h.map?'':sheet;
    for(let r=h.r+1;r<rows.length;r++){
      const row=rows[r]??[], get=k=>k in h.map?row[h.map[k]]:undefined;
      const err=message=>errors.push({sheet,row:r+1,message});
      if(!blank(get('day'))) current=dayName(get('day'));
      if(['name','sets','reps','weight','rest'].every(k=>blank(get(k)))) continue;
      if(blank(get('name'))){err('Falta el nombre del ejercicio.');continue}
      const name=String(get('name')).trim().slice(0,80);
      if(!current){err(`Falta el día de "${name}".`);continue}
      const sets=parseNum(get('sets'));
      if(!(sets>=1&&sets<=20&&Number.isInteger(sets))){err(`"${name}": Series debe ser un número entre 1 y 20.`);continue}
      const reps=parseReps(get('reps'));
      if(reps?.date){err(`"${name}": Excel convirtió las repeticiones en una fecha. Escribe '8-12 con un apóstrofo delante.`);continue}
      if(!reps){err(`"${name}": Reps debe ser un número (10), un rango (8-12) o un tiempo (30 seg).`);continue}
      const w=get('weight'), weight=blank(w)||/corporal|^-$|bodyweight/.test(norm(w))?0:parseNum(w);
      if(!(weight>=0&&weight<=2000)){err(`"${name}": no entiendo el peso "${String(w).slice(0,30)}".`);continue}
      const rest=parseRest(get('rest'),90,inMinutes);
      if(!(rest>=0&&rest<=3600)){err(`"${name}": no entiendo el descanso "${String(get('rest')).slice(0,30)}". Usa segundos, por ejemplo 90.`);continue}
      let d=days.find(x=>norm(x.name)===norm(current));
      if(!d) days.push(d={id:uid(),name:current,weekday:weekdayOf(current),exercises:[]});
      d.exercises.push({id:uid(),name,sets,unit:defaultUnit(name),...reps,weight:pounds?Math.round(weight*4.5359237)/10:weight,rest,figure:null,photo:null});
    }
  }
  if(!found) errors.push({sheet:'',row:0,message:'No encontré los encabezados. La planilla necesita al menos las columnas Ejercicio, Series y Reps.'});
  return {days,errors};
}
