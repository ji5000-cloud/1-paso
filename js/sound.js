// Alarmas generadas en el momento. Cerca de 2-3 kHz es donde el parlante del teléfono y el oído rinden más.
// Nota: at (s), ms, hz; to = frecuencia final; type = onda; v = fuerza; fade = se apaga como una campana.
const beeps=(n,every,ms,hz)=>Array.from({length:n},(_,i)=>({at:i*every,ms,hz}));
export const ALARMS={
  fuerte:{label:'Fuerte',notes:[0,1,2].flatMap(g=>[0,1,2].map(i=>({at:g*.85+i*.2,ms:150,hz:i<2?2200:2900})))},
  campana:{label:'Campana de box',notes:[0,.45,.9].flatMap((at,i)=>[[1050,.3],[2150,.36],[3160,.26]].map(([hz,v])=>({at,ms:i<2?430:1500,hz,v,fade:true})))},
  silbato:{label:'Silbato',notes:[0,.55,1.1].flatMap((at,g)=>Array.from({length:g<2?10:22},(_,i)=>({at:at+i*.035,ms:35,hz:i%2?2500:2950})))},
  bocina:{label:'Bocina',notes:[0,.75].flatMap((at,i)=>[620,780].map(hz=>({at,ms:i?1100:550,hz,v:.46})))},
  sirena:{label:'Sirena',notes:[0,.7,1.4].map(at=>({at,ms:680,hz:1300,to:3000}))},
  digital:{label:'Reloj digital',notes:[0,.7,1.4].flatMap(g=>beeps(4,.12,70,2700).map(n=>({...n,at:n.at+g})))},
};
export const START=[{at:0,ms:350,hz:2200}];
const LEVEL={alto:1,medio:.45,bajo:.18};
let audio=null,playing=null;
export function unlock(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume()}catch{}}
export function schedule(ctx,notes,volume='alto'){
  const out=ctx.createGain(); out.gain.value=LEVEL[volume]; out.connect(ctx.destination);
  for(const {at,ms,hz,to,type='square',v=.9,fade} of notes){
    const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+.02+at,b=a+ms/1000;
    o.type=type; o.frequency.setValueAtTime(hz,a); if(to) o.frequency.linearRampToValueAtTime(to,b);
    g.gain.setValueAtTime(0,a); g.gain.linearRampToValueAtTime(v,a+.005);
    if(fade) g.gain.exponentialRampToValueAtTime(.03,b); else{g.gain.setValueAtTime(v,b-.01);g.gain.linearRampToValueAtTime(0,b)}
    o.connect(g).connect(out); o.start(a); o.stop(b+.01);
  }
  return out;
}
export function hush(){try{playing?.disconnect()}catch{}playing=null}
export function ring(notes,volume){
  navigator.vibrate?.([200,100,200]); hush();
  if(!audio) return;
  try{if(audio.state!=='running')audio.resume();playing=schedule(audio,notes,volume)}catch{}
}
