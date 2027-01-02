# armar.py ancho: junta los cuadros en animaciones webp y portadas
from PIL import Image
import sys,os,glob
R=os.path.dirname(os.path.abspath(__file__))+'/';W=int(sys.argv[1]);H=W*2//3;os.makedirs(R+'anim',exist_ok=True)
for d in sorted(glob.glob(R+'cuadros/*/listo')):
    d=os.path.dirname(d);k=os.path.basename(d);fs=sorted(glob.glob(d+'/*.png'));f=[Image.open(x).convert('RGB').resize((W,H),Image.LANCZOS) for x in fs];n=len(f);t=round(1260/n)
    if k in('bike','cardio'):sq=list(range(n));du=[t]*n
    else:sq=list(range(n))+list(range(n-2,0,-1));du=[t]*len(sq);du[0]=260;du[n-1]=320
    f[sq[0]].save(R+f'anim/{k}.webp',save_all=True,append_images=[f[i] for i in sq[1:]],duration=du,loop=0,quality=62,method=4)
    p=f[n//2 if k=='bench' else n-1];p.crop(((W-H)//2,0,(W+H)//2,H)).resize((240,240),Image.LANCZOS).save(R+f'anim/{k}-p.webp',quality=72,method=6);print(k,os.path.getsize(R+f'anim/{k}.webp')//1000,'KB')
