// Alarma generada en el momento. Onda cuadrada cerca de 2-3 kHz: es donde el parlante del teléfono y el oído rinden más.
export const ALARM=[0,1,2].flatMap(g=>[0,1,2].map(i=>({at:g*.85+i*.2,ms:150,hz:i<2?2200:2900})));
export const START=[{at:0,ms:350,hz:2200}];
let audio=null,playing=null;
export function unlock(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume()}catch{}}
export function schedule(ctx,notes){
  const out=ctx.createGain(); out.gain.value=1; out.connect(ctx.destination);
  for(const {at,ms,hz} of notes){
    const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+.02+at,b=a+ms/1000;
    o.type='square'; o.frequency.value=hz;
    g.gain.setValueAtTime(0,a); g.gain.linearRampToValueAtTime(.9,a+.005); g.gain.setValueAtTime(.9,b-.01); g.gain.linearRampToValueAtTime(0,b);
    o.connect(g).connect(out); o.start(a); o.stop(b+.01);
  }
  return out;
}
export function hush(){try{playing?.disconnect()}catch{}playing=null}
export function ring(notes=ALARM){
  navigator.vibrate?.([200,100,200]); hush();
  if(!audio) return;
  try{if(audio.state!=='running')audio.resume();playing=schedule(audio,notes)}catch{}
}
