# Genera icons/logo.svg y la portada animada de index.html.
# Uso: pip install fonttools brotli && python3 tools/logo.py knewave-latin-400-normal.woff2 (npm: @fontsource/knewave)
import random,math,re,sys,pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.misc.transform import Identity
F=TTFont(sys.argv[1]);gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def glyph(ch,cx,base,size,rot=0,sx=1):
    g=gs[cm[ord(ch)]];b=BoundsPen(gs);g.draw(b);x0,y0,x1,y1=b.bounds;k=size/U
    t=Identity.translate(cx,base).rotate(math.radians(rot)).scale(k*sx,-k).translate(-(x0+x1)/2,0)
    p=SVGPathPen(gs,ntos=f);g.draw(TransformPen(p,t));return p.getCommands()
# letra, centro x, línea base, tamaño, giro, ancho
L=[('1',62,150,178,-5,1.12),('p',208,146,158,-4,1.12),('a',290,150,158,3,1.12),('s',369,143,166,-5,1.16),('o',446,148,158,5,1.12)]
P=[glyph(*l) for l in L]
DX,DY=132,96
def tag(d,**a):return '<path d="%s"%s/>'%(d,''.join(' %s="%s"'%(k.replace('_','-'),v) for k,v in a.items()))
allp=' '.join(P);disc='M%d %da25 25 0 1 0 50 0a25 25 0 1 0-50 0Z'%(DX-25,DY)
every=allp+disc
o=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -20 528 256" role="img" aria-label="1•paso">']
o.append('<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="182"><stop offset="0" stop-color="#ffd83d"/><stop offset=".42" stop-color="#ff8a2b"/><stop offset=".8" stop-color="#e5242f"/><stop offset="1" stop-color="#b3122b"/></linearGradient>'
 '<radialGradient id="n"><stop offset="0" stop-color="#2f6fd6" stop-opacity=".75"/><stop offset=".55" stop-color="#2f6fd6" stop-opacity=".32"/><stop offset="1" stop-color="#2f6fd6" stop-opacity="0"/></radialGradient>'
 +''.join('<clipPath id="c%d"><path d="%s"/></clipPath>'%(i,p) for i,p in enumerate(P))+'</defs>')
# nube de aerosol
for x,y,rx,ry in [(100,118,112,92),(250,122,150,96),(418,112,104,94)]:o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="url(#n)"/>'%(x,y,rx,ry))
R=random.Random(7);dots=''
for _ in range(120):
    a=R.uniform(0,2*math.pi);k=R.uniform(.86,1.12);x=258+240*k*math.cos(a);y=116+104*k*math.sin(a);r=R.choice([.7,.9,1.2,1.6,2.3])
    if 3<x<517 and 3<y<229:dots+='M%s %sh0'%(f(x),f(y)) if r<1.5 else ''
    if r>=1.5 and 4<x<516 and 4<y<228:o.append('<circle cx="%s" cy="%s" r="%s" fill="%s"/>'%(f(x),f(y),r,R.choice(['#6fa3f2','#ffd83d','#ff6a5c'])))
o.append(tag(dots,stroke='#8fb8f7',stroke_width=1.8,stroke_linecap='round',fill='none'))
# chorreos
drips=[(170,184,217,5),(300,150,196,4.5),(378,146,206,5),(456,148,188,4)]
dr=lambda c,w:''.join('<path d="M%s %sV%s" stroke="%s" stroke-width="%s" stroke-linecap="round"/><circle cx="%s" cy="%s" r="%s" fill="%s"/>'%(x,a,b,c,ww+w,x,b,(ww+w)*.62,c) for x,a,b,ww in drips)
j=dict(stroke_linejoin='round')
ext=''.join('<use href="#a" x="%s" y="%s"/>'%(f(i*1.5),f(i*1.6)) for i in range(1,8))
o.append('<g fill="#fff6ea" stroke="#fff6ea" stroke-width="21" stroke-linejoin="round"><path id="w" d="%s"/><use href="#w" x="9" y="10"/></g>'%every)
o.append('<g>%s</g>'%dr('#fff6ea',9))
o.append('<g fill="#120c0e" stroke="#120c0e" stroke-width="11" stroke-linejoin="round"><path id="a" d="%s"/>%s</g>'%(every,ext))
o.append(dr('#120c0e',3)+dr('#d92b33',-1.5))
def letter(i):
    p=P[i];s=tag(p,fill='url(#g)',stroke='#120c0e',stroke_width=9,**j)+tag(p,fill='url(#g)')
    s+='<g clip-path="url(#c%d)">'%i
    s+='<use href="#l%d" x="-5" y="-6" fill="none" stroke="#fff" stroke-opacity=".0" />'%i if 0 else ''
    x=L[i][1]
    s+=''.join('<circle cx="%s" cy="%s" r="%s" fill="#ffe98a" fill-opacity=".55"/>'%(f(x+R.uniform(-38,38)),f(R.uniform(122,172)),f(R.uniform(2.5,7))) for _ in range(7))
    s+=tag(p,fill='none',stroke='#7d0b20',stroke_opacity='.55',stroke_width=9,transform='translate(-2.5 -3)') if 0 else ''
    s+=tag(p,fill='none',stroke='#fff',stroke_opacity='.92',stroke_width=5,transform='translate(3.4 4.2)',stroke_dasharray='44 13 9 210',stroke_linecap='round')
    return s+'</g>'
o.append(letter(0))
o.append('<g><circle cx="{x}" cy="{y}" r="25" fill="#2f6fd6" stroke="#120c0e" stroke-width="5"/><circle cx="{x}" cy="{y}" r="17" fill="none" stroke="#184a9c" stroke-width="3.5"/><circle cx="{x}" cy="{y}" r="7.5" fill="#fff6ea" stroke="#120c0e" stroke-width="3"/><path d="M{a} {b}a21 21 0 0 1 14-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>'.format(x=DX,y=DY,a=DX-20,b=DY-5))
for i in (4,2,3,1):o.append(letter(i))
# corona y destellos
o.append('<path d="M37 26l-4-20 12 9 9-14 8 14 13-8-5 20z" fill="#ffd83d" stroke="#120c0e" stroke-width="4.5" stroke-linejoin="round" transform="rotate(-7 54 16) translate(1 -13)"/>')
star=lambda x,y,r:'<path d="M%s %sq%s %s %s %sq%s %s %s %sq%s %s %s %sq%s %s %s %sz" fill="#fff"/>'%tuple(f(v) for v in (x,y-r,r*.12,r*.88,r,r,-r*.88,r*.12,-r,r,-r*.12,-r*.88,-r,-r,r*.88,-r*.12,r,-r))
o+= [star(476,52,15),star(244,66,9),star(24,120,8)]
o.append('</svg>')
ROOT=pathlib.Path(__file__).resolve().parent.parent
(ROOT/'icons/logo.svg').write_text(''.join(o))
# Portada: cada letra es una pieza (sombra blanca, volumen negro y cara) que entra por separado; ver "portada" en styles.css.
PIECES=P+[disc]
def cls(i):return 'class="k k%d"'%i
a=[o[0].replace('<svg ','<svg class="art" '),o[1].replace('id="','id="p').replace('url(#','url(#p')]
halo=[x for x in o if x.startswith('<ellipse')];spray=[x for x in o if (x.startswith('<circle') or 'fill="none"/>' in x[-14:]) and 'stroke-linejoin' not in x]
a.append('<g class="halo">'+''.join(halo)+'</g><g class="spray">'+''.join(spray)+'</g>')
a.append('<g fill="#fff6ea" stroke="#fff6ea" stroke-width="21" stroke-linejoin="round">'+''.join('<g %s><path id="pw%d" d="%s"/><use href="#pw%d" x="9" y="10"/></g>'%(cls(i),i,p,i) for i,p in enumerate(PIECES))+'</g>')
a.append('<g class="drip">'+dr('#fff6ea',9)+'</g>')
a.append('<g fill="#120c0e" stroke="#120c0e" stroke-width="11" stroke-linejoin="round">'+''.join('<g %s>%s</g>'%(cls(i),''.join('<use href="#pw%d" x="%s" y="%s"/>'%(i,f(j*1.5),f(j*1.6)) for j in range(8))) for i in range(len(PIECES)))+'</g>')
a.append('<g class="drip">'+dr('#120c0e',3)+dr('#d92b33',-1.5)+'</g>')
faces=o[o.index(next(x for x in o if x.startswith('<path') and 'url(#g)' in x)):]
order=[0,5,4,2,3,1]
for i,x in zip(order,faces[:6]):a.append('<g %s>%s</g>'%(cls(i),x))
a.append('<g class="crown">'+faces[6]+'</g>'+''.join('<g class="star">%s</g>'%x for x in faces[7:10])+'</svg>')
art=''.join(a).replace('url(#g)','url(#pg)').replace('url(#n)','url(#pn)').replace('url(#c','url(#pc').replace('url(#pp','url(#p')
page=ROOT/'index.html';h=page.read_text()
h=re.sub(r'<div id="cover">.*?</div>',lambda m:'<div id="cover">'+art+'</div>',h,flags=re.S)
page.write_text(h);print(len(art))
# Ícono de la app: el 1 con su corona y el disco. Después, node tools/icon.cjs lo pasa a PNG.
one=glyph('1',88,196,232,-5,1.16);X,Y,Q=176,140,38
cdisc='M%d %da%d %d 0 1 0 %d 0a%d %d 0 1 0-%d 0Z'%(X-Q,Y,Q,Q,2*Q,Q,Q,2*Q)
both=one+cdisc;R=random.Random(4)
ic=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="48" x2="0" y2="206"><stop offset="0" stop-color="#ffd83d"/><stop offset=".45" stop-color="#ff8a2b"/><stop offset=".85" stop-color="#e5242f"/><stop offset="1" stop-color="#b3122b"/></linearGradient><radialGradient id="b" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#3f86f5"/><stop offset=".55" stop-color="#2358b8"/><stop offset="1" stop-color="#151a33"/></radialGradient><clipPath id="c"><path d="%s"/></clipPath></defs><rect width="256" height="256" fill="url(#b)"/>'%one]
for _ in range(46):
    a=R.uniform(0,2*math.pi);k=R.uniform(.82,1.2);ic.append('<circle cx="%s" cy="%s" r="%s" fill="%s"/>'%(f(128+118*k*math.cos(a)),f(128+118*k*math.sin(a)),f(R.choice([1.5,2,3,4.5])),R.choice(['#8fb8f7','#ffd83d','#ff6a5c','#fff6ea'])))
ic.append('<g transform="translate(11 19) scale(.88)">')
ic.append('<g fill="#fff6ea" stroke="#fff6ea" stroke-width="26" stroke-linejoin="round"><path id="w" d="%s"/><use href="#w" x="9" y="10"/></g>'%both)
ic.append('<g fill="#120c0e" stroke="#120c0e" stroke-width="13" stroke-linejoin="round">%s</g>'%''.join('<use href="#w" x="%s" y="%s"/>'%(f(i*1.5),f(i*1.6)) for i in range(8)))
ic.append(tag(one,fill='url(#g)',stroke='#120c0e',stroke_width=10,**j)+tag(one,fill='url(#g)'))
ic.append('<g clip-path="url(#c)">'+tag(one,fill='none',stroke='#fff',stroke_opacity='.92',stroke_width=7,transform='translate(4.5 5.5)',stroke_dasharray='58 17 12 280',stroke_linecap='round')+'</g>')
ic.append('<circle cx="{x}" cy="{y}" r="38" fill="#d92b33" stroke="#120c0e" stroke-width="6"/><circle cx="{x}" cy="{y}" r="26" fill="none" stroke="#8f1720" stroke-width="5"/><circle cx="{x}" cy="{y}" r="11" fill="#fff6ea" stroke="#120c0e" stroke-width="4.5"/><path d="M{a} {b}a31 31 0 0 1 21-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'.format(x=X,y=Y,a=X-31,b=Y-7))
ic.append('<g transform="translate(98 22) rotate(-7) scale(1.45)"><path d="M-17 20l-4-20 12 9 9-14 8 14 13-8-5 20z" fill="#ffd83d" stroke="#120c0e" stroke-width="4.5" stroke-linejoin="round"/></g></g></svg>')
(ROOT/'tools/icon.svg').write_text(''.join(ic))
