// Ilustraciones propias: un atleta articulado por tipo de ejercicio. Lienzo 160 × 120, piso en y=108.
// Cada dibujo es una función de k (0 es la pose quieta y 1 el otro extremo) y de u, la fase de una vuelta completa (solo en los que giran).
import {norm} from './core.js';
const r1=v=>Math.round(v*10)/10;
const P=a=>a.map(p=>p.map(r1).join(' ')).join('L');
const line=(c,...a)=>`<path class="${c}" d="M${P(a)}"/>`;
const ring=(c,x,y,r)=>`<circle class="${c}" cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>`;
const mix=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>mix(v,b[i],k)):a+(b-a)*k;
const add=([x,y],dx,dy)=>[x+dx,y+dy];
const turn=([x,y],[cx,cy],deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c]};
const unit=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1;return [x/d,y/d]};
// Hueso con carne: más ancho en una punta (ra) que en la otra (rb).
const cap=(c,a,b,ra,rb)=>{
  const [x,y]=unit(a,b),q=(p,r,s)=>`${r1(p[0]-y*r*s)} ${r1(p[1]+x*r*s)}`;
  return `<path class="${c}" d="M${q(a,ra,1)}L${q(b,rb,1)}A${rb} ${rb} 0 0 0 ${q(b,rb,-1)}L${q(a,ra,-1)}A${ra} ${ra} 0 0 0 ${q(a,ra,1)}Z"/>`;
};
// Punto a la altura t del hueso ab, corrido n hacia el frente del cuerpo.
const at=(a,b,t,n=0)=>{const [x,y]=unit(a,b);return [mix(a[0],b[0],t)+y*n,mix(a[1],b[1],t)-x*n]};
/* equipo */
const plate=(x,y,r=16)=>ring('pl',x,y,r)+ring('pr',x,y,r1(r*.62))+ring('ph',x,y,r1(r*.24));
const db=(x,y,v)=>v?line('eq',[x,y-9],[x,y+9])+line('dw',[x-4,y-8],[x+4,y-8])+line('dw',[x-4,y+8],[x+4,y+8]):line('eq',[x-9,y],[x+9,y])+line('dw',[x-8,y-4],[x-8,y+4])+line('dw',[x+8,y-4],[x+8,y+4]);
const bell=(x,y)=>line('be',[x-4,y+1],[x-3,y-5],[x+3,y-5],[x+4,y+1])+ring('bf',x,y+6,7);
const bar=(a,b,y)=>line('eq',[a,y],[b,y])+line('disc',[a+7,y-13],[a+7,y+13])+line('disc',[b-7,y-13],[b-7,y+13])+line('disc2',[a+1,y-9],[a+1,y+9])+line('disc2',[b-1,y-9],[b-1,y+9]);
const bench=(a,b,y)=>line('fr',[a+10,y+4],[a+10,107])+line('fr',[b-10,y+4],[b-10,107])+line('fr',[a+4,107],[a+16,107])+line('fr',[b-16,107],[b-4,107])+line('pad',[a,y],[b,y]);
const roll=(x,y)=>ring('pad2',x,y,6);
// Torre de poleas: la pila de pesas sube con el movimiento (up, en unidades).
const stack=(x,up)=>line('fr',[x-7,107],[x-7,20])+line('fr',[x+7,107],[x+7,20])+[0,1,2].map(i=>line('wt',[x-4,100-i*6],[x+4,100-i*6])).join('')+[3,4].map(i=>line('wt hi',[x-4,100-i*6-up],[x+4,100-i*6-up])).join('')+line('cb',[x,73-up],[x,20]);
const col=(x,y,to,up=0)=>stack(x,up)+line('fr',[x-7,Math.min(20,y)],[x+7,Math.min(20,y)])+ring('pu',x-7,y,3.5)+line('cb',[x-7,y],to);
// Dobla codo o rodilla sin cambiar el largo de los huesos: [medio,punta] de la pose quieta → raíz y punta nuevas.
const limb=(r0,[m0,e0],r,e)=>{
  const l1=Math.hypot(m0[0]-r0[0],m0[1]-r0[1]),l2=Math.hypot(e0[0]-m0[0],e0[1]-m0[1]),d=Math.hypot(e[0]-r[0],e[1]-r[1])||.01;
  const side=Math.sign((e0[0]-r0[0])*(m0[1]-r0[1])-(e0[1]-r0[1])*(m0[0]-r0[0])),ux=(e[0]-r[0])/d,uy=(e[1]-r[1])/d;
  if(d>=l1+l2||!side) return [mix(r,e,l1/(l1+l2)),e];
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=side*Math.sqrt(Math.max(0,l1*l1-a*a));
  return [[r[0]+ux*a-uy*h,r[1]+uy*a+ux*h],e];
};
// Igual que limb, con los largos dados: bend 1 o -1 elige hacia dónde se dobla.
const reach=(r,e,l1,l2,bend=1)=>{const d=Math.min(l1+l2-.1,Math.hypot(e[0]-r[0],e[1]-r[1])||.01),[x,y]=unit(r,e),a=(l1*l1-l2*l2+d*d)/(2*d),h=bend*Math.sqrt(Math.max(0,l1*l1-a*a));return [[r[0]+x*a+y*h,r[1]+y*a-x*h],[r[0]+x*d,r[1]+y*d]]};
const part=(x,q)=>typeof x==='function'?x(q):x??'';
/* cuerpo: z='2' es el lado de atrás, más oscuro */
const leg=(z,hip,[knee,foot,toe],m,f)=>{
  const ank=toe?foot:at(knee,foot,.93),tip=toe??(([x,y])=>[ank[0]+y*f*9,ank[1]-x*f*9])(unit(knee,foot));
  const on=n=>!z&&m.includes(n);
  return cap('sk'+z,hip,knee,7.2,5)+cap('sk'+z,knee,ank,5,3)+cap('sk'+z,at(knee,ank,.12,-1.6*f),at(knee,ank,.55,-1*f),3.6,2.4)+(on('gemelo')?cap('mu',at(knee,ank,.14,-2*f),at(knee,ank,.56,-1.4*f),3.2,2):'')
    +cap('ho'+z,add(ank,0,0),tip,3.4,2.5)+cap('st'+z,hip,at(hip,knee,.62),7.8,6.6)
    +(on('cuadriceps')?cap('mu',at(hip,knee,.3,3*f),at(hip,knee,.84,1.8*f),3.6,2.8):'')+(on('femoral')?cap('mu',at(hip,knee,.34,-3*f),at(hip,knee,.86,-1.8*f),3.4,2.6):'');
};
const arm=(z,sh,[el,ha],m,f)=>{
  const on=n=>!z&&m.includes(n);
  return cap('sk'+z,sh,el,4.9,3.9)+cap('sk'+z,el,ha,3.9,2.6)+ring('sk'+z,...ha,3.1)+cap('sl'+z,sh,at(sh,el,.42),5.5,5)
    +(on('biceps')?cap('mu',at(sh,el,.42,1.6*f),at(sh,el,.84,1.2*f),3,2.4):'')+(on('triceps')?cap('mu',at(sh,el,.3,-1.8*f),at(sh,el,.84,-1.2*f),3,2.3):'')+(on('antebrazo')?cap('mu',at(el,ha,.1),at(el,ha,.55),2.9,2):'')+(on('hombro')?ring('mu',...at(sh,el,.06),4.8):'');
};
const trunk=(a,b,m,f)=>cap('sh',a,b,8.2,7)+cap('sh',at(a,b,.1,2*f),at(a,b,.42,2.6*f),7,5.6)+ring('st',...b,7.6)
  +(m.includes('pecho')?cap('mu',at(a,b,.12,5.4*f),at(a,b,.4,5*f),3.9,3.1):'')+(m.includes('espalda')?cap('mu',at(a,b,.1,-4*f),at(a,b,.66,-3.4*f),4,2.8):'')+(m.includes('lumbar')?cap('mu',at(a,b,.5,-4*f),at(a,b,.9,-4*f),2.8,3):'')
  +(m.includes('abdomen')?cap('mu',at(a,b,.46,4*f),at(a,b,.88,3.6*f),3,2.8):'')+(m.includes('gluteo')?cap('mu',at(a,b,.96,-4.4*f),at(a,b,1.14,-3.6*f),4.2,3.6):'');
const skull=(h,base,f)=>{const [x,y]=unit(h,base),F=[y*f,-x*f],p=(a,b)=>[h[0]+F[0]*a+x*b,h[1]+F[1]*a+y*b];return cap('sk',p(-.5,3),mix(h,base,.72),3.8,4.4)+ring('ha',...p(-1.3,-1.3),8.2)+ring('sk',...p(1.3,.9),7)+ring('ha',...p(4.8,-.4),.9)};
// s: vista lateral. h cabeza, t torso, a brazo, l piernas; m = músculos que trabajan; f = -1 si el frente mira al otro lado. e: a dónde llega cada parte.
const side=(s,e={})=>(k,u)=>{
  const m=s.m??[],f=s.f??1,h=e.head?e.head(k,u):mix(s.h,e.h??s.h,k),t=e.torso?e.torso(k,u):mix(s.t,e.t??s.t,k);
  const a=e.arm?e.arm(k,u):limb(s.t[0],s.a,t[0],mix(s.a[1],e.hand??s.a[1],k));
  const l=e.legs?e.legs(k,u):s.l.map(q=>limb(s.t[1],q,t[1],q[1]));
  const q={h,t,a,l,hand:a[1],k,u},off=([x,y])=>[x+4,y-1.5],far=l.length>1?l[0]:l[0].map(off),a2=e.arm2?e.arm2(k,u):s.solo?null:a.map(off);
  const body=e.bend?(c=>cap('sh',t[0],c,8.2,7.6)+cap('sh',c,t[1],7.6,7)+ring('st',...t[1],7.6)+cap('mu',at(t[0],c,.5,-4*f),at(c,t[1],.5,-4*f),3,3))(at(t[0],t[1],.5,e.bend(k)*f)):trunk(...t,m,f);
  return part(s.back,q)+(a2?arm('2',e.arm2?t[0]:off(t[0]),a2,m,f):'')+leg('2',l.length>1?t[1]:off(t[1]),far,m,f)+part(s.mid,q)+leg('',t[1],l.at(-1),m,f)+body+skull(h,t[0],f)+part(s.front,q)+arm('',t[0],a,m,f)+part(s.over,q);
};
// Vista frontal: se define el lado izquierdo y se refleja. sh = altura de los hombros.
const flip=p=>[160-p[0],p[1]];
const front=(s,e={})=>(k,u)=>{
  const m=s.m??[],y=e.dyOf?e.dyOf(k,u):mix(s.dy??0,e.dy??s.dy??0,k),sh=mix(50,e.sh??50,k)+y,on=n=>m.includes(n);
  const a=e.arm?e.arm(k,u):limb([68,50+(s.dy??0)],s.a,[68,sh],mix(s.a[1],e.hand??s.a[1],k));
  const L=e.legs?e.legs(k,u):s.legs?s.legs(y):[[72,91+y],[69,106]],q={a,hand:a[1],k,u,y};
  const both=g=>g(x=>x)+g(flip),S=[68,sh],hip=[74.5,77+y];
  const legs=both(F=>{const [kn,fo]=L.map(F),h=F(hip),an=at(kn,fo,.9);return cap('sk',h,kn,6.4,4.6)+cap('sk',kn,an,4.6,3)+(on('gemelo')?cap('mu',at(kn,an,.15),at(kn,an,.55),3.4,2.4):'')+(s.seated?cap('ho',an,add(fo,0,-1),3.4,3.4):cap('ho',an,add(fo,F([0,0])[0]?2.5:-2.5,-1),3.2,2.8))+cap('st',h,at(h,kn,.66),7,6.2)+(on('cuadriceps')?cap('mu',at(h,kn,.34),at(h,kn,.86),4,3):'')+(on('aductor')?cap('mu',at(h,kn,.2,F===flip?3:-3),at(h,kn,.8,F===flip?2:-2),3,2.4):'')+(on('abductor')?cap('mu',at(h,kn,.05,F===flip?-4:4),at(h,kn,.6,F===flip?-3.4:3.4),3.2,2.4):'')});
  const body=`<path class="sh" d="M${P([[66,47+y],[75,45+y],[85,45+y],[94,47+y],[91,62+y],[87.5,76+y],[72.5,76+y],[69,62+y]])}Z"/>`+cap('st',[75.5,77+y],[84.5,77+y],5.6,5.6)
    +both(F=>(on('espalda')?cap('mu',F([70.5,54+y]),F([74,67+y]),3.6,2.4):'')+(on('pecho')?cap('mu',F([72,53.5+y]),F([76.6,54.5+y]),4.2,3.8):'')+(on('trapecio')?cap('mu',F([77,45+y]),F([70.5,sh-2]),2.6,2.8):''))+(on('abdomen')?cap('mu',[80,61+y],[80,72+y],4.4,3.8):'');
  const head=cap('sk',[80,38+y],[80,46+y],3.8,4.6)+ring('ha',80,28.6+y,8.3)+ring('sk',80,31.6+y,6.9)+ring('ha',77.4,31+y,.9)+ring('ha',82.6,31+y,.9);
  const arms=both(F=>{const sh2=F(S),[el,ha]=a.map(F);return cap('sk',sh2,el,4.9,3.9)+cap('sk',el,ha,3.9,2.6)+ring('sk',...ha,3.1)+cap('sl',sh2,at(sh2,el,.4),5.5,5)+(on('biceps')||on('triceps')?cap('mu',at(sh2,el,.42),at(sh2,el,.86),3.1,2.5):'')+(on('hombro')?ring('mu',...at(sh2,el,.08),4.9):'')});
  return part(s.back,q)+legs+(s.armsBack?arms:'')+body+head+part(s.front,q)+(s.armsBack?'':arms)+part(s.over,q);
};
const two=q=>db(...q.hand)+db(...flip(q.hand));
const stand={h:[78,26],t:[[76,44],[76,72]],l:[[[78,89],[76,106]]]};
export const FIGURES={
  bench:{label:'Press de banca',d:side({h:[30,68],t:[[46,72],[90,73]],a:[[54,52],[52,30]],l:[[[116,72],[118,106]]],m:['pecho','triceps'],back:bench(24,104,84),front:q=>plate(q.hand[0],q.hand[1]-2)},{hand:[52,56]})},
  incline:{label:'Press inclinado',d:side({h:[38,38],t:[[50,53],[84,80]],a:[[68,42],[70,20]],l:[[[112,80],[114,106]]],m:['pecho','hombro'],back:line('pad',[36,56],[78,92],[102,92])+line('fr',[78,96],[78,107]),front:q=>plate(...q.hand)},{hand:[66,42]})},
  ohp:{label:'Press de hombros',d:front({m:['hombro','triceps'],a:[[55,40],[56,16]],back:q=>bar(24,136,q.hand[1])},{hand:[56,44]})},
  dip:{label:'Fondos',d:side({h:[84,26],t:[[80,44],[80,74]],a:[[60,50],[76,64]],l:[[[92,90],[74,100]]],m:['triceps','pecho'],back:line('fr',[44,107],[44,66])+line('fr',[118,107],[118,66])+line('eq',[38,66],[124,66])},{h:[82,12],t:[[78,30],[80,60]],legs:k=>[[[92,90-14*k],[74,100-14*k]]]})},
  pushup:{label:'Flexiones',d:side({f:-1,h:[30,56],t:[[46,64],[86,78]],a:[[58,82],[46,104]],l:[[[108,89],[130,103]]],m:['pecho','triceps']},{h:[25,79],t:[[40,86],[81,92.5]]})},
  fly:{label:'Aperturas',d:front({a:[[48,54],[30,38]],m:['pecho'],over:two},{arm:k=>mix([[48,54],[30,38]],[[55,62],[69,53]],k)})},
  pullup:{label:'Dominadas',d:front({a:[[52,36],[56,14]],m:['espalda','biceps'],dy:0,legs:y=>[[72,92+y],[76,106+y]],back:line('eq',[22,14],[138,14])+line('fr',[22,14],[22,107])+line('fr',[138,14],[138,107])},{dy:-15})},
  pulldown:{label:'Jalón al pecho',d:side({h:[62,38],t:[[62,56],[62,84]],a:[[80,48],[84,24]],l:[[[92,84],[92,106]]],m:['espalda','biceps'],back:({hand:[x,y],k})=>col(132,6,[84,6],22*(1-k))+line('cb',[84,6],[x,y-2])+line('pad',[46,92],[78,92])+line('fr',[62,96],[62,107])+line('pad',[84,75],[98,75]),front:({hand:[x,y]})=>line('eq',[x-12,y-4],[x,y-1],[x+12,y-4])},{hand:[82,52]})},
  row:{label:'Remo inclinado',d:side({h:[108,40],t:[[94,50],[58,64]],a:[[74,54],[86,74]],l:[[[70,84],[64,106]]],m:['espalda','biceps'],front:q=>plate(q.hand[0],q.hand[1]+2)},{hand:[95,88]})},
  cablerow:{label:'Remo en polea',d:side({h:[48,34],t:[[48,52],[48,82]],a:[[56,72],[78,62]],l:[[[80,72],[106,88]]],m:['espalda','biceps'],back:q=>col(140,62,q.hand,16*(1-q.k))+line('pad',[30,92],[72,92])+line('fr',[50,96],[50,107])+line('fr',[108,78],[114,98])},{hand:[96,60],h:[54,35],t:[[53,53],[48,82]]})},
  facepull:{label:'Face pull',d:side({...stand,h:[70,26],t:[[68,46],[70,72]],a:[[50,38],[74,34]],m:['hombro'],back:q=>col(138,34,q.hand,22*(1-q.k))},{hand:[106,38]})},
  shrug:{label:'Encogimientos',d:front({m:['trapecio'],a:[[62,64],[60,80]],over:q=>bar(24,136,q.hand[1]),back:line('ar2',[52,44],[52,28])+line('ar2',[108,44],[108,28])},{sh:42,arm:k=>[[62,64-8*k],[60,80-8*k]]})},
  lateral:{label:'Elevaciones',d:front({m:['hombro'],a:[[48,48],[28,46]],over:two},{arm:k=>[[48,48],[28,46]].map(p=>turn(p,[69,50],-76*k))})},
  curl:{label:'Curl de bíceps',d:side({...stand,a:[[78,64],[98,52]],m:['biceps'],front:q=>db(q.hand[0]+2,q.hand[1]-1,1)},{arm:k=>[[78,64],turn([98,52],[78,64],100*k)]})},
  pushdown:{label:'Tríceps en polea',d:side({...stand,a:[[74,64],[93,76]],m:['triceps'],back:q=>col(132,8,[98,8],20*(1-q.k))+line('cb',[98,8],q.hand),front:({hand:[x,y]})=>line('eq',[x-7,y+2],[x+9,y])},{arm:k=>[[74,64],turn([93,76],[74,64],-72*k)]})},
  skull:{label:'Press francés',d:side({h:[34,68],t:[[50,72],[92,73]],a:[[46,46],[24,42]],l:[[[116,72],[118,106]]],m:['triceps'],back:bench(26,104,84),front:q=>plate(...q.hand,12)},{arm:k=>[[46,46],turn([24,42],[46,46],75*k)]})},
  squat:{label:'Sentadilla',d:side({h:[88,40],t:[[80,55],[61,82]],a:[[90,68],[79,53]],l:[[[86,81],[80,106]]],m:['cuadriceps','gluteo'],back:({t:[[x,y]]})=>plate(x-6,y-2)},{h:[83,12],t:[[80,27],[78,58]],arm:k=>mix([[90,68],[79,53]],[[93,40],[79,25]],k)})},
  legpress:{label:'Prensa',d:side({h:[24,46],t:[[32,62],[54,86]],a:[[44,78],[58,82]],l:[[[72,56],[100,50]]],m:['cuadriceps','gluteo'],back:({k})=>{const x=-18*k,y=17.5*k;return line('pad',[18,64],[48,96],[66,96])+line('fr',[48,100],[48,107])+line('fr',[66,102],[136,34])+line('disc',[96+x,34+y],[114+x,58+y])+plate(122+x,44+y,13)}},{legs:k=>[limb([54,86],[[72,56],[100,50]],[54,86],[100-18*k,50+17.5*k])]})},
  lunge:{label:'Zancadas',d:side({h:[76,20],t:[[76,38],[76,66]],a:[[72,54],[76,72]],l:[[[62,92],[36,104]],[[102,76],[102,106]]],m:['cuadriceps','gluteo'],front:q=>db(q.hand[0],q.hand[1]+4)},{h:[76,11],t:[[76,29],[76,57]],hand:[76,63]})},
  legext:{label:'Extensión de piernas',d:side({h:[48,26],t:[[48,44],[56,74]],a:[[54,62],[64,74]],l:[[[88,74],[116,58]]],m:['cuadriceps'],back:({k})=>line('pad',[36,40],[46,84],[82,84])+line('fr',[62,88],[62,107])+roll(...turn([112,50],[88,74],92*k))},{legs:k=>[[[88,74],turn([112,60],[88,74],92*k)]]})},
  legcurl:{label:'Curl femoral',d:side({f:-1,h:[28,64],t:[[44,70],[82,71]],a:[[42,88],[54,92]],l:[[[112,72],[122,46]]],m:['femoral'],back:({k})=>bench(30,106,82)+roll(...turn([130,46],[112,72],72*k))},{legs:k=>[[[112,72],turn([122,46],[112,72],72*k)]]})},
  deadlift:{label:'Peso muerto',d:side({h:[100,32],t:[[88,46],[62,70]],a:[[88,68],[88,88]],l:[[[82,84],[74,106]]],m:['lumbar','gluteo','femoral'],front:q=>plate(q.hand[0],q.hand[1]+4,15)},{h:[82,12],t:[[78,28],[76,60]],hand:[84,68]})},
  rdl:{label:'Peso muerto rumano',d:side({h:[110,46],t:[[95,52],[58,58]],a:[[94,68],[92,82]],l:[[[68,82],[66,106]]],m:['femoral','gluteo'],front:q=>plate(q.hand[0],q.hand[1]+2,15)},{h:[74,11],t:[[72,27],[68,58]],hand:[78,56]})},
  hipthrust:{label:'Empuje de cadera',d:side({h:[28,52],t:[[42,62],[80,62]],a:[[58,54],[78,48]],l:[[[110,64],[108,106]]],m:['gluteo','femoral'],back:line('pad',[24,74],[52,74])+line('fr',[30,78],[30,107])+line('fr',[46,78],[46,107]),front:({t:[,[x,y]]})=>plate(x,y-18,14)},{h:[30,50],t:[[43,62],[74,84]],hand:[72,69]})},
  calf:{label:'Pantorrillas',d:side({h:[78,20],t:[[76,38],[76,64]],a:[[72,52],[78,66]],l:[[[78,80],[74,94],[84,100]]],m:['gemelo'],back:line('pad',[82,105],[112,105])+line('ar2',[52,98],[52,78]),front:q=>db(q.hand[0]+1,q.hand[1]+2)},{h:[80,12],t:[[78,30],[78,56]],hand:[80,58],legs:k=>[mix([[78,80],[74,94],[84,100]],[[79,72],[78,87],[84,100]],k)]})},
  crunch:{label:'Abdominales',d:(()=>{const c=[80,100],a=[[60,66],[46,66]];return side({h:[40,70],t:[[52,82],c],a,l:[[[102,74],[118,104]]],m:['abdomen'],back:line('ar2',[24,84],[32,60])},{head:k=>turn([40,70],c,-26*k),torso:k=>[turn([52,82],c,-28*k),c],arm:k=>a.map(p=>turn(p,c,-24*k))})})()},
  plank:{label:'Plancha',d:side({f:-1,h:[30,68],t:[[46,76],[86,82]],a:[[46,103],[28,104]],l:[[[108,91],[130,103]]],m:['abdomen']},{h:[30,66.5],t:[[46,75],[86,80]],arm:()=>[[46,103],[28,104]]})},
  legraise:{label:'Elevación de piernas',d:side({h:[62,34],t:[[70,48],[72,78]],a:[[70,30],[70,12]],l:[[[100,76],[126,70]]],m:['abdomen'],back:line('eq',[34,12],[126,12])+line('fr',[34,12],[34,107])},{legs:k=>{const knee=turn([95,76],[72,78],58*k);return [[knee,turn(add(knee,21,-4),knee,150*k)]]}})},
  cardio:{label:'Cardio',ms:900,d:side({h:[88,20],t:[[82,38],[74,66]],a:[[64,48],[56,38]],l:[[[60,86],[38,84]],[[98,76],[92,100]]],m:['cuadriceps','gemelo'],back:line('fr',[30,104],[118,104],[132,44],[122,44])},{h:[88,22],arm:k=>mix([[64,48],[56,38]],[[86,58],[102,46]],k),legs:k=>[mix([[60,86],[38,84]],[[98,76],[92,100]],k),mix([[98,76],[92,100]],[[60,86],[38,84]],k)]})},
  stretch:{label:'Estirar',ms:4200,d:side({h:[107,84],t:[[97,74],[72,62]],a:[[96,88],[92,102]],l:[[[74,84],[74,106]]],m:['femoral']},{h:[76,18],t:[[75,36],[74,64]],hand:[90,14]})},
  birddog:{label:'Bird dog',ms:3600,d:side({f:-1,h:[42,66],t:[[56,72],[92,72]],a:[[56,88],[56,104]],l:[[[92,104],[118,104]],[[92,104],[118,104]]],m:['lumbar','gluteo'],back:''},{arm:k=>mix([[56,88],[56,104]],[[40,67],[24,62]],k),legs:k=>{const n=turn([92,104],[92,72],-94*k);return [[[92,104],[118,104]],[n,add(n,26,-2*k)]]}})},
  chestpress:{label:'Press en máquina',d:side({m:['pecho','triceps'],h:[60,35],t:[[57,52],[55,84]],a:[[46,69],[71,60]],l:[[[80,85],[84,106]]],back:q=>stack(140,18*q.k)+line('fr',[133,18],[112,18])+line('fr',[112,18],q.hand)+line('fr',[58,98],[58,107])+line('pad',[45,42],[45,86])+line('pad',[47,95],[76,95]),front:({hand:[x,y]})=>line('eq',[x,y-7],[x,y+7])},{hand:[101,58]})},
  pecdeck:{label:'Aperturas en máquina',d:front({m:['pecho'],seated:1,legs:()=>[[63,86],[60,106]],back:q=>line('fr',[34,16],[126,16])+line('fr',[80,16],[80,107])+line('pad',[80,40],[80,80])+line('pad',[62,92],[98,92])+[q.a,q.a.map(flip)].map(([e,h])=>line('fr',[mix(80,e[0],.8),16],[h[0],h[1]-6])).join(''),over:q=>[q.a,q.a.map(flip)].map(([e,h])=>line('eq',add(h,0,-8),add(h,0,6))).join('')},{arm:k=>mix([[46,53],[43,32]],[[62,58],[69,38]],k)})},
  cablefly:{label:'Cruce de poleas',d:front({m:['pecho'],a:[[48,46],[30,40]],back:q=>[x=>x,flip].map(F=>line('fr',F([12,107]),F([12,18]))+line('fr',F([12,18]),F([20,18]))+ring('pu',...F([20,22]),3.5)+line('cb',F([20,22]),F(q.hand))).join('')},{arm:k=>mix([[48,48],[29,40]],[[57,66],[74,75]],k)})},
  machinerow:{label:'Remo en máquina',d:side({m:['espalda','biceps'],h:[56,35],t:[[53,52],[51,84]],a:[[42,70],[69,64]],l:[[[78,85],[82,106]]],back:q=>stack(140,18*(1-q.k))+line('fr',[133,22],[114,22])+line('fr',[114,22],q.hand)+line('fr',[56,98],[56,107])+line('pad',[42,95],[74,95])+line('fr',[69,92],[69,76]),mid:line('pad',[69,52],[69,74]),front:({hand:[x,y]})=>line('eq',[x,y-7],[x,y+7])},{hand:[98,58]})},
  dbrow:{label:'Remo con mancuerna',d:side({f:-1,m:['espalda','biceps'],h:[42,47],t:[[56,56],[92,62]],a:[[75,49],[73,71]],l:[[[74,84],[96,85]],[[98,84],[100,106]]],back:bench(28,100,90),front:q=>db(...q.hand)},{hand:[58,94],arm2:()=>[[57,72],[54,86]]})},
  dbpress:{label:'Press con mancuernas',d:front({m:['hombro','triceps'],seated:1,legs:()=>[[66,88],[64,106]],back:line('pad',[80,34],[80,82])+line('pad',[62,92],[98,92])+line('fr',[80,96],[80,107]),over:two},{arm:k=>mix([[56,38],[62,18]],[[48,60],[46,38]],k)})},
  preacher:{label:'Curl en banco Scott',d:side({m:['biceps'],h:[56,36],t:[[52,51],[48,84]],a:[[72,68],[80,46]],l:[[[74,86],[78,106]]],back:line('pad',[36,95],[62,95])+line('fr',[50,98],[50,107])+line('fr',[78,90],[78,107])+line('pad',[62,62],[82,86]),front:q=>plate(...q.hand,11)},{arm:k=>[[72,68],turn([80,46],[72,68],100*k)]})},
  cablecurl:{label:'Curl en polea',d:side({...stand,m:['biceps'],a:[[78,64],[98,52]],back:q=>col(142,100,q.hand,20*(1-q.k)),front:({hand:[x,y]})=>line('eq',[x-3,y-5],[x+3,y+5])},{arm:k=>[[78,64],turn([98,52],[78,64],85*k)]})},
  overhead:{label:'Tríceps sobre la cabeza',d:side({m:['triceps'],h:[71,42],t:[[69,60],[69,87]],a:[[75,39],[78,18]],l:[[[92,88],[96,106]]],back:bench(44,92,96),front:q=>db(...q.hand)},{arm:k=>[[75,39],turn([78,18],[75,39],-128*k)]})},
  smith:{label:'Sentadilla en Smith',d:side({m:['cuadriceps','gluteo'],h:[87,39],t:[[79,54],[63,82]],a:[[88,68],[78,53]],l:[[[90,80],[90,106]]],back:({t:[[x,y]]})=>line('fr',[72,107],[72,8])+line('fr',[62,107],[104,107])+plate(x-7,y-2)},{h:[82,13],t:[[79,28],[77,59]],arm:k=>mix([[88,68],[78,53]],[[91,42],[78,27]],k)})},
  hack:{label:'Sentadilla hack',d:(()=>{const S=k=>[mix([68,55],[56,32],k),mix([83,84],[71,61],k)],F=[102,97];return side({m:['cuadriceps','gluteo'],h:[62,40],t:S(0),a:[[74,68],[76,54]],l:[[[90,70],F]],back:q=>line('fr',[30,10],[84,107])+line('fr',[60,107],[120,107])+line('fr',[90,107],[112,88])+line('pad',add(q.t[0],-9,1),add(q.t[1],-8,5))+plate(q.t[0][0]-20,q.t[0][1]+10,12)},{h:[50,17],torso:S,arm:k=>[[6,14],[8,0]].map(([x,y])=>add(S(k)[0],x,y)),legs:k=>[[...reach(S(k)[1],F,25,25,1),add(F,8,-6)]]})})()},
  goblet:{label:'Sentadilla goblet',d:side({m:['cuadriceps','gluteo'],h:[88,40],t:[[80,55],[61,82]],a:[[84,72],[95,64]],l:[[[86,81],[80,106]]],front:q=>bell(q.hand[0]+2,q.hand[1]+2)},{h:[83,12],t:[[80,27],[78,58]],hand:[94,37]})},
  bulgarian:{label:'Sentadilla búlgara',d:side({m:['cuadriceps','gluteo'],h:[84,24],t:[[80,40],[76,69]],a:[[78,56],[80,74]],l:[[[62,94],[36,80]],[[98,80],[96,106]]],back:bench(16,52,88),front:q=>db(q.hand[0],q.hand[1]+3)},{h:[82,13],t:[[79,29],[76,58]],hand:[79,63]})},
  stepup:{label:'Subida al cajón',d:side({m:['cuadriceps','gluteo'],h:[88,24],t:[[80,39],[74,66]],a:[[76,54],[82,68]],l:[[[84,86],[76,106]],[[98,72],[102,94]]],back:line('pad',[92,99],[126,99])+line('fr',[94,103],[94,107])+line('fr',[124,103],[124,107])},{h:[106,8],t:[[102,22],[100,49]],hand:[100,52],legs:k=>{const h=mix([74,66],[100,49],k);return [reach(h,mix([76,106],[108,94],k).map((v,i)=>i?v-9*Math.sin(Math.PI*k):v),23,23,1),reach(h,[102,94],23,23,1)]}})},
  seatedlegcurl:{label:'Curl femoral sentado',d:side({m:['femoral'],h:[48,26],t:[[48,44],[56,74]],a:[[54,62],[66,72]],l:[[[88,74],[113,70]]],back:({k})=>line('pad',[36,40],[46,84],[80,84])+line('fr',[62,88],[62,107])+roll(...turn([110,80],[88,74],88*k)),over:line('pad',[78,63],[92,64])},{legs:k=>[[[88,74],turn([113,70],[88,74],88*k)]]})},
  seatedcalf:{label:'Pantorrillas sentado',d:side({m:['gemelo'],h:[56,28],t:[[53,45],[50,77]],a:[[60,62],[74,62]],l:[[[80,74],[77,94],[88,99]]],back:q=>line('pad',[36,87],[62,87])+line('fr',[48,91],[48,107])+line('pad',[84,105],[106,105])+line('fr',[106,101],[106,66+6*q.k],[78,64+6*q.k])+plate(106,64+6*q.k,11),over:q=>line('pad',[72,64+6*q.k],[88,64+6*q.k])},{hand:[74,67],legs:k=>[mix([[80,74],[77,93],[88,99]],[[80,80],[76,100],[88,99]],k)]})},
  kickback:{label:'Patada de glúteo',d:side({m:['gluteo','femoral'],h:[92,28],t:[[84,43],[70,68]],a:[[100,54],[116,46]],l:[[[74,88],[70,106]],[[50,76],[28,80]]],back:q=>col(140,100,q.l[1][1],16*(1-q.k))+line('fr',[116,46],[133,46])},{legs:k=>[[[74,88],[70,106]],mix([[52,80],[30,84]],[[82,86],[78,104]],k)]})},
  abductor:{label:'Abductores en máquina',d:front({m:['abductor'],seated:1,a:[[58,66],[58,82]],back:line('pad',[80,32],[80,80])+line('pad',[56,90],[104,90])+line('fr',[80,94],[80,107]),front:({k})=>[x=>x,flip].map(F=>line('pad',...[[43,80],[41,94]].map(p=>F(add(p,20*k,0))))).join('')},{legs:k=>mix([[52,86],[48,106]],[[72,86],[71,106]],k)})},
  adductor:{label:'Aductores en máquina',d:front({m:['aductor'],seated:1,a:[[58,66],[58,82]],back:line('pad',[80,32],[80,80])+line('pad',[56,90],[104,90])+line('fr',[80,94],[80,107]),front:({k})=>[x=>x,flip].map(F=>line('pad',...[[77,82],[76,96]].map(p=>F(add(p,-17*k,0))))).join('')},{legs:k=>mix([[70,87],[69,106]],[[52,86],[48,106]],k)})},
  swing:{label:'Balanceo con pesa rusa',ms:2400,d:side({m:['gluteo','femoral'],h:[78,18],t:[[76,35],[74,63]],a:[[92,42],[110,40]],l:[[[80,85],[76,106]]],front:({hand:[x,y],a})=>{const [ux,uy]=unit(a[0],[x,y]);return line('be',[x,y],[x+ux*6,y+uy*6])+ring('bf',x+ux*12,y+uy*12,7)}},{h:[108,42],t:[[94,52],[62,64]],hand:[64,80]})},
  backext:{label:'Extensión lumbar',d:(()=>{const c=[80,64],T=p=>k=>turn(p,c,-66*k);return side({f:-1,solo:1,m:['lumbar','gluteo'],h:[38,31],t:[[50,42],c],a:[[56,58],[66,46]],l:[[[97,82],[114,99]]],back:line('fr',[70,78],[70,107])+line('fr',[56,107],[126,107])+line('fr',[70,90],[112,107])+line('pad',[70,70],[86,86])+roll(108,104)},{head:T([38,31]),torso:k=>[T([50,42])(k),c],arm:k=>[T([54,60])(k),T([64,49])(k)]})})()},
  sideplank:{label:'Plancha lateral',d:side({f:-1,m:['abdomen'],h:[32,52],t:[[47,64],[87,80]],a:[[48,102],[30,104]],l:[[[109,90],[132,101]]]},{h:[32,54],t:[[47,66],[86,86]],arm:()=>[[48,102],[30,104]],arm2:k=>[[46,44+2*k],[45,24+2*k]]})},
  climber:{label:'Escaladores',ms:1000,d:side({f:-1,m:['abdomen','cuadriceps'],h:[32,44],t:[[46,56],[86,68]],a:[[46,80],[46,103]],l:[[[108,84],[130,101]],[[70,88],[92,98]]]},{legs:k=>[mix([[108,84],[130,101]],[[70,86],[90,96]],k),mix([[70,86],[90,96]],[[108,84],[130,101]],k)]})},
  twist:{label:'Giro ruso',ms:2400,d:side({solo:1,m:['abdomen'],h:[58,42],t:[[61,59],[74,94]],a:[[74,76],[92,74]],l:[[[102,76],[122,92]]],front:q=>plate(...q.hand,10)},{h:[55,42],hand:[60,88],arm:k=>mix([[74,78],[93,74]],[[52,76],[62,92]],k)})},
  deadbug:{label:'Bicho muerto',d:side({m:['abdomen'],h:[34,95],t:[[50,98],[86,99]],a:[[51,80],[50,62]],l:[[[90,78],[113,78]],[[90,78],[113,78]]]},{arm:k=>[[51,80],[50,62]].map(p=>turn(p,[50,98],-68*k)),arm2:()=>[[54,79],[54,61]],legs:k=>[[[92,77],[115,77]],mix([[88,78],[111,78]],[[108,93],[132,95]],k)]})},
  catcow:{label:'Gato y camello',ms:4200,d:side({f:-1,m:['lumbar'],h:[42,62],t:[[56,72],[92,72]],a:[[56,88],[56,104]],l:[[[92,104],[116,105]]]},{h:[46,86],t:[[56,70],[92,70]],legs:()=>[[[92,104],[116,105]]],bend:k=>7-17*k})},
  bike:{label:'Bicicleta',ms:1100,spin:1,d:(()=>{const c=[92,90],ped=u=>[c[0]+10*Math.cos(u*2*Math.PI),c[1]+10*Math.sin(u*2*Math.PI)],L=u=>{const p=ped(u);return [...reach([64,58],p,26,26,1),add(p,8,2)]};return side({m:['cuadriceps'],h:[92,20],t:[[80,35],[64,58]],a:[[92,50],[108,46]],l:[[[90,70],[92,96]]],back:q=>line('fr',[46,107],[130,107])+line('fr',[66,72],[74,107])+line('pad',[56,68],[72,68])+line('fr',[74,100],[108,100],[112,46],[102,44])+plate(114,92,14)+line('eq',ped(q.u),ped(q.u+.5))},{legs:(k,u)=>[L(u+.5),L(u)]})})()},
  elliptical:{label:'Elíptica',ms:1300,spin:1,d:(()=>{const ped=u=>[78+18*Math.cos(u*2*Math.PI),98+5*Math.sin(u*2*Math.PI)],L=u=>{const p=ped(u);return [...reach([76,60],add(p,0,-2),24,24,1),add(p,9,-2)]},H=u=>[104+9*Math.cos(u*2*Math.PI),44];return side({m:['cuadriceps','gluteo'],h:[82,15],t:[[79,31],[76,60]],a:[[88,48],[104,44]],l:[[[90,80],[78,98]]],back:q=>line('fr',[40,107],[138,107])+plate(126,90,14)+line('fr',add(H(q.u),0,-6),[112,78],add(ped(q.u),4,3))+line('fr',add(H(q.u+.5),4,-8),[116,78],add(ped(q.u+.5),8,1))+line('pad',add(ped(q.u+.5),-4,4),add(ped(q.u+.5),16,4))+line('pad',add(ped(q.u),-6,5),add(ped(q.u),12,5))},{arm:(k,u)=>reach([79,31],H(u+.5),18,18,-1),arm2:(k,u)=>reach([79,31],H(u),18,18,-1),legs:(k,u)=>[L(u+.5),L(u)]})})()},
  stairs:{label:'Escaladora',ms:1700,d:side({m:['cuadriceps','gluteo'],h:[88,16],t:[[82,31],[74,59]],a:[[94,46],[108,50]],l:[[[90,78],[86,96]],[[96,70],[90,84]]],back:({k})=>line('fr',[44,107],[132,107])+line('fr',[122,107],[116,44],[104,50])+line('pad',[78,102-14*k],[104,102-14*k])+line('pad',[74,88+14*k],[100,88+14*k])},{legs:k=>[reach([74,59],[90,96-14*k],23,23,1),reach([74,59],[86,82+14*k],23,23,1)]})},
  rower:{label:'Remo ergómetro',ms:2600,d:(()=>{const T=k=>[mix([44,52],[84,56],k),mix([54,84],[72,86],k)];return side({m:['espalda','cuadriceps'],h:[40,37],t:T(0),a:[[40,70],[58,66]],l:[[[86,80],[116,84]]],back:q=>line('fr',[24,97],[128,97])+line('fr',[30,97],[30,107])+line('fr',[124,97],[124,107])+plate(138,82,15)+line('cb',[138,74],q.hand)+line('fr',[114,94],[122,76]),mid:q=>line('pad',add(q.t[1],-8,7),add(q.t[1],8,7)),front:({hand:[x,y]})=>line('eq',[x,y-5],[x,y+5])},{h:[91,41],torso:T,hand:[118,66],arm:k=>reach(T(k)[0],mix([57,67],[121,68],k),20,20,1),legs:k=>[[...reach(T(k)[1],[114,86],31,31,1),[120,77]]]})})()},
  rope:{label:'Saltar la cuerda',ms:800,spin:1,d:(()=>{const Y=u=>-7*Math.max(0,-Math.cos(u*2*Math.PI));return front({m:['gemelo'],legs:y=>[[73,91+y],[71,106+y]],back:q=>{const a=Math.cos(q.u*2*Math.PI),[x,y]=q.hand;return a>0?`<path class="ro" d="M${r1(x)} ${r1(y)}Q80 ${r1(65-130*a)} ${r1(160-x)} ${r1(y)}"/>`:`<path class="ro" d="M${r1(x)} ${r1(y)}Q80 ${r1(65-85*a)} ${r1(160-x)} ${r1(y)}"/>`}},{dyOf:(k,u)=>Y(u),arm:(k,u)=>[[56,64+Y(u)],[44,72+Y(u)]]})})()},
  jack:{label:'Saltos de tijera',ms:1300,d:front({m:['hombro','gemelo']},{dyOf:k=>-5*Math.sin(Math.PI*k),arm:k=>[[56,64],[50,82]].map(p=>turn(p,[68,50],122*k)),legs:k=>mix([[73,91],[71,106]],[[62,90],[50,106]],k)})},
  wallsit:{label:'Sentadilla en pared',ms:3600,d:side({m:['cuadriceps'],h:[60,28],t:[[57,45],[57,76]],a:[[62,62],[74,70]],l:[[[84,77],[84,106]]],back:line('fr',[45,107],[45,10])},{h:[60,27],t:[[57,44],[57,76]]})},
  generic:{label:'Otro ejercicio',d:front({m:['hombro'],a:[[58,64],[56,80]],over:q=>db(q.hand[0],q.hand[1]+2)+db(160-q.hand[0],q.hand[1]+2)},{hand:[54,46]})},
};
const RULES=[
  ['backext',/(extension(es)?|hiperextension(es)?) (lumbar(es)?|de espalda)|banco romano|back extension|superman/],
  ['deadbug',/bicho muerto|dead ?bug/],['catcow',/gato|cat.?cow/],
  ['climber',/escaladores|mountain climb|burpee/],['twist',/giro ruso|russian|rotacion de (tronco|torso)|twist/],['sideplank',/plancha lateral|side plank/],
  ['rope',/cuerda de salt|(saltar|salto) .*(cuerda|soga)|comba|jump rope/],['jack',/tijera|jumping jack/],
  ['rower',/remo ergo|ergometro|maquina de remo de cardio|\browing\b/],['bike',/^(?!.*(abd|crunch|caminata)).*(bici|spinning|cycling)/],['elliptical',/eliptica|elliptical/],['stairs',/escaladora|stair|escalera/],
  ['abductor',/abduc/],['adductor',/aduc/],['kickback',/patada de gluteo|glute kick|kick ?back.*glute|gluteo en (polea|maquina)/],
  ['swing',/balanceo|swing|pull.?through/],['wallsit',/wall ?sit|(sentadilla|isometric).*pared/],
  ['bulgarian',/bulgar/],['stepup',/step.?up|(subida|subir).* (cajon|banco)/],
  ['hack',/hack|pendulo/],['smith',/(sentadilla|squat).*smith|smith.*(sentadilla|squat)/],['goblet',/goblet|copa/],
  ['seatedcalf',/(pantorrilla|gemelo|soleo|talon).*sentad|seated calf/],['seatedlegcurl',/(femoral|isquio|leg curl).*(sentad|seated)|seated leg curl/],
  ['preacher',/scott|predicador|preacher/],['cablecurl',/(curl|bicep).*(polea|cable)/],['overhead',/(tricep|extension).*(sobre la cabeza|tras ?nuca|overhead)|copa.*tricep/],
  ['dbrow',/remo.*(mancuerna|una mano|un brazo)|one.?arm.*row|dumbbell row/],['machinerow',/remo.*maquina|machine row/],
  ['lateral',/apertura.*(invers|posterior)|reverse fly/],
  ['pecdeck',/(pec ?deck|contractora|mariposa|apertura.*maquina)/],['cablefly',/cruce|crossover|apertura.*polea/],
  ['chestpress',/press.*pecho.*maquina|press.*inclinad.*maquina|chest press/],['dbpress',/(hombro|militar).*mancuerna|arnold|hombros? sentad[oa](?!.*(barra|maquina|smith))/],
  ['birddog',/bird ?dog|perro de caza/],
  ['stretch',/estira|movilidad|stretch|mobility|foam|yoga/],
  ['legraise',/(elevacion(es)?|levantamientos?) de (piernas?|rodillas?)|leg raise|knee raise/],
  ['calf',/pantorrilla|gemelo|talon|calf|soleo/],
  ['crunch',/crunch|^(?!.*(plancha|plank)).*abdominal|sit.?up|oblicuo|russian|giro ruso|encogimientos? abd/],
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
export const defaultUnit=name=>['plank','sideplank','wallsit'].includes(matchFigure(name))||/isometric/.test(norm(name))?'secs':'reps';

const TAG=/<(?:path|circle)[^>]*\/>/g,STEPS=8,HOLD=2;
// Una vuelta completa: del extremo quieto al otro y de regreso, con una pausa breve en cada punta. Los que giran (spin) van a velocidad pareja.
function animated(f){
  const ease=Array.from({length:STEPS+1},(_,i)=>(1-Math.cos(Math.PI*i/STEPS))/2),rest=Array(HOLD).fill(0);
  const ks=f.spin?Array.from({length:17},(_,i)=>[0,i/16]):[...rest,...ease,...rest.map(()=>1),...ease.slice(0,-1).reverse()].map(k=>[k,0]);
  const frames=ks.map(([k,u])=>f.d(k,u).match(TAG)),dur=`${f.ms??3200}ms`;
  return frames[0].map((tag,i)=>{
    const kids=['d','cx','cy'].map(a=>{
      const v=frames.map(fr=>fr[i].match(new RegExp(` ${a}="([^"]*)"`))?.[1]);
      return v.some(x=>x!==v[0])?`<animate attributeName="${a}" dur="${dur}" repeatCount="indefinite" values="${v.join(';')}"/>`:'';
    }).join('');
    return kids?tag.replace(/\/>$/,`>${kids}</${tag.slice(1,tag.indexOf(' '))}>`):tag;
  }).join('');
}
export const figureSvg=(key,move=false)=>{const f=Object.hasOwn(FIGURES,key)?FIGURES[key]:FIGURES.generic;return `<svg class="fig" viewBox="0 0 160 120" role="img" aria-label="${f.label}"><path class="fl" d="M8 109H152"/>${move?animated(f):f.d(0,0)}</svg>`};
