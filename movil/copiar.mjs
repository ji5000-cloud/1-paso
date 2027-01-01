// Copia la app web a www y fabrica los sonidos de alarma con las mismas notas de js/sound.js.
import fs from 'node:fs';
import {ALARMS} from '../js/sound.js';
const root=new URL('../',import.meta.url),www=new URL('www/',import.meta.url),raw=new URL('android/app/src/main/res/raw/',import.meta.url);
fs.rmSync(www,{recursive:true,force:true});
for(const f of ['index.html','styles.css','js','vendor','fonts','icons','anim']) fs.cpSync(new URL(f,root),new URL(f,www),{recursive:true});
fs.writeFileSync(new URL('index.html',www),fs.readFileSync(new URL('index.html',www),'utf8').replace(/<link rel="manifest"[^>]*>/,''));
fs.mkdirSync(raw,{recursive:true});
const R=44100;
export function wav(notes){
  const n=Math.ceil(R*Math.max(...notes.map(x=>x.at+x.ms/1000))+R*.05),mix=new Float32Array(n);
  for(const {at,ms,hz,to,v=.9,fade} of notes){
    const d=ms/1000,from=Math.round(at*R),len=Math.round(d*R);let ph=0;
    for(let i=0;i<len;i++){
      const t=i/R,f=to?hz+(to-hz)*t/d:hz;ph=(ph+f/R)%1;
      const env=Math.min(1,t/.005)*(fade?(.03/v)**(t/d):Math.min(1,(d-t)/.01));
      mix[from+i]+=(ph<.5?1:-1)*v*env;
    }
  }
  const b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(R,24);b.writeUInt32LE(R*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++) b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,mix[i]))*32000),44+i*2);
  return b;
}
for(const [k,a] of Object.entries(ALARMS)) fs.writeFileSync(new URL(k+'.wav',raw),wav(a.notes));
console.log('www y sonidos listos');
