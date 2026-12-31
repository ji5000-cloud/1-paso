// Ilustraciones propias: una pose articulada por tipo de ejercicio. Lienzo 160 × 120, piso en y=108.
import {norm} from './core.js';
const P=a=>a.map(p=>p.join(' ')).join('L');
const line=(c,...a)=>`<path class="${c}" d="M${P(a)}"/>`;
const plate=(x,y,r=16)=>`<circle class="pl" cx="${x}" cy="${y}" r="${r}"/><circle class="ph" cx="${x}" cy="${y}" r="${r*.32}"/>`;
const db=(x,y,v)=>v?line('eq',[x,y-9],[x,y+9])+line('dw',[x-4,y-9],[x+4,y-9])+line('dw',[x-4,y+9],[x+4,y+9]):line('eq',[x-9,y],[x+9,y])+line('dw',[x-9,y-4],[x-9,y+4])+line('dw',[x+9,y-4],[x+9,y+4]);
const bar=(a,b,y)=>line('eq',[a,y],[b,y])+line('disc',[a+6,y-13],[a+6,y+13])+line('disc',[b-6,y-13],[b-6,y+13]);
const bench=(a,b,y)=>line('pad',[a,y],[b,y])+line('fr',[a+8,y+4],[a+8,107])+line('fr',[b-8,y+4],[b-8,107]);
const roll=(x,y)=>`<circle class="pad2" cx="${x}" cy="${y}" r="6"/>`;
// s: vista lateral. h cabeza, t torso, a brazo, l piernas; hot = partes que trabajan.
const side=({h,t,a,l,hot='',back='',front=''})=>{
  const k=x=>hot.includes(x)?'b hot':'b';
  return back+l.map(q=>line(k('l'),t[1],...q)).join('')+line(k('t')+' to',...t)+`<circle class="hd" cx="${h[0]}" cy="${h[1]}" r="9"/>`+front+(a?line(k('a')+' ar',t[0],...a):'');
};
const frontV=({a,hot='a',back='',over='',dy=0,legs})=>{
  const m=p=>[160-p[0],p[1]],k=x=>hot.includes(x)?'b hot':'b',y=dy;
  const L=legs??[[70,90+y],[68,106]];
  return back+line('b',[75,76+y],...L)+line('b',[85,76+y],...L.map(m))+line(k('t')+' to2',[80,54+y],[80,74+y])+`<circle class="hd" cx="80" cy="${31+y}" r="9"/>`+line(k('a')+' ar',[69,50+y],...a)+line(k('a')+' ar',[91,50+y],...a.map(m))+over;
};
const stand={h:[78,26],t:[[76,44],[76,72]],l:[[[78,89],[76,106]]]};
const col=(x,y,to)=>line('fr',[x,107],[x,y])+line('cb',[x,y],to);
export const FIGURES={
  bench:{label:'Press de banca',d:side({h:[30,68],t:[[46,72],[90,73]],a:[[54,52],[52,30]],l:[[[116,72],[118,106]]],hot:'at',back:bench(24,104,84),front:plate(52,28)})},
  incline:{label:'Press inclinado',d:side({h:[38,38],t:[[50,53],[84,80]],a:[[68,42],[70,20]],l:[[[112,80],[114,106]]],hot:'at',back:line('pad',[36,56],[78,92],[102,92])+line('fr',[78,96],[78,107]),front:plate(70,20)})},
  ohp:{label:'Press de hombros',d:frontV({a:[[55,40],[56,16]],back:bar(24,136,16)})},
  dip:{label:'Fondos',d:side({h:[84,26],t:[[80,44],[80,74]],a:[[60,50],[76,64]],l:[[[92,90],[74,100]]],hot:'at',back:line('fr',[44,107],[44,66])+line('fr',[118,107],[118,66])+line('eq',[38,66],[124,66])})},
  pushup:{label:'Flexiones',d:side({h:[30,56],t:[[46,64],[86,78]],a:[[58,82],[46,104]],l:[[[108,89],[130,103]]],hot:'at'})},
  fly:{label:'Aperturas',d:frontV({a:[[48,54],[30,38]],hot:'at',over:db(30,36)+db(130,36)})},
  pullup:{label:'Dominadas',d:frontV({a:[[52,36],[56,14]],hot:'at',legs:[[72,92],[76,106]],back:line('eq',[22,14],[138,14])+line('fr',[22,14],[22,107])+line('fr',[138,14],[138,107])})},
  pulldown:{label:'Jalón al pecho',d:side({h:[62,38],t:[[62,56],[62,84]],a:[[80,48],[84,24]],l:[[[92,84],[92,106]]],hot:'at',back:col(132,6,[84,6])+line('cb',[84,6],[84,22])+line('pad',[46,92],[78,92])+line('fr',[62,96],[62,107])+line('pad',[84,75],[98,75]),front:line('eq',[72,20],[84,23],[96,20])})},
  row:{label:'Remo inclinado',d:side({h:[108,40],t:[[94,50],[58,64]],a:[[74,54],[86,74]],l:[[[70,84],[64,106]]],hot:'at',front:plate(86,76)})},
  cablerow:{label:'Remo en polea',d:side({h:[48,34],t:[[48,52],[48,82]],a:[[56,72],[78,62]],l:[[[80,72],[106,88]]],hot:'at',back:col(136,62,[78,62])+line('pad',[30,92],[72,92])+line('fr',[50,96],[50,107])+line('fr',[108,78],[114,98])})},
  facepull:{label:'Face pull',d:side({...stand,h:[70,26],t:[[68,46],[70,72]],a:[[50,38],[74,34]],hot:'a',back:col(132,34,[76,34])})},
  shrug:{label:'Encogimientos',d:frontV({a:[[62,64],[60,80]],over:bar(24,136,80),back:line('ar2',[56,44],[56,28])+line('ar2',[104,44],[104,28])})},
  lateral:{label:'Elevaciones',d:frontV({a:[[48,48],[28,46]],over:db(28,46)+db(132,46)})},
  curl:{label:'Curl de bíceps',d:side({...stand,a:[[78,64],[98,52]],hot:'a',front:db(101,50,1)})},
  pushdown:{label:'Tríceps en polea',d:side({...stand,a:[[74,64],[93,76]],hot:'a',back:col(132,8,[98,8])+line('cb',[98,8],[94,76]),front:line('eq',[86,78],[102,76])})},
  skull:{label:'Press francés',d:side({h:[34,68],t:[[50,72],[92,73]],a:[[46,46],[24,42]],l:[[[116,72],[118,106]]],hot:'a',back:bench(26,104,84),front:plate(22,42,12)})},
  squat:{label:'Sentadilla',d:side({h:[88,30],t:[[80,46],[60,78]],a:[[90,60],[80,46]],l:[[[100,78],[84,106]]],hot:'l',back:plate(74,44)})},
  legpress:{label:'Prensa',d:side({h:[24,46],t:[[32,62],[54,86]],a:[[44,78],[58,82]],l:[[[72,56],[100,50]]],hot:'l',back:line('pad',[18,64],[48,96],[66,96])+line('fr',[48,100],[48,107])+line('fr',[66,102],[136,34])+line('disc',[96,34],[114,58])+plate(122,44,13)})},
  lunge:{label:'Zancadas',d:side({h:[76,20],t:[[76,38],[76,66]],a:[[72,54],[76,72]],l:[[[62,92],[36,104]],[[102,76],[102,106]]],hot:'l',front:db(76,76)})},
  legext:{label:'Extensión de piernas',d:side({h:[48,26],t:[[48,44],[56,74]],a:[[54,62],[64,74]],l:[[[88,74],[116,58]]],hot:'l',back:line('pad',[36,40],[46,84],[82,84])+line('fr',[62,88],[62,107])+roll(120,50)})},
  legcurl:{label:'Curl femoral',d:side({h:[28,64],t:[[44,70],[82,71]],a:[[42,88],[54,92]],l:[[[112,72],[122,46]]],hot:'l',back:bench(30,106,82)+roll(130,46)})},
  deadlift:{label:'Peso muerto',d:side({h:[100,32],t:[[88,46],[62,70]],a:[[88,68],[88,88]],l:[[[82,84],[74,106]]],hot:'tl',front:plate(88,92,15)})},
  rdl:{label:'Peso muerto rumano',d:side({h:[110,46],t:[[95,52],[58,58]],a:[[94,68],[92,82]],l:[[[68,82],[66,106]]],hot:'l',front:plate(92,84,15)})},
  hipthrust:{label:'Empuje de cadera',d:side({h:[28,52],t:[[42,62],[80,62]],a:[[58,54],[78,48]],l:[[[110,64],[108,106]]],hot:'tl',back:line('pad',[24,74],[52,74])+line('fr',[30,78],[30,107])+line('fr',[46,78],[46,107]),front:plate(80,44,14)})},
  calf:{label:'Pantorrillas',d:side({h:[78,20],t:[[76,38],[76,64]],a:[[72,52],[78,66]],l:[[[78,80],[74,94],[84,100]]],hot:'l',back:line('pad',[82,105],[112,105])+line('ar2',[52,98],[52,78]),front:db(79,68)})},
  crunch:{label:'Abdominales',d:side({h:[40,70],t:[[52,82],[80,100]],a:[[60,66],[46,66]],l:[[[102,74],[118,104]]],hot:'t',back:line('ar2',[24,84],[32,60])})},
  plank:{label:'Plancha',d:side({h:[30,68],t:[[46,76],[86,82]],a:[[46,103],[28,104]],l:[[[108,91],[130,103]]],hot:'t'})},
  legraise:{label:'Elevación de piernas',d:side({h:[62,34],t:[[70,48],[72,78]],a:[[70,30],[70,12]],l:[[[100,76],[126,70]]],hot:'t',back:line('eq',[34,12],[126,12])+line('fr',[34,12],[34,107])})},
  cardio:{label:'Cardio',d:side({h:[88,20],t:[[82,38],[74,66]],a:[[64,48],[56,38]],l:[[[60,86],[38,84]],[[98,76],[92,100]]],hot:'l',back:line('fr',[30,104],[118,104],[132,44],[122,44])})},
  generic:{label:'Otro ejercicio',d:frontV({a:[[58,64],[56,80]],over:db(56,82)+db(104,82)})},
};
const RULES=[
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
  ['lateral',/lateral(?!.*(pierna|cadera|tronco))|elevacion(es)? frontal|front raise|pajaro|rear delt|deltoide/],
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
export const figureSvg=key=>{const f=FIGURES[key]??FIGURES.generic;return `<svg class="fig" viewBox="0 0 160 120" role="img" aria-label="${f.label}"><path class="fl" d="M8 109H152"/>${f.d}</svg>`};
