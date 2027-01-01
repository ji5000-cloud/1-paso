from PIL import Image,ImageDraw,ImageFont
import glob
S='/tmp/claude-0/s/311770458818/scratchpad/tresd/';F=lambda n,z:ImageFont.truetype(f'/usr/share/fonts/truetype/liberation/LiberationSans-{n}.ttf',z)
T=[('pulldown','Jalón al pecho','Espalda y bíceps',['Lleva los codos hacia las costillas.','Baja la barra hasta el pecho alto.'],'No te cuelgues hacia atrás.'),('legext','Extensión de piernas','Cuádriceps',['Espalda pegada al respaldo.','Sube sin tirones y baja lento.'],'No despegues la cadera del asiento.'),('legpress','Prensa de piernas','Cuádriceps y glúteos',['Pies al ancho de los hombros.','Baja lento hasta donde estés cómodo.'],'No bloquees las rodillas al estirar.'),('chestpress','Press de pecho','Pecho y tríceps',['Manos a la altura del pecho.','Empuja parejo y vuelve lento.'],'No levantes los hombros.'),('squat','Sentadilla','Cuádriceps y glúteos',['Espalda firme y pecho arriba.','Baja como si te sentaras en una silla.'],'No despegues los talones.'),('curl','Curl de bíceps','Bíceps',['Codos pegados al cuerpo.','Sube sin impulso y baja lento.'],'No eches la espalda hacia atrás.')]
def frame(i):
    o=Image.new('RGB',(820,1606),(18,12,14));d=ImageDraw.Draw(o)
    for n,(e,t,mus,ok,no) in enumerate(T):
        x,y=8+(n%2)*406,8+(n//2)*532;d.rounded_rectangle((x,y,x+398,y+522),16,fill=(36,26,29));im=Image.open(f'{S}out5/{e}/{i:02d}.png').convert('RGB').resize((398,398));m=Image.new('L',(398,398),0);ImageDraw.Draw(m).rounded_rectangle((0,0,397,420),16,fill=255);o.paste(im,(x,y),m)
        d.text((x+14,y+404),t,font=F('Bold',22),fill=(255,216,61))
        d.ellipse((x+15,y+436,x+25,y+446),fill=(255,60,45));d.text((x+34,y+431),'Trabaja: '+mus,font=F('Bold',15),fill=(255,140,120))
        for j,(s,c,l) in enumerate([('+',(90,200,120),ok[0]),('+',(90,200,120),ok[1]),('x',(255,110,100),no)]):
            yy=y+454+j*21
            if s=='+':d.line((x+15,yy+8,x+19,yy+12,x+27,yy+4),fill=c,width=3)
            else:d.line((x+16,yy+4,x+25,yy+13),fill=c,width=3);d.line((x+25,yy+4,x+16,yy+13),fill=c,width=3)
            d.text((x+34,yy),l,font=F('Regular',15),fill=(247,240,234))
    return o
fs=[frame(i) for i in range(12)];sq=[0,0]+list(range(12))+[11,11]+list(range(10,0,-1));pal=Image.new('RGB',(820,3212));pal.paste(fs[0],(0,0));pal.paste(fs[11],(0,1606));pal=pal.quantize(256)
g=[fs[i].quantize(256,palette=pal,dither=Image.Dither.FLOYDSTEINBERG) for i in sq];g[0].save(S+'../muestra-maquinas.gif',save_all=True,append_images=g[1:],duration=90,loop=0);fs[8].save(S+'r5.png')
import os;print(os.path.getsize(S+'../muestra-maquinas.gif')//1000,'KB')
