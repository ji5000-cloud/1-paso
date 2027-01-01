from PIL import Image,ImageDraw,ImageFont
import glob
S='/tmp/claude-0/s/311770458818/scratchpad/tresd/';F=lambda n,z:ImageFont.truetype(f'/usr/share/fonts/truetype/liberation/LiberationSans-{n}.ttf',z)
T=[('squat','Sentadilla',['Espalda firme y pecho arriba.','Baja como si te sentaras en una silla.'],'No despegues los talones.'),('pushup','Flexiones',['Cuerpo recto, de cabeza a talones.','Baja hasta que el pecho casi toque el piso.'],'No dejes caer la cadera.'),('curl','Curl de bíceps',['Codos pegados al cuerpo.','Sube sin impulso y baja lento.'],'No eches la espalda hacia atrás.'),('lunge','Zancadas',['Da un paso largo.','Baja recto, con el peso adelante.'],'No inclines el tronco.')]
def frame(i):
    o=Image.new('RGB',(820,1030),(18,12,14));d=ImageDraw.Draw(o)
    for n,(e,t,ok,no) in enumerate(T):
        x,y=8+(n%2)*406,8+(n//2)*510;d.rounded_rectangle((x,y,x+398,y+500),16,fill=(36,26,29));im=Image.open(f'{S}out/{e}/{i:02d}.png').convert('RGB').resize((398,398));m=Image.new('L',(398,398),0);ImageDraw.Draw(m).rounded_rectangle((0,0,397,420),16,fill=255);o.paste(im,(x,y),m)
        d.text((x+14,y+404),t,font=F('Bold',22),fill=(255,216,61))
        for j,(s,c,l) in enumerate([('+',(90,200,120),ok[0]),('+',(90,200,120),ok[1]),('x',(255,110,100),no)]):
            yy=y+433+j*21
            if s=='+':d.line((x+15,yy+8,x+19,yy+12,x+27,yy+4),fill=c,width=3)
            else:d.line((x+16,yy+4,x+25,yy+13),fill=c,width=3);d.line((x+25,yy+4,x+16,yy+13),fill=c,width=3)
            d.text((x+34,yy),l,font=F('Regular',15),fill=(247,240,234))
    return o
fs=[frame(i) for i in range(12)];sq=[0,0]+list(range(12))+[11,11]+list(range(10,0,-1));pal=Image.new('RGB',(820,2060));pal.paste(fs[0],(0,0));pal.paste(fs[11],(0,1030));pal=pal.quantize(256)
g=[fs[i].quantize(256,palette=pal,dither=Image.Dither.FLOYDSTEINBERG) for i in sq];g[0].save(S+'../muestra-realista.gif',save_all=True,append_images=g[1:],duration=95,loop=0);fs[6].save(S+'r.png')
import os;print(os.path.getsize(S+'../muestra-realista.gif')//1000,'KB')
