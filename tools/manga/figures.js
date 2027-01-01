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

const smooth=(c,p,open)=>{const n=p.length,g=i=>p[open?Math.max(0,Math.min(n-1,i)):(i+n)%n],q=([x,y])=>`${r1(x)} ${r1(y)}`;let d='M'+q(p[0]);
  for(let i=0;i<(open?n-1:n);i++){const a=g(i-1),b=g(i),e=g(i+1),h=g(i+2);d+=`C${q([b[0]+(e[0]-a[0])/6,b[1]+(e[1]-a[1])/6])} ${q([e[0]-(h[0]-b[0])/6,e[1]-(h[1]-b[1])/6])} ${q(e)}`}
  return `<path class="${c}" d="${d}${open?'':'Z'}"/>`};
const poly=(c,p)=>`<path class="${c}" d="M${P(p)}Z"/>`;
// contorno de un hueso: anchos hacia el frente (fr) y hacia atrás (ba)
const shape=(c,a,b,f,fr,ba)=>smooth(c,[...fr.map(([t,w])=>at(a,b,t,w*f)),...[...ba].reverse().map(([t,w])=>at(a,b,t,-w*f))]);
const ink=(a,b,f,...p)=>smooth('in',p.map(([t,w])=>at(a,b,t,w*f)),true);
const Z=z=>z?'s2':'s1';
const foot=(z,ank,tip,f)=>shape(Z(z),ank,tip,f,[[-.3,1.6],[-.05,3.2],[.45,2.6],[.95,1.2],[1.12,-.2]],[[-.42,.6],[-.3,2.5],[.3,2],[.8,2.3],[1.08,1.7]])+(z?'':ink(ank,tip,f,[.86,.9],[.94,-.6])+ink(ank,tip,f,[.72,1.4],[.8,0]));
const leg=(z,hip,[knee,ft,toe],m,f)=>{
  const ank=toe?ft:at(knee,ft,.93),tip=toe??(([x,y])=>[ank[0]+y*f*9,ank[1]-x*f*9])(unit(knee,ft)),on=n=>!z&&m.includes(n),c=z?'p2':'p1';
  return foot(z,ank,tip,f)
    +shape(c,knee,ank,f,[[-.12,5],[.1,6.2],[.35,5.2],[.62,4.6],[.84,4.4],[.93,3]],[[-.12,5.4],[.12,6.4],[.36,7.4],[.62,6],[.84,4.8],[.93,3]])
    +shape(c,hip,knee,f,[[-.1,6.5],[.12,8.4],[.4,8.6],[.7,7.2],[.95,6.2],[1.1,4]],[[-.1,7.5],[.15,9.2],[.42,8.4],[.7,7],[.95,5.8],[1.1,4.4]])
    +(z?'':ink(hip,knee,f,[.02,7.6],[.06,4.6],[.2,3.4]).replace('"in"','"fo"'))+(z?'':['.55,7 .62,3.4 .74,1','.8,-5.6 .86,-2 .96,.6','.2,-7.8 .3,-4 .34,-1'].map(x=>smooth('fo',x.split(' ').map(y=>{const [t,w]=y.split(',').map(Number);return at(hip,knee,t,w*f)}),true)).join('')
      +['.2,5 .3,2 .34,-1','.6,-5 .68,-2 .7,1','.8,4 .84,0 .82,-4'].map(x=>smooth('fo',x.split(' ').map(y=>{const [t,w]=y.split(',').map(Number);return at(knee,ank,t,w*f)}),true)).join(''))
    +(on('cuadriceps')?cap('hl',at(hip,knee,.24,4*f),at(hip,knee,.84,3*f),3.4,2.6):'')+(on('femoral')?cap('hl',at(hip,knee,.3,-4.4*f),at(hip,knee,.84,-3*f),3.2,2.4):'')+(on('gemelo')?cap('hl',at(knee,ank,.14,-3.6*f),at(knee,ank,.56,-2.8*f),3,2):'');
};
const arm=(z,sh,[el,ha],m,f)=>{
  const on=n=>!z&&m.includes(n),c=Z(z),[x,y]=unit(el,ha);
  return shape(c,el,ha,f,[[-.06,2.8],[.14,4.2],[.34,4.3],[.66,3],[.94,2.1]],[[-.08,2.6],[.14,3.9],[.36,3.7],[.66,2.7],[.94,2]])
    +shape(c,sh,el,f,[[-.05,4],[.25,4.8],[.5,5.4],[.76,4.4],[1,3]],[[-.05,5],[.28,5.6],[.5,5.2],[.78,3.9],[1.04,3]])
    +(z?'':shape('sd',sh,el,f,[[.1,-1.4],[.5,-1.6],[.96,-.8]],[[.1,4.6],[.3,5],[.5,4.6],[.78,3.3],[.98,2.4]])+shape('sd',el,ha,f,[[.04,-.8],[.5,-.8],[.9,-.6]],[[.06,2.8],[.2,3.3],[.5,2.7],[.9,1.5]]))
    +(on('biceps')?shape('hl',sh,el,f,[[.38,3.6],[.55,4.6],[.74,3.8],[.9,2.4]],[[.38,-.6],[.55,-.4],[.74,-.4],[.9,-.6]]):'')+(on('triceps')?shape('hl',sh,el,f,[[.26,-1],[.5,-.8],[.86,-.8]],[[.26,4.8],[.5,4.6],[.72,3.7],[.9,2.6]]):'')
    +shape(c,sh,el,f,[[-.3,2],[-.16,5],[.1,6.4],[.32,5.6],[.5,2]],[[-.3,2],[-.14,5.4],[.12,6.6],[.34,5.4],[.52,1.4]])+(on('hombro')?smooth('hl',[[-5.6,-1],[-3.6,-4.6],[0,-5.6],[3.8,-4.2],[5.2,0],[3.4,4.8],[0,6.4],[-3.6,4.4]].map(([X,Y])=>add(at(sh,el,.08),X,Y))):'')
    +(z?'':ink(sh,el,f,[.52,.6],[.72,-.2],[.94,.4])+ink(el,ha,f,[.12,1.6],[.36,.8],[.62,1]))
    +smooth(c,[[-1.5,-2],[1,-3.1],[4.2,-2.9],[5.4,-.4],[4.6,2.4],[1.4,3],[-1.5,2]].map(([u,v])=>[ha[0]+x*u+y*v*f,ha[1]+y*u-x*v*f]))+(z?'':[-1.1,.5].map(v=>smooth('in',[[2.6,v],[4.8,v+.1]].map(([u,w])=>[ha[0]+x*u+y*w*f,ha[1]+y*u-x*w*f]),true)).join(''));
};
const trunk=(a,b,m,f)=>{
  const I=(...p)=>ink(a,b,f,...p),on=n=>m.includes(n);
  return shape('s1',a,b,f,[[-.16,2.6],[-.04,6],[.14,9],[.3,9.8],[.42,7.8],[.56,6.6],[.74,6],[.92,6.2],[1,5]],[[-.16,4.4],[-.02,7],[.16,8.8],[.34,8.6],[.56,6.4],[.76,5.6],[.94,6.8],[1,6]])
    +shape('sd',a,b,f,[[.02,-3],[.34,-3.2],[.6,-2.4],[.9,-2]],[[.02,6],[.18,7.8],[.36,7.6],[.56,5.6],[.76,4.8],[.9,5.4]])
    +(on('pecho')?shape('hl',a,b,f,[[.06,7],[.2,8.9],[.32,8.6],[.4,6.4]],[[.08,-2],[.22,-.6],[.36,-2]]):'')+(on('abdomen')?shape('hl',a,b,f,[[.46,6],[.62,5.8],[.9,5.4]],[[.46,-1.6],[.66,-1.4],[.9,-1.6]]):'')
    +(on('espalda')?shape('hl',a,b,f,[[.08,-2.6],[.34,-2],[.62,-2.6]],[[.08,6.4],[.26,7.8],[.44,7],[.66,4.8]]):'')+(on('lumbar')?shape('hl',a,b,f,[[.56,-1.6],[.9,-1.6]],[[.56,5.2],[.76,4.6],[.92,5.4]]):'')
    +I([.41,8.2],[.42,4.6],[.34,1],[.2,-.6])+I([.5,2],[.7,1.6],[.92,2.2])+I([.54,6.4],[.56,4],[.54,2])+I([.66,6],[.68,3.8],[.66,1.8])+I([.78,5.8],[.8,3.6],[.78,1.9])+I([.46,1],[.5,-.8])+I([.54,.8],[.58,-1])+I([.24,-4],[.44,-3.6],[.66,-4.2]);
};
const HAIR=[[6.4,-3.4],[7.9,-8.8],[3.9,-7.9],[4.4,-13],[.2,-9.6],[-2.8,-13.6],[-4,-9],[-9.4,-11.2],[-7.6,-5.8],[-12,-4.4],[-8,-1.8],[-10,2.4],[-5.8,1.2],[-4.9,4],[-2.7,.2],[-1.6,-3.2],[.8,-1.9],[2,-4.6],[4.2,-1.9],[4.6,-4.6]];
const skull=(h,base,f)=>{const [x,y]=unit(h,base),F=[y*f,-x*f],p=([a,b])=>[h[0]+F[0]*a+x*b,h[1]+F[1]*a+y*b];
  return shape('s1',p([-1,2]),mix(h,base,.86),f,[[0,3.4],[.6,3.2],[1.1,4.6]],[[0,4],[.6,4.4],[1.1,6.4]])
    +smooth('s1',[[4.8,-4.6],[5.7,-1.2],[7.2,1.3],[6.2,2.4],[6.2,4],[5,6.8],[2.6,6.9],[-.8,5],[-2.2,2.2],[-6,0],[-5,-6],[0,-8]].map(p))
    +poly('s1',[[-2.5,-.8],[-.9,-.9],[-.9,1.7],[-2.1,2.3]].map(p))+poly('hr',HAIR.map(p))+line('br',p([2.3,-1.3]),p([5.5,-.3]))+line('ey',p([3.3,.5]),p([5.1,.8]))+line('in',p([4.5,4.4]),p([6,4.1]))};
// s: vista lateral. h cabeza, t torso, a brazo, l piernas; m = músculos que trabajan; f = -1 si el frente mira al otro lado. e: a dónde llega cada parte.
const side=(s,e={})=>(k,u)=>{
  const m=s.m??[],f=s.f??1,h=e.head?e.head(k,u):mix(s.h,e.h??s.h,k),t=e.torso?e.torso(k,u):mix(s.t,e.t??s.t,k);
  const a=e.arm?e.arm(k,u):limb(s.t[0],s.a,t[0],mix(s.a[1],e.hand??s.a[1],k));
  const l=e.legs?e.legs(k,u):s.l.map(q=>limb(s.t[1],q,t[1],q[1]));
  const q={h,t,a,l,hand:a[1],k,u},off=([x,y])=>[x+4,y-1.5],far=l.length>1?l[0]:l[0].map(off),a2=e.arm2?e.arm2(k,u):s.solo?null:a.map(off);
  const body=trunk(...t,m,f);
  return part(s.back,q)+(a2?arm('2',e.arm2?t[0]:off(t[0]),a2,m,f):'')+leg('2',l.length>1?t[1]:off(t[1]),far,m,f)+part(s.mid,q)+body+leg('',t[1],l.at(-1),m,f)+skull(h,t[0],f)+part(s.front,q)+arm('',t[0],a,m,f)+part(s.over,q);
};
const flip=p=>[160-p[0],p[1]];
const front=(s,e={})=>(k,u)=>{
  const m=s.m??[],y=e.dyOf?e.dyOf(k,u):mix(s.dy??0,e.dy??s.dy??0,k),sh=mix(50,e.sh??50,k)+y,on=n=>m.includes(n);
  const a=e.arm?e.arm(k,u):limb([68,50+(s.dy??0)],s.a,[68,sh],mix(s.a[1],e.hand??s.a[1],k));
  const L=e.legs?e.legs(k,u):s.legs?s.legs(y):[[72,91+y],[69,106]],q={a,hand:a[1],k,u,y},S=[67,sh+.5],hip=[74,77+y],both=g=>g(x=>x,1)+g(flip,-1);
  const legs=both((F,f)=>{const [kn,fo]=L.map(F),h=F(hip),an=at(kn,fo,.92),o=-f;return smooth('s1',[[-3,-3],[2.6,-3],[3,1],[2.4,3.4],[-5,3.4],[-6,1.6]].map(([X,Y])=>[an[0]+X*f,an[1]+Y]))
    +shape('p1',kn,an,o,[[-.12,5],[.14,6.4],[.4,6],[.74,4.8],[.95,3.4]],[[-.12,5],[.14,5.6],[.4,5.4],[.74,4.6],[.95,3.4]])+shape('p1',h,kn,o,[[-.1,6],[.2,8.4],[.55,7.6],[.95,5.8],[1.1,3.6]],[[-.1,6],[.2,6.6],[.55,6.6],[.95,5.4],[1.1,3.6]])
    +ink(h,kn,o,[.5,6],[.66,2],[.72,-1]).replace('"in"','"fo"')+ink(kn,an,o,[.3,-4],[.42,0],[.4,3]).replace('"in"','"fo"')+(on('cuadriceps')?cap('hl',at(h,kn,.3),at(h,kn,.84),4,3):'')+(on('gemelo')?cap('hl',at(kn,an,.16,2*o),at(kn,an,.56,1.4*o),3,2):'')});
  const pt=p=>p.map(([X,Y])=>[X,Y+y]),H=[[76,41],[74,45],[66,47.5],[64.5,53],[67.5,60],[70,68],[71,76],[72,80]],ln=(...p)=>both(F=>smooth('in',pt(p).map(F),true));
  const body=smooth('s1',pt([...H,...[...H].reverse().map(flip)]))+both((F,f)=>f>0?'':smooth('sd',pt([[66.5,50],[70.5,58],[73,67],[74,77],[71,76],[69.6,67],[67.2,60],[65.4,53]]).map(F)))
    +both(F=>(on('pecho')?smooth('hl',pt([[79.2,50],[72,48.6],[67.6,52],[69.6,57],[75,59],[79.2,57.6]]).map(F)):'')+(on('espalda')?smooth('hl',pt([[67.6,55],[70.6,59],[72.6,68],[70.6,67],[68.4,61]]).map(F)):'')+(on('trapecio')?smooth('hl',pt([[76,42.4],[76,47],[68,48]]).map(F)):''))+(on('abdomen')?smooth('hl',pt([[75.4,61],[84.6,61],[84.4,70],[82.4,77],[77.6,77],[75.6,70]])):'')
    +smooth('in',pt([[80,48],[80,58]]),true)+ln([79.4,58.4],[74.6,59.6],[69.6,57.4])+smooth('in',pt([[80,60],[80,77]]),true)+ln([79,64],[75.2,63.6])+ln([79,68.6],[75.4,68.2])+ln([79,73],[76,72.8])+ln([75,61],[74.4,69],[76.6,77])+ln([70,61.6],[73,62.6])+ln([70.6,65],[73.2,65.6])+ln([78.4,47.6],[72,46.8]);
  const HF=[[74,33],[71,27.5],[69.5,30],[69,24],[66,23],[70,20.6],[68.5,15.5],[73.4,17.6],[75,12.4],[78.4,16],[81.5,11.4],[83.4,16],[88,13.4],[87.4,18.6],[92.4,18.4],[89.4,22.6],[93,26],[89.8,26.8],[90,31],[87,28.5],[86,33],[84.6,26.4],[82,29.4],[80,25.4],[77.4,29],[75.6,26]];
  const head=smooth('s1',pt([[76.6,37],[76.4,43],[83.6,43],[83.4,37]]))+smooth('s1',pt([[73.4,26],[73.6,33],[76,37.4],[80,40.4],[84,37.4],[86.4,33],[86.6,26],[80,20]]))+poly('hr',pt(HF))+both(F=>line('br',...pt([[74.8,29.6],[78.6,31.2]]).map(F))+line('ey',...pt([[75.4,31.8],[78,32.5]]).map(F)))+line('in',...pt([[80,33],[79.4,35]]))+line('in',...pt([[78.2,37.4],[81.8,37.4]]));
  const arms=both((F,f)=>arm('',F(S),a.map(F),m,-f));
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
  legraise:{label:'Elevación de piernas',d:side({h:[62,34],t:[[70,48],[72,78]],a:[[70,30],[70,12]],l:[[[100,76],[126,70]]],m:['abdomen'],back:line('eq',[34,12],[126,12])+line('fr',[34,12],[34,107])},{legs:k=>{const knee=turn([95,76],[72,78],58*k);return [[knee,turn(add(knee,24,-5),knee,128*k)]]}})},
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
  ['chestpress',/press.*pecho.*maquina|press.*inclinad.*maquina|chest press/],['dbpress',/(hombro|militar).*mancuerna|arnold/],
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
export const figureSvg=(key,move=false)=>{const f=Object.hasOwn(FIGURES,key)?FIGURES[key]:FIGURES.generic;return `<svg class="fig" viewBox="0 -11 160 125" role="img" aria-label="${f.label}"><path class="fl" d="M8 109H152"/>${move?animated(f):f.d(0,0)}</svg>`};
