// Estado en localStorage, fotos en IndexedDB. Todo queda en este teléfono.
import {emptyState,readSettings,readProfile,readNotes,readCoach,FACE_MAX} from './core.js';
import {defaultUnit} from './figures.js';
const KEY='gym-registro-v1';
export let readable=true; // falso si había datos y no se pudieron leer
// Rutinas guardadas antes de que existieran los ejercicios por tiempo.
export function upgrade(state){for(const d of state.days)for(const e of d.exercises)e.unit??=defaultUnit(e.name);state.settings=readSettings(state.settings);state.profile=readProfile(state.profile);state.notes=readNotes(state.notes);state.coach=readCoach(state.coach);return state}
export function load(){
  readable=true;
  let raw=null;
  try{raw=localStorage.getItem(KEY)}catch{readable=false;return emptyState()}
  if(!raw) return emptyState();
  try{const s=JSON.parse(raw);if(s?.v===1&&Array.isArray(s.days)&&Array.isArray(s.history))return upgrade({...emptyState(),...s})}catch{}
  readable=false;
  try{localStorage.setItem(KEY+'-ilegible',raw)}catch{}
  return emptyState();
}
export function save(state){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
export const onOtherTab=fn=>addEventListener('storage',e=>{if(e.key===KEY)fn()});

export const photos=new Map();
let db=null;
const store=mode=>db.transaction('fotos',mode).objectStore('fotos');
const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
export async function openPhotos(used){
  try{
    const q=indexedDB.open('gym-registro',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('fotos');
    db=await done(q);
    const [keys,vals]=await Promise.all([done(store('readonly').getAllKeys()),done(store('readonly').getAll())]);
    keys.forEach((k,i)=>{if(used.has(k))photos.set(k,vals[i]);else if(readable)store('readwrite').delete(k)});
  }catch{db=null}
}
export function clearPhotos(){photos.clear();try{store('readwrite').clear()}catch{}}
export async function putPhoto(id,dataUrl){
  if(!db) throw new Error('Este navegador no permite guardar fotos.');
  await done(store('readwrite').put(dataUrl,id)); photos.set(id,dataUrl);
}
// face: recorte cuadrado al centro, para la foto de perfil.
export async function shrink(file,face=false){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image(); img.src=url;
    await img.decode().catch(()=>{throw new Error('No pude leer esa imagen. Prueba con otra.')});
    if(face){
      const side=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=256;
      g.fillStyle='#fff';g.fillRect(0,0,256,256);g.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);
      for(const q of [.82,.6,.4,.2]){const d=c.toDataURL('image/jpeg',q);if(d.length<=FACE_MAX)return d}
      throw new Error('No pude preparar esa imagen. Prueba con otra.');
    }
    const k=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.naturalWidth*k)); c.height=Math.max(1,Math.round(img.naturalHeight*k));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',.82);
  }finally{URL.revokeObjectURL(url)}
}
