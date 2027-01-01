# webp.py claves…: arma las animaciones y portadas de la app
from PIL import Image
import sys,os,glob
S='/tmp/claude-0/s/311770458818/scratchpad/tresd/';D='/home/user/1-paso/anim/';os.makedirs(D,exist_ok=True)
for k in sys.argv[1:]:
    f=[Image.open(x).convert('RGB') for x in sorted(glob.glob(S+f'outp/{k}/*.png'))]
    if len(f)<18:print('falta',k,len(f));continue
    n=len(f);sq=list(range(n))+list(range(n-2,0,-1));du=[70]*len(sq);du[0]=260;du[n-1]=320
    if k=='bike':sq=list(range(n));du=[65]*n # pedaleo continuo
    f[0].save('/tmp/x.webp');fr=[f[i] for i in sq];fr[0].save(D+k+'.webp',save_all=True,append_images=fr[1:],duration=du,loop=0,quality=58,method=4,minimize_size=False)
    p=f[n-1 if k not in('bench',) else 9];w,h=p.size;p.crop(((w-h)//2,0,(w+h)//2,h)).resize((200,200),Image.LANCZOS).save(D+k+'-p.webp',quality=70,method=6)
    print(k,os.path.getsize(D+k+'.webp')//1000,'KB',os.path.getsize(D+k+'-p.webp')//1000,'KB')
