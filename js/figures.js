// Ilustraciones propias: una pose articulada por tipo de ejercicio. Lienzo 160 × 120, piso en y=108.
// Cada dibujo es una función de k: 0 es la pose quieta y 1 el otro extremo del movimiento.
import {norm} from './core.js';
const r1=v=>Math.round(v*10)/10;
const P=a=>a.map(p=>p.map(r1).join(' ')).join('L');
const line=(c,...a)=>`<path class="${c}" d="M${P(a)}"/>`;
const ring=(c,x,y,r)=>`<circle class="${c}" cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>`;
const plate=(x,y,r=16)=>ring('pl',x,y,r)+ring('ph',x,y,r*.32);
const db=(x,y,v)=>v?line('eq',[x,y-9],[x,y+9])+line('dw',[x-4,y-9],[x+4,y-9])+line('dw',[x-4,y+9],[x+4,y+9]):line('eq',[x-9,y],[x+9,y])+line('dw',[x-9,y-4],[x-9,y+4])+line('dw',[x+9,y-4],[x+9,y+4]);
const bar=(a,b,y)=>line('eq',[a,y],[b,y])+line('disc',[a+6,y-13],[a+6,y+13])+line('disc',[b-6,y-13],[b-6,y+13]);
const bench=(a,b,y)=>line('pad',[a,y],[b,y])+line('fr',[a+8,y+4],[a+8,107])+line('fr',[b-8,y+4],[b-8,107]);
const roll=(x,y)=>ring('pad2',x,y,6);
const mix=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>mix(v,b[i],k)):a+(b-a)*k;
const add=([x,y],dx,dy)=>[x+dx,y+dy];
const turn=([x,y],[cx,cy],deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c]};
// Dobla codo o rodilla sin cambiar el largo de los huesos: [medio,punta] de la pose quieta → raíz y punta nuevas.
const limb=(r0,[m0,e0],r,e)=>{
  const l1=Math.hypot(m0[0]-r0[0],m0[1]-r0[1]),l2=Math.hypot(e0[0]-m0[0],e0[1]-m0[1]),d=Math.hypot(e[0]-r[0],e[1]-r[1])||.01;
  const side=Math.sign((e0[0]-r0[0])*(m0[1]-r0[1])-(e0[1]-r0[1])*(m0[0]-r0[0])),ux=(e[0]-r[0])/d,uy=(e[1]-r[1])/d;
  if(d>=l1+l2||!side) return [mix(r,e,l1/(l1+l2)),e];
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=side*Math.sqrt(Math.max(0,l1*l1-a*a));
  return [[r[0]+ux*a-uy*h,r[1]+uy*a+ux*h],e];
};
const part=(x,q)=>typeof x==='function'?x(q):x??'';
// s: vista lateral. h cabeza, t torso, a brazo, l piernas; hot = partes que trabajan. e: a dónde llega cada parte.
const side=(s,e={})=>k=>{
  const h=e.head?e.head(k):mix(s.h,e.h??s.h,k),t=e.torso?e.torso(k):mix(s.t,e.t??s.t,k);
  const a=e.arm?e.arm(k):limb(s.t[0],s.a,t[0],mix(s.a[1],e.hand??s.a[1],k));
  const l=e.legs?e.legs(k):s.l.map(q=>limb(s.t[1],q,t[1],q[1]));
  const q={h,t,a,l,hand:a[1],k},c=x=>s.hot.includes(x)?'b hot':'b';
  return part(s.back,q)+l.map(x=>line(c('l'),t[1],...x)).join('')+line(c('t')+' to',...t)+ring('hd',...h,9)+part(s.front,q)+line(c('a')+' ar',t[0],...a);
};
// Vista frontal: se define el lado izquierdo y se refleja. sh = altura de los hombros.
const flip=p=>[160-p[0],p[1]];
const front=(s,e={})=>k=>{
  const y=mix(s.dy??0,e.dy??s.dy??0,k),sh=mix(50,e.sh??50,k)+y,hot=s.hot??'a',c=x=>hot.includes(x)?'b hot':'b';
  const a=e.arm?e.arm(k):limb([69,50+(s.dy??0)],s.a,[69,sh],mix(s.a[1],e.hand??s.a[1],k));
  const L=s.legs?s.legs(y):[[70,90+y],[68,106]],q={a,hand:a[1],k};
  return part(s.back,q)+line('b',[75,76+y],...L)+line('b',[85,76+y],...L.map(flip))+line(c('t')+' to2',[80,54+y],[80,74+y])+ring('hd',80,31+y,9)+line(c('a')+' ar',[69,sh],...a)+line(c('a')+' ar',[91,sh],...a.map(flip))+part(s.over,q);
};
const two=q=>db(...q.hand)+db(...flip(q.hand));
const stand={h:[78,26],t:[[76,44],[76,72]],l:[[[78,89],[76,106]]]};
const col=(x,y,to)=>line('fr',[x,107],[x,y])+line('cb',[x,y],to);
export const FIGURES={
  bench:{label:'Press de banca',d:side({h:[30,68],t:[[46,72],[90,73]],a:[[54,52],[52,30]],l:[[[116,72],[118,106]]],hot:'at',back:bench(24,104,84),front:q=>plate(q.hand[0],q.hand[1]-2)},{hand:[52,56]})},
  incline:{label:'Press inclinado',d:side({h:[38,38],t:[[50,53],[84,80]],a:[[68,42],[70,20]],l:[[[112,80],[114,106]]],hot:'at',back:line('pad',[36,56],[78,92],[102,92])+line('fr',[78,96],[78,107]),front:q=>plate(...q.hand)},{hand:[66,42]})},
  ohp:{label:'Press de hombros',d:front({a:[[55,40],[56,16]],back:q=>bar(24,136,q.hand[1])},{hand:[56,44]})},
  dip:{label:'Fondos',d:side({h:[84,26],t:[[80,44],[80,74]],a:[[60,50],[76,64]],l:[[[92,90],[74,100]]],hot:'at',back:line('fr',[44,107],[44,66])+line('fr',[118,107],[118,66])+line('eq',[38,66],[124,66])},{h:[82,12],t:[[78,30],[80,60]],legs:k=>[[[92,90-14*k],[74,100-14*k]]]})},
  pushup:{label:'Flexiones',d:side({h:[30,56],t:[[46,64],[86,78]],a:[[58,82],[46,104]],l:[[[108,89],[130,103]]],hot:'at'},{h:[28,78],t:[[44,85],[86,91]]})},
  fly:{label:'Aperturas',d:front({a:[[48,54],[30,38]],hot:'at',over:two},{arm:k=>mix([[48,54],[30,38]],[[55,62],[69,53]],k)})},
  pullup:{label:'Dominadas',d:front({a:[[52,36],[56,14]],hot:'at',dy:0,legs:y=>[[72,92+y],[76,106+y]],back:line('eq',[22,14],[138,14])+line('fr',[22,14],[22,107])+line('fr',[138,14],[138,107])},{dy:-15})},
  pulldown:{label:'Jalón al pecho',d:side({h:[62,38],t:[[62,56],[62,84]],a:[[80,48],[84,24]],l:[[[92,84],[92,106]]],hot:'at',back:({hand:[x,y]})=>col(132,6,[84,6])+line('cb',[84,6],[x,y-2])+line('pad',[46,92],[78,92])+line('fr',[62,96],[62,107])+line('pad',[84,75],[98,75]),front:({hand:[x,y]})=>line('eq',[x-12,y-4],[x,y-1],[x+12,y-4])},{hand:[82,52]})},
  row:{label:'Remo inclinado',d:side({h:[108,40],t:[[94,50],[58,64]],a:[[74,54],[86,74]],l:[[[70,84],[64,106]]],hot:'at',front:q=>plate(q.hand[0],q.hand[1]+2)},{hand:[95,88]})},
  cablerow:{label:'Remo en polea',d:side({h:[48,34],t:[[48,52],[48,82]],a:[[56,72],[78,62]],l:[[[80,72],[106,88]]],hot:'at',back:q=>col(136,62,q.hand)+line('pad',[30,92],[72,92])+line('fr',[50,96],[50,107])+line('fr',[108,78],[114,98])},{hand:[96,60],h:[54,35],t:[[53,53],[48,82]]})},
  facepull:{label:'Face pull',d:side({...stand,h:[70,26],t:[[68,46],[70,72]],a:[[50,38],[74,34]],hot:'a',back:q=>col(132,34,q.hand)},{hand:[106,38]})},
  shrug:{label:'Encogimientos',d:front({a:[[62,64],[60,80]],over:q=>bar(24,136,q.hand[1]),back:line('ar2',[52,44],[52,28])+line('ar2',[108,44],[108,28])},{sh:42,arm:k=>[[62,64-8*k],[60,80-8*k]]})},
  lateral:{label:'Elevaciones',d:front({a:[[48,48],[28,46]],over:two},{arm:k=>[[48,48],[28,46]].map(p=>turn(p,[69,50],-76*k))})},
  curl:{label:'Curl de bíceps',d:side({...stand,a:[[78,64],[98,52]],hot:'a',front:q=>db(q.hand[0]+2,q.hand[1]-1,1)},{arm:k=>[[78,64],turn([98,52],[78,64],100*k)]})},
  pushdown:{label:'Tríceps en polea',d:side({...stand,a:[[74,64],[93,76]],hot:'a',back:q=>col(132,8,[98,8])+line('cb',[98,8],q.hand),front:({hand:[x,y]})=>line('eq',[x-7,y+2],[x+9,y])},{arm:k=>[[74,64],turn([93,76],[74,64],-72*k)]})},
  skull:{label:'Press francés',d:side({h:[34,68],t:[[50,72],[92,73]],a:[[46,46],[24,42]],l:[[[116,72],[118,106]]],hot:'a',back:bench(26,104,84),front:q=>plate(...q.hand,12)},{arm:k=>[[46,46],turn([24,42],[46,46],75*k)]})},
  squat:{label:'Sentadilla',d:side({h:[86,38],t:[[78,54],[60,80]],a:[[88,67],[77,52]],l:[[[90,80],[80,106]]],hot:'l',back:({t:[[x,y]]})=>plate(x-6,y-2)},{h:[84,14],t:[[80,30],[78,60]],arm:k=>mix([[88,67],[77,52]],[[92,42],[79,28]],k)})},
  legpress:{label:'Prensa',d:side({h:[24,46],t:[[32,62],[54,86]],a:[[44,78],[58,82]],l:[[[72,56],[100,50]]],hot:'l',back:({k})=>{const x=-18*k,y=17.5*k;return line('pad',[18,64],[48,96],[66,96])+line('fr',[48,100],[48,107])+line('fr',[66,102],[136,34])+line('disc',[96+x,34+y],[114+x,58+y])+plate(122+x,44+y,13)}},{legs:k=>[limb([54,86],[[72,56],[100,50]],[54,86],[100-18*k,50+17.5*k])]})},
  lunge:{label:'Zancadas',d:side({h:[76,20],t:[[76,38],[76,66]],a:[[72,54],[76,72]],l:[[[62,92],[36,104]],[[102,76],[102,106]]],hot:'l',front:q=>db(q.hand[0],q.hand[1]+4)},{h:[76,11],t:[[76,29],[76,57]],hand:[76,63]})},
  legext:{label:'Extensión de piernas',d:side({h:[48,26],t:[[48,44],[56,74]],a:[[54,62],[64,74]],l:[[[88,74],[116,58]]],hot:'l',back:({k})=>line('pad',[36,40],[46,84],[82,84])+line('fr',[62,88],[62,107])+roll(...turn([120,50],[88,74],105*k))},{legs:k=>[[[88,74],turn([116,58],[88,74],105*k)]]})},
  legcurl:{label:'Curl femoral',d:side({h:[28,64],t:[[44,70],[82,71]],a:[[42,88],[54,92]],l:[[[112,72],[122,46]]],hot:'l',back:({k})=>bench(30,106,82)+roll(...turn([130,46],[112,72],72*k))},{legs:k=>[[[112,72],turn([122,46],[112,72],72*k)]]})},
  deadlift:{label:'Peso muerto',d:side({h:[100,32],t:[[88,46],[62,70]],a:[[88,68],[88,88]],l:[[[82,84],[74,106]]],hot:'tl',front:q=>plate(q.hand[0],q.hand[1]+4,15)},{h:[82,12],t:[[78,28],[76,60]],hand:[84,68]})},
  rdl:{label:'Peso muerto rumano',d:side({h:[110,46],t:[[95,52],[58,58]],a:[[94,68],[92,82]],l:[[[68,82],[66,106]]],hot:'l',front:q=>plate(q.hand[0],q.hand[1]+2,15)},{h:[74,11],t:[[72,27],[68,58]],hand:[78,56]})},
  hipthrust:{label:'Empuje de cadera',d:side({h:[28,52],t:[[42,62],[80,62]],a:[[58,54],[78,48]],l:[[[110,64],[108,106]]],hot:'tl',back:line('pad',[24,74],[52,74])+line('fr',[30,78],[30,107])+line('fr',[46,78],[46,107]),front:({t:[,[x,y]]})=>plate(x,y-18,14)},{h:[30,50],t:[[43,62],[74,84]],hand:[72,69]})},
  calf:{label:'Pantorrillas',d:side({h:[78,20],t:[[76,38],[76,64]],a:[[72,52],[78,66]],l:[[[78,80],[74,94],[84,100]]],hot:'l',back:line('pad',[82,105],[112,105])+line('ar2',[52,98],[52,78]),front:q=>db(q.hand[0]+1,q.hand[1]+2)},{h:[80,12],t:[[78,30],[78,56]],hand:[80,58],legs:k=>[mix([[78,80],[74,94],[84,100]],[[79,72],[78,87],[84,100]],k)]})},
  crunch:{label:'Abdominales',d:(()=>{const c=[80,100],a=[[60,66],[46,66]];return side({h:[40,70],t:[[52,82],c],a,l:[[[102,74],[118,104]]],hot:'t',back:line('ar2',[24,84],[32,60])},{head:k=>turn([40,70],c,-26*k),torso:k=>[turn([52,82],c,-28*k),c],arm:k=>a.map(p=>turn(p,c,-24*k))})})()},
  plank:{label:'Plancha',d:side({h:[30,68],t:[[46,76],[86,82]],a:[[46,103],[28,104]],l:[[[108,91],[130,103]]],hot:'t'},{h:[30,66.5],t:[[46,75],[86,80]],arm:()=>[[46,103],[28,104]]})},
  legraise:{label:'Elevación de piernas',d:side({h:[62,34],t:[[70,48],[72,78]],a:[[70,30],[70,12]],l:[[[100,76],[126,70]]],hot:'t',back:line('eq',[34,12],[126,12])+line('fr',[34,12],[34,107])},{legs:k=>{const knee=turn([100,76],[72,78],66*k);return [[knee,turn(add(knee,26,-6),knee,170*k)]]}})},
  cardio:{label:'Cardio',ms:900,d:side({h:[88,20],t:[[82,38],[74,66]],a:[[64,48],[56,38]],l:[[[60,86],[38,84]],[[98,76],[92,100]]],hot:'l',back:line('fr',[30,104],[118,104],[132,44],[122,44])},{h:[88,22],arm:k=>mix([[64,48],[56,38]],[[86,58],[102,46]],k),legs:k=>[mix([[60,86],[38,84]],[[98,76],[92,100]],k),mix([[98,76],[92,100]],[[60,86],[38,84]],k)]})},
  stretch:{label:'Estirar',ms:4200,d:side({h:[107,84],t:[[97,74],[72,62]],a:[[96,88],[92,102]],l:[[[74,84],[74,106]]],hot:'t'},{h:[76,18],t:[[75,36],[74,64]],hand:[90,14]})},
  birddog:{label:'Bird dog',ms:3600,d:side({h:[42,66],t:[[56,72],[92,72]],a:[[56,88],[56,104]],l:[[[92,104],[118,104]],[[92,104],[118,104]]],hot:'t',back:line('b ar',[56,72],[56,104])},{arm:k=>mix([[56,88],[56,104]],[[40,67],[24,62]],k),legs:k=>{const n=turn([92,104],[92,72],-94*k);return [[[92,104],[118,104]],[n,add(n,26,-2*k)]]}})},
  generic:{label:'Otro ejercicio',d:front({a:[[58,64],[56,80]],over:q=>db(q.hand[0],q.hand[1]+2)+db(160-q.hand[0],q.hand[1]+2)},{hand:[54,46]})},
};
const RULES=[
  ['birddog',/bird ?dog|perro de caza/],
  ['stretch',/estira|movilidad|stretch|mobility|foam|yoga/],
  ['legraise',/(elevacion(es)?|levantamientos?) de (piernas?|rodillas?)|leg raise|knee raise/],
  ['calf',/pantorrilla|gemelo|talon|calf|soleo/],
  ['crunch',/crunch|abdominal|sit.?up|oblicuo|russian|giro ruso|encogimientos? abd/],
  ['cardio',/cinta|correr|trot|bici|eliptica|cardio|treadmill|\brun(ning)?\b|remo ergo|caminata(?!.*granjero)|cuerda de salt|saltar/],
  ['plank',/plancha|plank/],
  ['legcurl',/femoral|isquio|leg curl|hamstring|curl (de )?piernas?|nordico|flexion de (piernas?|rodillas?)/],
  ['legext',/cuadriceps|leg ext|extension(es)? de (pierna|rodilla)|sillon/],
  ['legpress',/prensa(?!.*(hombro|pecho|militar|frances))|leg press|press (de |para )?piernas?/],
  ['lunge',/zancada|estocada|lunge|bulgara|bulgarian|split squat|step.?up|subida.* (cajon|banco)|desplante/],
  ['hipthrust',/hip thrust|(empuje|elevacion(es)?) de (cadera|pelvis)|puente|glute|gluteo/],
  ['squat',/sentadilla|squat|hack/],
  ['rdl',/rumano|romanian|rdl|piernas rigidas|buenos dias|good morning/],
  ['deadlift',/peso muerto|deadlift/],
  ['facepull',/face ?pull|(jalon|tiron) a la cara/],
  ['pulldown',/^(?!.*tricep).*(jalon|pull.?down|polea al pecho|pullover)/],
  ['pullup',/dominada|pull.?up|chin.?up/],
  ['shrug',/encogimiento|shrug|trapecio|remo al (menton|cuello)|upright row/],
  ['lateral',/(?<!iso.?)lateral(?!.*(pierna|cadera|tronco))|vuelos?|elevacion(es)? frontal|front raise|pajaro|rear delt|deltoide/],
  ['fly',/apertura|fly|cruce|crossover|contractora|pec deck|mariposa/],
  ['skull',/frances|skull|rompecraneo/],
  ['dip',/fondos|\bdips?\b/],
  ['pushdown',/tricep|push.?down/],
  ['cablerow',/remo.*(polea|sentado|maquina|bajo)|seated.*row|cable row/],
  ['row',/remo|\brow\b/],
  ['curl',/curl|bicep/],
  ['pushup',/flexion(?!.*tronco)|lagartija|push.?up/],
  ['incline',/inclinad|incline/],
  ['ohp',/militar|hombro|push press|press.*nuca|arnold|overhead|shoulder|\bohp\b/],
  ['bench',/press(?!.*pallof)|banca|bench|pecho/],
];
export const matchFigure=name=>{const n=norm(name);return RULES.find(([,r])=>r.test(n))?.[0]??'generic'};
// Los ejercicios que se sostienen se miden por tiempo; el resto, por repeticiones.
export const defaultUnit=name=>matchFigure(name)==='plank'||/isometric|wall ?sit|sentadilla.*pared/.test(norm(name))?'secs':'reps';

const TAG=/<(?:path|circle)[^>]*\/>/g,STEPS=8;
// Una vuelta completa: va de la pose quieta al otro extremo y regresa, más lento en las puntas.
function animated(f){
  const ks=Array.from({length:STEPS*2+1},(_,i)=>(1-Math.cos(Math.PI*i/STEPS))/2);
  const frames=ks.map(k=>f.d(k).match(TAG)),dur=`${f.ms??2600}ms`;
  return frames[0].map((tag,i)=>{
    const kids=['d','cx','cy'].map(a=>{
      const v=frames.map(fr=>fr[i].match(new RegExp(` ${a}="([^"]*)"`))?.[1]);
      return v.some(x=>x!==v[0])?`<animate attributeName="${a}" dur="${dur}" repeatCount="indefinite" values="${v.join(';')}"/>`:'';
    }).join('');
    return kids?tag.replace(/\/>$/,`>${kids}</${tag.slice(1,tag.indexOf(' '))}>`):tag;
  }).join('');
}
export const figureSvg=(key,move=false)=>{const f=Object.hasOwn(FIGURES,key)?FIGURES[key]:FIGURES.generic;return `<svg class="fig" viewBox="0 0 160 120" role="img" aria-label="${f.label}"><path class="fl" d="M8 109H152"/>${move?animated(f):f.d(0)}</svg>`};
