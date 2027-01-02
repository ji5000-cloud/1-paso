# mover.py ejercicio cuadros ancho muestras: pinta una vuelta (k 0→1) en out/<ejercicio>/NN.png
import bpy,sys,math,os,time
import numpy as np
from mathutils import Vector,Matrix,Quaternion
R=os.path.dirname(os.path.abspath(__file__))+'/';EX,NF,WI,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.open_mainfile(filepath=R+'pj.blend');sc=bpy.context.scene;ao=bpy.data.objects['rig'];bo=bpy.data.objects['cuerpo'];pb=ao.pose.bones;B=ao.data.bones
for p in pb:p.rotation_mode='QUATERNION'
up=lambda:bpy.context.view_layer.update()
rest={b.name:b.matrix_local.copy() for b in B};H0=lambda n:rest[n].translation.copy()
V3=lambda *a:Vector(a);rad=math.radians;mix=lambda a,b,k:a+(b-a)*k
hip={s:H0('upperleg01.'+s) for s in 'LR'};hc=(hip['L']+hip['R'])/2;knee=H0('lowerleg01.L');ank=H0('foot.L');L1=(knee-hip['L']).length;L2=(ank-knee).length
sho=H0('upperarm01.L');elb=H0('lowerarm01.L');wri=H0('wrist.L');A1=(elb-sho).length;A2=(wri-elb).length
print('piernas',round(L1,3),round(L2,3),'brazos',round(A1,3),round(A2,3),'cadera',round(hc.z,3),'hombro',round(sho.z,3),'tobillo',round(ank.z,3),'x cadera',round(hip['L'].x,3),'x hombro',round(sho.x,3))
def setw(n,rot,loc=None):
    m=rot.to_matrix().to_4x4();m.translation=loc if loc is not None else pb[n].matrix.translation;pb[n].matrix=m;up()
def aim(names,d,tw=0):
    d=d.normalized()
    for n in names:
        q=pb[n].matrix.to_quaternion();c=q@V3(0,1,0);q=c.rotation_difference(d)@q
        if tw:q=Quaternion(d,tw)@q
        setw(n,q)
def spin(n,q):setw(n,q@pb[n].matrix.to_quaternion())
def ik(up2,lo2,l1,l2,tgt,pole):
    a=pb[up2[0]].matrix.translation.copy();v=tgt-a;d=min(max(v.length,.05),l1+l2-.002);u=v.normalized();p=(pole-u*pole.dot(u)).normalized();x=(l1*l1-l2*l2+d*d)/(2*d);h=math.sqrt(max(0,l1*l1-x*x));kn=a+u*x+p*h
    aim(up2,kn-a);kn=pb[lo2[0]].matrix.translation.copy();aim(lo2,a+u*d-kn)
def legs(s,foot,pole=V3(0,-1,.2),flat=True,pitch=0,yaw=0):
    ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,foot,pole)
    r=rest['foot.'+s].to_quaternion();setw('foot.'+s,Quaternion((0,0,1),yaw*(1 if s=='L' else -1))@Quaternion((1,0,0),pitch)@r)
def arms(s,hand,pole,roll=None):
    # al subir el brazo, el hombro acompaña
    sp=pb['upperarm01.'+s].matrix.translation;t=pb['spine01'].matrix.to_quaternion()@V3(0,1,0);e=(hand-sp).normalized().dot(t);r=max(0,min(1,(e+.35)/1.35));fw=pb['spine01'].matrix.to_quaternion()
    if r>0:
        ax=V3(0,-1,0) if abs(t.z)>.7 else t.cross(V3(1,0,0))*-1;ax=(ax-t*ax.dot(t)).normalized();a=rad(16*r)*(1 if s=='L' else -1)
        spin('clavicle.'+s,Quaternion(ax,a*.55));spin('shoulder01.'+s,Quaternion(ax,a*.7))
    ik(['upperarm01.'+s,'upperarm02.'+s],['lowerarm01.'+s,'lowerarm02.'+s],A1,A2,hand,pole)
def palm(s):
    w=pb['wrist.'+s].matrix.translation;a=pb['finger2-1.'+s].matrix.translation-w;b=pb['finger5-1.'+s].matrix.translation-w;n=a.cross(b).normalized();return -n if s=='L' else n
def hand(s,fwd,pal):
    # fwd: hacia dónde apuntan los nudillos; pal: hacia dónde mira la palma
    w='wrist.'+s;mid=(pb['finger3-1.'+s].matrix.translation-pb[w].matrix.translation).normalized();spin(w,mid.rotation_difference(fwd.normalized()))
    f=fwd.normalized();p=palm(s);p=(p-f*p.dot(f)).normalized();q=(pal-f*pal.dot(f)).normalized();a=math.atan2(p.cross(q).dot(f),p.dot(q));spin(w,Quaternion(f,a))
def fist(s,c=1):
    n=palm(s)
    for i in range(2,6):
        for j,a in ((1,78),(2,88),(3,55)):
            b=f'finger{i}-{j}.{s}';d=pb[b].matrix.to_quaternion()@V3(0,1,0);ax=d.cross(n).normalized() if j==1 else ax;spin(b,Quaternion(ax,rad(a*c)))
    ac=(pb['finger5-1.'+s].matrix.translation-pb['finger2-1.'+s].matrix.translation).normalized();fw=(pb['finger3-1.'+s].matrix.translation-pb['wrist.'+s].matrix.translation).normalized()
    aim(['finger1-1.'+s],fw*.75+n*.75-ac*.25);aim(['finger1-2.'+s],fw*.35+n*.6+ac*.55);aim(['finger1-3.'+s],ac*.9-fw*.25+n*.1)
def base(loc,pitch,bend=0,yaw=0,headup=0):
    for p in pb:p.matrix_basis=Matrix()
    up();q=Quaternion((0,0,1),yaw)@Quaternion((1,0,0),pitch);r=rest['root'];off=hc-r.translation
    m=(q@r.to_quaternion()).to_matrix().to_4x4();m.translation=loc-q@off;pb['root'].matrix=m;up()
    ax=Quaternion((0,0,1),yaw)@V3(1,0,0)
    for n in ('spine04','spine03','spine02','spine01'):spin(n,Quaternion(ax,bend/4))
    for n in ('neck01','neck02','head'):spin(n,Quaternion(ax,-headup/3))
S=lambda s:1 if s=='L' else -1
FZ=ank.z
# ---- equipo
def metal(n,c,r,m=1):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;return x
ST,RU,OR=metal('acero',(.55,.56,.6),.25),metal('goma',(.02,.02,.024),.55,0),metal('naranjo',(.9,.25,.02),.4,0)
def cyl(r,l,x,mt,par,bev=.004):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=l,vertices=48,rotation=(0,math.pi/2,0),location=(x,0,0));o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True);o.data.materials.append(mt);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;b.limit_method='ANGLE';o.parent=par
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
def empty():
    o=bpy.data.objects.new('e',None);sc.collection.objects.link(o);return o
def barbell():
    e=empty();cyl(.014,1.9,0,ST,e)
    for s in (1,-1):
        cyl(.025,.34,s*.8,ST,e);cyl(.225,.05,s*.69,RU,e,.012);cyl(.228,.012,s*.69,OR,e);cyl(.17,.04,s*.74,RU,e,.01);cyl(.05,.02,s*.765,ST,e)
    return e
def dumb():
    e=empty();cyl(.015,.16,0,ST,e)
    for s in (1,-1):cyl(.058,.07,s*.105,RU,e,.01);cyl(.0585,.01,s*.105,OR,e);cyl(.03,.012,s*.146,ST,e)
    return e
def place(e,loc,d=V3(1,0,0)):
    e.rotation_mode='QUATERNION';e.rotation_quaternion=V3(1,0,0).rotation_difference(d.normalized());e.location=loc
grip=lambda s:pb['wrist.'+s].matrix.translation+(pb['finger3-1.'+s].matrix.translation-pb['wrist.'+s].matrix.translation)*.95+palm(s)*.035
# ---- músculos que trabajan (en la pose de descanso)
n=len(bo.data.vertices);C=np.zeros(n*3);bo.data.vertices.foreach_get('co',C);C=C.reshape(-1,3);N=np.zeros(n*3);bo.data.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
vg={g.index:g.name for g in bo.vertex_groups};AR=np.zeros(n);UA=np.zeros(n)
for v in bo.data.vertices:
    for g in v.groups:
        nm=vg[g.group]
        if nm.startswith('upperarm'):UA[v.index]+=g.weight
        if nm.startswith(('upperarm','lowerarm','wrist','finger','metacarpal','shoulder')):AR[v.index]+=g.weight
X,Y,Z=abs(C[:,0]),C[:,1],C[:,2];sm=lambda v,a,b:np.clip((v-a)/(b-a),0,1);cz=H0('spine01').z
ua=sm(UA,.45,.8);t=((C-np.array([0,sho.y,sho.z]))*np.array([1,1,1]));al=((X-sho.x)*(elb.x-sho.x)+(Z-sho.z)*(elb.z-sho.z))/((elb.x-sho.x)**2+(elb.z-sho.z)**2)
ZN={'pecho':sm(-N[:,1],.2,.6)*sm(Z,cz-.1,cz-.04)*sm(-Z,-cz-.13,-cz-.07)*sm(-X,-.2,-.16)*(1-sm(AR,.3,.7)),
 'biceps':ua*sm(-N[:,1],.05,.45)*sm(al,.3,.45)*sm(-al,-.95,-.82),'triceps':ua*sm(N[:,1],.0,.4)*sm(al,.2,.35)*sm(-al,-.95,-.8),
 'hombro':sm(AR,.45,.75)*sm(al,-.3,-.12)*sm(-al,-.42,-.26),
 'cuadriceps':sm(-N[:,1],.0,.4)*sm(Z,knee.z+.04,knee.z+.1)*sm(-Z,-hc.z,-hc.z+.05),'femoral':sm(N[:,1],.0,.4)*sm(Z,knee.z+.02,knee.z+.1)*sm(-Z,-hc.z,-hc.z+.05),
 'gemelo':sm(N[:,1],.0,.45)*sm(Z,knee.z-.28,knee.z-.2)*sm(-Z,-knee.z+.03,-knee.z+.08),
 'espalda':sm(N[:,1],.1,.5)*sm(Z,cz-.2,cz-.1)*sm(-Z,-cz-.1,-cz)*(1-sm(AR,.3,.7)),
 'abdomen':sm(-N[:,1],.2,.6)*sm(Z,hc.z+.1,hc.z+.14)*sm(-Z,-cz+.06,-cz+.1)*sm(-X,-.12,-.09)}
so=bo;sn=len(so.data.vertices);SC=np.zeros(sn*3);so.data.vertices.foreach_get('co',SC);SC=SC.reshape(-1,3);SN=np.zeros(sn*3);so.data.vertices.foreach_get('normal',SN);SN=SN.reshape(-1,3)
SZ={'cuadriceps':sm(-SN[:,1],.0,.45)*sm(-SC[:,2],-hc.z-.01,-hc.z+.06)*sm(abs(SC[:,0]),.02,.05),'femoral':sm(SN[:,1],.0,.45)*sm(-SC[:,2],-hc.z+.1,-hc.z+.16),'abductor':sm(abs(SC[:,0]),.11,.16)*sm(SC[:,2],hc.z-.30,hc.z-.20)*sm(-SC[:,2],-hc.z-.12,-hc.z-.05),'gluteo':sm(SN[:,1],.1,.5)*sm(SC[:,2],hc.z-.13,hc.z-.08)*sm(-SC[:,2],-hc.z-.1,-hc.z-.05)*sm(abs(SC[:,0]),.005,.03)}
ss=lambda v:v*v*(3-2*v)
ZN['gluteo']=SZ['gluteo']*(1-sm(AR,.1,.3));ZN['abductor']=SZ['abductor']*(1-sm(AR,.1,.3))
def tint(w):
    m=np.zeros(n)
    for k,v in w.items():
        if k in ZN:m=np.maximum(m,ss(np.clip(ZN[k]*1.35,0,1))*v)
    bo.data.attributes['mu'].data.foreach_set('value',m);bo.data.update()
# ---- ejercicios: k=0 inicio (arriba), k=1 punto de mayor esfuerzo
def squat():
    bar=barbell()
    def f(k):
        h=V3(0,mix(0,.3,k),mix(hc.z-.02,knee.z+.03,k));base(h,rad(mix(4,36,k)),rad(mix(0,4,k)),headup=rad(mix(2,24,k)))
        for s in 'LR':legs(s,V3(S(s)*.2,ank.y+.0,FZ),V3(S(s)*.45,-1,.1),yaw=rad(20))
        neck=(pb['upperarm01.L'].matrix.translation+pb['upperarm01.R'].matrix.translation)/2;q=pb['spine01'].matrix.to_quaternion();bk=(Quaternion((1,0,0),rad(mix(4,40,k)))@V3(0,1,0));upv=Quaternion((1,0,0),rad(mix(4,40,k)))@V3(0,0,1)
        bp=neck+bk*.105+upv*.055;place(bar,bp)
        for s in 'LR':
            w=bp+V3(S(s)*.36,0,0)-upv*.03+bk*.0;arms(s,w-bk*-.03-upv*.05,bk*.4-upv*1+V3(S(s)*.5,0,0));hand(s,upv*.9+bk*.25,-bk);fist(s)
        tint({'cuadriceps':.2+.8*k,'gluteo':.2+.8*k})
    return f,(rad(52),1.3,3.75,.98)
def pushup():
    def f(k):
        sh=mix(A1+A2-.005,.20,k);body=hc.z-FZ+.0;toe=V3(0,.98,.09);sl=(sho.z-FZ);pitch=math.asin((sh-toe.z)/sl);d=V3(0,-math.cos(pitch),math.sin(pitch));h=toe+d*body
        base(h,rad(90)-pitch,rad(-2),headup=rad(28))
        for s in 'LR':
            ft=toe+V3(S(s)*.09,-.02,.02);ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,ft,V3(0,0,-1));setw('foot.'+s,Quaternion((1,0,0),rad(62))@rest['foot.'+s].to_quaternion());setw('toe1-1.'+s,Quaternion((1,0,0),rad(5))@rest['toe1-1.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;hy=toe.y-math.cos(math.asin((A1+A2+.075-toe.z)/sl))*sl
            arms(s,V3(S(s)*.27,hy+.02,.05),V3(S(s)*.8,1,.2));hand(s,V3(S(s)*.1,-1,-.16),V3(0,0,-1));[spin(f'finger{i}-{j}.{s}',Quaternion((1,0,0),rad(-22))) for i in range(2,6) for j in (1,2)]
        tint({'pecho':.2+.8*k,'triceps':.2+.6*k})
    return f,(rad(64),.95,3.3,.33)
def curl():
    D={s:dumb() for s in 'LR'}
    def f(k):
        base(V3(0,0,hc.z-.01),rad(1),headup=rad(0))
        for s in 'LR':
            legs(s,V3(S(s)*.15,ank.y,FZ),pole=V3(S(s)*.35,-1,.1),yaw=rad(12));sp=pb['upperarm01.'+s].matrix.translation;el=sp+V3(S(s)*.07,-.02+ -.05*k,-1).normalized()*A1;a=rad(mix(12,132,k));w=el+V3(S(s)*.05,-math.sin(a),-math.cos(a)).normalized()*A2
            arms(s,w,V3(S(s)*.1,1,-.3));fw=(w-el).normalized();hand(s,fw,Quaternion((1,0,0),0)@(V3(0,-math.cos(a),math.sin(a)) if 1 else None));fist(s);place(D[s],grip(s),V3(1,0,0))
        tint({'biceps':.2+.8*k})
    return f,(rad(30),1.5,2.75,1.27)
def lunge():
    D={s:dumb() for s in 'LR'}
    def f(k):
        h=V3(0,mix(.02,.08,k),mix(hc.z-.17,knee.z+.06,k));base(h,rad(mix(2,7,k)),headup=rad(3))
        legs('L',V3(.1,ank.y-.42,FZ),V3(.05,-1,.1))
        t=V3(-.1,ank.y+.66,FZ+.1);ik(['upperleg01.R','upperleg02.R'],['lowerleg01.R','lowerleg02.R'],L1,L2,t,V3(0,-1,-.4));setw('foot.R',Quaternion((1,0,0),rad(mix(42,55,k)))@rest['foot.R'].to_quaternion())
        for s in 'LR':
            sp=pb['upperarm01.'+s].matrix.translation;w=sp+V3(S(s)*.1,0,-1).normalized()*(A1+A2-.02);arms(s,w,V3(0,1,0));hand(s,V3(0,0,-1),V3(-S(s),0,0));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'cuadriceps':.2+.8*k,'gluteo':.2+.8*k})
    return f,(rad(62),1.25,3.75,.93)
def box(sz,loc,rot,mt,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=sz;bpy.ops.object.transform_apply(scale=True);o.location=loc;o.rotation_euler=rot;o.data.materials.append(mt);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;return o
def dbpress():
    D={s:dumb() for s in 'LR'};CU,FR=metal('cuero',(.03,.03,.036),.45,0),metal('fierro',(.09,.09,.1),.4);sz=.5
    box((.3,.42,.07),(0,-.08,sz-.1),(0,0,0),CU);box((.3,.07,.8),(0,.235,sz+.35),(rad(-14),0,0),CU);box((.06,.06,.4),(0,-.1,.2),(0,0,0),FR,.008);box((.45,.07,.05),(0,-.2,.03),(0,0,0),FR,.008);box((.06,.8,.05),(0,.1,.03),(0,0,0),FR,.008);box((.45,.07,.05),(0,.45,.03),(0,0,0),FR,.008)
    def f(k):
        base(V3(0,.03,sz+.03),rad(-12),headup=rad(-8))
        for s in 'LR':
            legs(s,V3(S(s)*.24,-.42,FZ),pole=V3(S(s)*.25,-1,.6),yaw=rad(18))
            sp=pb['upperarm01.'+s].matrix.translation;w=sp+V3(S(s)*mix(.13,.31,k),mix(-.02,-.06,k),mix(.53,.17,k));arms(s,w,V3(S(s)*1,-.25,-.9));fa=(pb['wrist.'+s].matrix.translation-pb['lowerarm01.'+s].matrix.translation).normalized();hand(s,V3(0,0,1),V3(0,-1,0));fist(s);place(D[s],grip(s),V3(1,0,0))
        tint({'hombro':.2+.8*k,'triceps':.15+.35*k})
    return f,(rad(20),1.7,3.3,1.1)
def lateral():
    D={s:dumb() for s in 'LR'}
    def f(k):
        base(V3(0,0,hc.z-.01),rad(3),headup=rad(1))
        for s in 'LR':
            legs(s,V3(S(s)*.15,ank.y,FZ),pole=V3(S(s)*.35,-1,.1),yaw=rad(12));sp=pb['upperarm01.'+s].matrix.translation;a=rad(mix(12,88,k));d=V3(S(s)*math.sin(a),-.16,-math.cos(a)).normalized();arms(s,sp+d*(A1+A2-.03),V3(0,1,-.2));d=(pb['wrist.'+s].matrix.translation-pb['lowerarm01.'+s].matrix.translation).normalized();hand(s,d,V3(-S(s)*math.cos(a),0,-math.sin(a)));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'hombro':.2+.8*k})
    return f,(rad(14),1.5,3.1,1.26)
# ---- máquinas
def mats():return metal('cuero',(.03,.03,.036),.42,0),metal('pintura',(.16,.165,.18),.35,.3),metal('cromo',(.7,.7,.74),.15),metal('placas',(.045,.045,.05),.4,.4)
def tube(p,q,r=.03,mt=None,sq=False):
    p,q=V3(*p),V3(*q);L=(q-p).length
    if sq:bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=(r*2,r*2,L)
    else:bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=L,vertices=24);o=bpy.context.object
    bpy.ops.object.transform_apply(scale=True);o.rotation_mode='QUATERNION';o.rotation_quaternion=V3(0,0,1).rotation_difference((q-p).normalized());o.location=(p+q)/2;o['L']=L;o.data.materials.append(mt)
    if sq:b=o.modifiers.new('b','BEVEL');b.width=.008;b.segments=3
    else:
        for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
def link(o,p,q):
    d=q-p;o.rotation_quaternion=V3(0,0,1).rotation_difference(d.normalized());o.location=(p+q)/2;o.scale=(1,1,d.length/o['L'])
def tower(y,CH,FR,PL,x=0,n=12,sel=6,side=1,h=2.2):
    for sx in (-.2,.2):tube((x+sx,y,0),(x+sx,y,h),.03,FR,True);
    tube((x-.2,y,h),(x+.2,y,h),.03,FR,True);tube((x-.3,y,.03),(x+.3,y,.03),.03,FR,True)
    for sx in (-.09,.09):tube((x+sx,y,.06),(x+sx,y,h-.05),.009,CH)
    P=[box((.3,.13,.046),(x,y,.1+i*.052),(0,0,0),PL,.006) for i in range(n)];Z=[p.location.z for p in P];pin=tube((x,y-.1*side,0),(x,y,0),.008,metal('pin',(1,.2,.02),.4,0));cb=tube((x,y,1),(x,y,2),.005,metal('cable',(.02,.02,.02),.5,0))
    def lift(u):
        for i,p in enumerate(P):p.location.z=Z[i]+(u if i>=n-sel else 0)
        pin.location.z=Z[n-sel]+u;link(cb,V3(x,y,Z[-1]+u),V3(x,y,h-.03))
    return lift
def seat(z,CU,FR,y=0,back=None):
    box((.32,.4,.08),(0,y,z-.1),(0,0,0),CU);tube((0,y,0),(0,y,z-.14),.035,FR,True)
    if back is not None:
        a=rad(back);c=V3(0,y+.2,z-.02);box((.3,.08,.74),c+V3(0,math.sin(a)*.4+.05,math.cos(a)*.4),(-a,0,0),CU);tube((0,y+.1,z-.16),c+V3(0,math.sin(a)*.3+.12,math.cos(a)*.3),.03,FR,True)
def grab(s,t,fwd,pal,pole,off=.085):
    # la muñeca queda detrás del mango
    arms(s,V3(*t)-fwd.normalized()*off-pal.normalized()*.03,pole);hand(s,fwd,pal);fist(s)
def pulldown():
    CU,FR,CH,PL=mats();z=.56;lift=tower(-.95,CH,FR,PL,side=-1,h=2.3);tube((0,-.95,2.3),(0,-.12,2.3),.035,FR,True);tube((0,-.95,.03),(0,.3,.03),.035,FR,True);seat(z,CU,FR)
    for y in (-.9,-.17):cyl(.055,.03,0,CU,(w:=empty()));w.location=(0,y,2.24)
    cab=tube((0,-.17,1),(0,-.17,2),.005,metal('cable2',(.02,.02,.02),.5,0));top=tube((0,-.9,2.19),(0,-.17,2.19),.005,metal('cable3',(.02,.02,.02),.5,0))
    for s in (1,-1):cyl(.065,.2,s*.16,CU,(w:=empty()));w.location=(0,-.36,z+.14)
    tube((0,-.36,.05),(0,-.36,z+.14),.025,FR,True)
    e=empty();cyl(.014,.84,0,CH,e);B=[tube((s*.42,0,0),(s*.6,0,-.09),.016,metal('goma'+str(s),(.02,.02,.024),.6,0)) for s in (1,-1)]
    for b in B:b.parent=e
    def f(k):
        base(V3(0,0,z),rad(mix(-4,-14,k)),rad(mix(0,-6,k)),headup=rad(mix(20,4,k)))
        for s in 'LR':legs(s,V3(S(s)*.16,-.44,FZ),pole=V3(S(s)*.1,-1,.8),yaw=rad(6))
        b=V3(0,mix(-.17,-.2,k),mix(1.69,1.19,k));e.location=b;link(cab,b,V3(0,-.17,2.19));lift((1.69-b.z))
        for s in 'LR':
            sp=pb['upperarm01.'+s].matrix.translation;t=b+V3(S(s)*.47,0,-.025);fw=(t-V3(S(s)*.42,.03,t.z-.5)).normalized();grab(s,t,V3(S(s)*.12,-.1,1),V3(0,-1,0),V3(S(s)*.7,.35,-1))
        tint({'espalda':.2+.8*k,'biceps':.15+.45*k})
    return f,(rad(146),1.75,4.3,1.12)
def legext():
    CU,FR,CH,PL=mats();z=.66;lift=tower(.82,CH,FR,PL,x=0,h=1.5,sel=5);seat(z,CU,FR,0,18);tube((0,.82,.03),(0,-.35,.03),.035,FR,True);tube((0,-.3,.05),(0,-.3,z-.14),.03,FR,True);tube((-.26,-.42,z-.06),(.26,-.42,z-.06),.02,FR);tube((0,-.3,z-.15),(0,-.42,z-.06),.03,FR,True)
    for s in (1,-1):tube((s*.24,.12,z-.18),(s*.24,.12,z-.02),.014,CH);tube((0,.12,z-.18),(s*.24,.12,z-.18),.014,CH)
    r=empty();cyl(.055,.42,0,CU,r);LV=[tube((s*.25,-.42,z),(s*.25,-.5,z-.3),.018,FR) for s in (1,-1)];ax=tube((-.25,0,0),(.25,0,0),.014,CH)
    def f(k):
        base(V3(0,-.0,z),rad(-16),headup=rad(-10));th=rad(mix(-8,80,k));d=V3(0,-math.sin(th),-math.cos(th));nr=V3(0,-math.cos(th),math.sin(th))
        for s in 'LR':
            kn=V3(S(s)*.14,-math.sqrt(L1*L1-.03**2),z-.03);legs(s,kn+d*(L2-.002),pole=V3(0,-.5,1) if k<.9 else V3(0,0,1),pitch=-th*.92)
        kn=V3(0,-math.sqrt(L1*L1-.03**2),z-.03);p=kn+d*(L2-.09)+nr*.115;r.location=p;link(ax,p-V3(.25,0,0),p+V3(.25,0,0))
        for s,l in zip((1,-1),LV):link(l,V3(s*.25,-.42,z-.06),p+V3(s*.25,0,0))
        lift(.3*k)
        for s in 'LR':grab(s,(S(s)*.24,.12,z-.06),V3(0,-.25,-1),V3(-S(s),0,0),V3(S(s)*.3,1,0))
        tint({'cuadriceps':.2+.8*k})
    return f,(rad(58),1.3,4.5,.76)
def legpress():
    CU,FR,CH,PL=mats();H=V3(0,.42,.42);u=V3(0,-math.cos(rad(42)),math.sin(rad(42)));nn=V3(0,math.sin(rad(42)),math.cos(rad(42)));a=rad(48)
    box((.38,.42,.08),H+V3(0,-.04,-.13),(rad(-12),0,0),CU);box((.36,.09,.82),H+V3(0,math.sin(a)*.42+.1,math.cos(a)*.42-.05),(-a,0,0),CU);box((.22,.07,.16),H+V3(0,math.sin(a)*.88+.05,math.cos(a)*.88),(-a,0,0),CU)
    for s in (1,-1):
        x=s*.34;tube(V3(x,0,0)+H+u*-.1-nn*.22,V3(x,0,0)+H+u*1.5-nn*.22,.022,CH);e1=V3(x,0,0)+H+u*1.5-nn*.22;tube((x,e1.y,0),e1,.035,FR,True);tube((x,1.25,.03),(x,e1.y,.03),.035,FR,True);b0=V3(x,0,0)+H+u*-.1-nn*.22;tube((x,b0.y,0),b0,.035,FR,True)
    tube((-.34,1.25,.03),(.34,1.25,.03),.035,FR,True);tube((-.34,-.95,.03),(.34,-.95,.03),.035,FR,True);tube((0,1.2,.03),(0,1.02,.6),.035,FR,True)
    sl=empty();sl.rotation_mode='QUATERNION';sl.rotation_quaternion=Quaternion((1,0,0),rad(-48))
    pl_=box((.66,.5,.035),(0,0,0),(0,0,0),PL,.01);pl_.parent=sl;q=box((.72,.1,.06),(0,0,-.03),(0,0,0),FR,.01);q.parent=sl
    for s in (1,-1):
        o=tube((s*.33,0,.06),(s*.62,0,.06),.024,CH);o.parent=sl
        for i,rr in enumerate((.2,.17)):
            g=empty();g.parent=sl;g.location=(s*(.42+.055*i),0,.06);cyl(rr,.05,0,RU,g,.012);cyl(rr+.003,.012,0,OR,g)
    for s in (1,-1):tube(H+V3(s*.25,-.02,-.1),H+V3(s*.25,-.02,.05),.015,CH)
    # sentado, reclinado 48°
    def f(k):
        base(H,rad(-46),headup=rad(-18));d=mix(.955,.56,k)
        for s in 'LR':
            ft=H+V3(S(s)*.17,0,0)+u*d-nn*.02;legs(s,ft,pole=nn+V3(S(s)*.35,0,0)+u*.2,pitch=rad(-132),yaw=rad(0))
        sl.location=H+u*(d+FZ+.02)+nn*.07
        for s in 'LR':grab(s,H+V3(S(s)*.25,-.02,.03),V3(0,-.3,-1),V3(-S(s),0,0),V3(S(s)*.6,.6,0))
        tint({'cuadriceps':.2+.8*k,'gluteo':.2+.8*k})
    return f,(rad(112),1.55,4.5,.76)
def chestpress():
    CU,FR,CH,PL=mats();z=.56;lift=tower(.95,CH,FR,PL,sel=6,h=2.1);seat(z,CU,FR,0,8);tube((0,.95,.03),(0,-.3,.03),.035,FR,True);pv=V3(0,.34,1.98);tube((0,.95,2.06),(0,.34,2.06),.035,FR,True);tube((-.46,.34,1.98),(.46,.34,1.98),.022,FR);tube((0,.34,2.06),(0,.34,1.98),.03,FR,True);tube((-.3,-.3,.03),(.3,-.3,.03),.03,FR,True)
    AR=[tube((s*.46,.34,1.98),(s*.46,0,1.2),.024,FR) for s in (1,-1)];HD=[tube((s*.24,0,0),(s*.46,0,0),.017,RU) for s in (1,-1)]
    def f(k):
        base(V3(0,.02,z),rad(-7),headup=rad(-5))
        for s in 'LR':legs(s,V3(S(s)*.2,-.44,FZ),pole=V3(S(s)*.2,-1,.8),yaw=rad(12))
        sp=pb['upperarm01.L'].matrix.translation;y=mix(-.15,-.56,k);zz=sp.z-.1;w=V3(0,y,zz)
        for s,a_,h_ in zip((1,-1),AR,HD):link(a_,V3(s*.46,.34,1.98),w+V3(s*.46,0,0));link(h_,w+V3(s*.24,0,0),w+V3(s*.46,0,0))
        lift(.34*k)
        for s in 'LR':grab(s,w+V3(S(s)*.33,0,0),V3(0,-1,.12),V3(0,-.12,-1),V3(S(s)*1,.5,-.25))
        tint({'pecho':.2+.8*k,'triceps':.15+.5*k})
    return f,(rad(42),1.6,4.2,1.02)
# ---- más ejercicios
def bar_at(e,p):place(e,V3(0,p.y,p.z))
def hang(x,y):
    sp=pb['upperarm01.L'].matrix.translation;return V3(0,y,sp.z-math.sqrt(max(.01,(A1+A2+.075)**2-(y-sp.y)**2-(x-sp.x)**2)))
def rack_grip(x,b,pal=V3(0,1,0),pole=V3(.6,.5,0),fwd=V3(0,0,-1)):
    for s in 'LR':grab(s,b+V3(S(s)*x,0,0),fwd,pal,V3(S(s)*pole.x,pole.y,pole.z))
def bench():
    CU,FR,CH,PL=mats();z=.56;bar=barbell();box((.3,1.25,.09),(0,.36,z-.115),(0,0,0),CU);tube((0,-.15,0),(0,-.15,z-.16),.03,FR,True);tube((0,.85,0),(0,.85,z-.16),.03,FR,True);tube((-.25,-.15,.03),(.25,-.15,.03),.03,FR,True);tube((-.58,.85,.03),(.58,.85,.03),.03,FR,True)
    for s in (1,-1):tube((s*.55,.85,0),(s*.55,.85,1.12),.035,FR,True);tube((s*.55,.85,1.08),(s*.55,.74,1.08),.018,CH);tube((s*.55,.74,1.07),(s*.55,.74,1.15),.018,CH)
    def f(k):
        base(V3(0,-.02,z+.01),rad(-90),rad(3),headup=rad(4))
        for s in 'LR':legs(s,V3(S(s)*.24,-.44,FZ),pole=V3(S(s)*.25,-.5,1),yaw=rad(14))
        sp=pb['upperarm01.L'].matrix.translation;b=V3(0,sp.y-mix(.0,.11,k),mix(sp.z+A1+A2+.07,sp.z+.235,k));bar_at(bar,b);rack_grip(.38,b,V3(0,-1,0),V3(1,-.45,-.8),V3(0,0,1))
        tint({'pecho':.2+.8*k,'triceps':.15+.55*k})
    return f,(rad(58),1.5,4.0,.72)
def deadlift():
    bar=barbell()
    def f(k):
        base(V3(0,mix(.01,.36,k),mix(hc.z-.015,.6,k)),rad(mix(1,60,k)),rad(mix(0,4,k)),headup=rad(mix(2,38,k)))
        for s in 'LR':legs(s,V3(S(s)*.13,ank.y,FZ),pole=V3(S(s)*.3,-1,.1),yaw=rad(10))
        b=hang(.27,mix(-.17,ank.y-.13,k));b.z=max(b.z,.225);bar_at(bar,b);rack_grip(.27,b)
        tint({'espalda':.1+.4*k,'gluteo':.2+.8*k,'femoral':.2+.8*k})
    return f,(rad(112),1.3,4.1,.9)
def rdl():
    bar=barbell()
    def f(k):
        base(V3(0,mix(.01,.33,k),mix(hc.z-.015,hc.z-.12,k)),rad(mix(1,70,k)),rad(mix(0,3,k)),headup=rad(mix(2,30,k)))
        for s in 'LR':legs(s,V3(S(s)*.12,ank.y,FZ),pole=V3(S(s)*.2,-1,.1),yaw=rad(6))
        b=hang(.25,mix(-.17,ank.y-.12,k));bar_at(bar,b);rack_grip(.25,b)
        tint({'gluteo':.2+.8*k,'femoral':.2+.8*k})
    return f,(rad(118),1.35,4.1,.9)
def row():
    bar=barbell()
    def f(k):
        h=V3(0,.28,hc.z-.17);base(h,rad(58),rad(3),headup=rad(26))
        for s in 'LR':legs(s,V3(S(s)*.14,ank.y,FZ),pole=V3(S(s)*.25,-1,.1),yaw=rad(10))
        sp=pb['upperarm01.L'].matrix.translation;tr=(V3(0,sp.y,sp.z)-h).normalized();a=hang(.3,-.14);b=a.lerp(h+tr*.19+V3(0,-tr.z,tr.y)*.185,k);bar_at(bar,b);rack_grip(.3,b,V3(0,1,0).lerp(V3(0,.8,.5),k),V3(.45,1,.9),V3(0,0,-1).lerp(V3(0,-.3,-1),k))
        tint({'espalda':.2+.8*k,'biceps':.15+.5*k})
    return f,(rad(108),1.45,3.9,.9)
def hipthrust():
    CU,FR,CH,PL=mats();bar=barbell();box((1.0,.34,.1),(0,.56,.37),(0,0,0),CU)
    for x in (-.4,.4):tube((x,.56,0),(x,.56,.33),.03,FR,True);tube((x,.38,.03),(x,.74,.03),.03,FR,True)
    cyl(.045,.34,0,CU,bar)
    def f(k):
        a=math.asin((.5-mix(.24,.5,k))/.514);sh=V3(0,.47,.52);h=V3(0,sh.y-.514*math.cos(a),sh.z-.514*math.sin(a));base(h,-(rad(90)-a),headup=rad(mix(-8,-34,k)))
        for s in 'LR':legs(s,V3(S(s)*.17,-.5,FZ),pole=V3(S(s)*.25,-.3,1),yaw=rad(12))
        b=h+V3(0,-.03,.165);bar_at(bar,b);rack_grip(.34,b,V3(0,.2,-1),V3(1,.6,-.2),V3(0,-1,-.35))
        tint({'gluteo':.2+.8*k,'femoral':.15+.6*k})
    return f,(rad(74),1.15,3.9,.5)
def pushdown():
    CU,FR,CH,PL=mats();lift=tower(-.8,CH,FR,PL,side=-1,h=2.25);tube((0,-.8,2.2),(0,-.5,2.2),.03,FR,True);cyl(.055,.03,0,CU,(w:=empty()));w.location=(0,-.5,2.13);tube((-.35,-.55,.03),(.35,-.55,.03),.03,FR,True);tube((-.2,-.8,.03),(-.35,-.55,.03),.03,FR,True);tube((.2,-.8,.03),(.35,-.55,.03),.03,FR,True)
    cab=tube((0,-.5,1),(0,-.5,2),.005,metal('cable2',(.02,.02,.02),.5,0));e=empty();cyl(.016,.5,0,CH,e)
    def f(k):
        base(V3(0,.06,hc.z-.02),rad(10),headup=rad(4))
        for s in 'LR':legs(s,V3(S(s)*.14,ank.y+.04,FZ),pole=V3(S(s)*.3,-1,.1),yaw=rad(10))
        a=rad(mix(104,20,k));sp=pb['upperarm01.L'].matrix.translation;el_=V3(0,sp.y+.0,sp.z-A1+.01);fd=V3(0,-math.sin(a),-math.cos(a));c=el_+fd*(A2+.085);e.location=c;link(cab,c,V3(0,-.5,2.08));lift(max(0,1.5-c.z)*.9)
        for s in 'LR':grab(s,c+V3(S(s)*.19,0,0),fd,V3(0,-math.cos(a),math.sin(a))*-1 if 0 else V3(0,math.cos(a),-math.sin(a)),V3(S(s)*.25,1,-.2))
        tint({'triceps':.2+.8*k})
    return f,(rad(108),1.6,3.5,1.3)
def cablerow():
    CU,FR,CH,PL=mats();z=.46;lift=tower(-1.15,CH,FR,PL,side=-1,h=1.7);box((.34,.95,.08),(0,.22,z-.1),(0,0,0),CU);tube((0,-1.15,.2),(0,.62,.2),.035,FR,True)
    for y in (-.6,.55):tube((-.25,y,.03),(.25,y,.03),.03,FR,True);tube((0,y,0),(0,y,.2),.03,FR,True)
    for y in (-.05,.5):tube((0,y,.2),(0,y,z-.13),.03,FR,True)
    for s in (1,-1):box((.17,.03,.3),(s*.17,-.72,.37),(rad(-18),0,0),PL,.008);tube((s*.17,-.7,.3),(0,-.7,.2),.02,FR)
    cyl(.05,.03,0,CU,(w:=empty()));w.location=(0,-1.02,.72);tube((0,-1.15,.72),(0,-1.02,.72),.02,FR);cab=tube((0,0,0),(0,0,1),.005,metal('cable2',(.02,.02,.02),.5,0));H=[tube((s*.1,0,-.07),(s*.1,0,.07),.016,RU) for s in (1,-1)];J_=[tube((s*.1,0,0),(0,-.14,0),.009,CH) for s in (1,-1)]
    def f(k):
        base(V3(0,.12,z),rad(mix(14,-7,k)),rad(mix(6,-4,k)),headup=rad(mix(8,0,k)))
        for s in 'LR':legs(s,V3(S(s)*.17,-.635,.345),pole=V3(S(s)*.15,-.3,1),pitch=rad(-62))
        sp=pb['upperarm01.L'].matrix.translation;c=V3(0,mix(sp.y-.62,-.1,k),mix(sp.z-.27,z+.27,k));n_=c+V3(0,-.14,0);link(cab,n_,V3(0,-1.02,.77));lift(c.y+.72 if c.y>-.72 else 0)
        for s,h_,j_ in zip((1,-1),H,J_):link(h_,c+V3(s*.085,0,-.07),c+V3(s*.085,0,.07));link(j_,c+V3(s*.085,0,0),n_)
        for s in 'LR':grab(s,c+V3(S(s)*.085,0,0),V3(0,-1,-.05),V3(-S(s),0,0),V3(S(s)*.35,1,-.6))
        tint({'espalda':.2+.8*k,'biceps':.15+.5*k})
    return f,(rad(128),1.55,4.4,.72)
def pecdeck():
    CU,FR,CH,PL=mats();z=.56;lift=tower(.95,CH,FR,PL,sel=5,h=2.1);seat(z,CU,FR,0,4);tube((0,.95,.03),(0,-.3,.03),.035,FR,True);tube((-.3,-.3,.03),(.3,-.3,.03),.03,FR,True);tube((0,.95,2.0),(0,.16,2.0),.035,FR,True);tube((-.24,.16,2.0),(.24,.16,2.0),.03,FR,True)
    AR=[(tube((0,0,0),(0,0,1),.022,FR),tube((0,0,0),(0,0,1),.018,RU)) for _ in 'LR']
    def f(k):
        base(V3(0,.02,z),rad(-4),headup=rad(-3))
        for s in 'LR':legs(s,V3(S(s)*.24,-.42,FZ),pole=V3(S(s)*.3,-1,.8),yaw=rad(16))
        a=rad(mix(86,-16,k));lift(.3*k)
        for s,(r1_,h_) in zip('LR',AR):
            sp=pb['upperarm01.'+s].matrix.translation.copy();d=V3(S(s)*math.sin(a),-math.cos(a),0);t=V3(S(s)*.2,sp.y,sp.z-.05)+d*.6;
            if S(s)*t.x<.055:t.x=S(s)*.055
            pv=V3(S(s)*.22,.16,2.0);el2=V3(t.x,t.y,1.62);link(r1_,pv,el2);link(h_,V3(t.x,t.y,1.64),V3(t.x,t.y,t.z-.1));pa=V3(-S(s)*math.cos(a),-math.sin(a),0);grab(s,t,d,pa,V3(S(s)*1,.5,-.35))
        tint({'pecho':.2+.8*k})
    return f,(rad(24),1.55,4.2,1.02)
def legcurl():
    CU,FR,CH,PL=mats();z=.7;lift=tower(-1.15,CH,FR,PL,side=1,h=1.5,sel=5);box((.36,.75,.09),(0,-.36,z-.14),(0,0,0),CU);box((.36,.5,.09),(0,.24,z-.155),(rad(-8),0,0),CU);tube((0,-1.15,.03),(0,.55,.03),.035,FR,True)
    for y in (-.5,.3):tube((0,y,0),(0,y,z-.2),.035,FR,True);tube((-.28,y,.03),(.28,y,.03),.03,FR,True)
    for s in (1,-1):tube((s*.2,-.62,z-.32),(s*.2,-.62,z-.16),.014,CH);tube((0,-.62,z-.32),(s*.2,-.62,z-.32),.014,CH)
    tube((0,-.5,z-.32),(0,-.62,z-.32),.014,CH);r=empty();cyl(.05,.42,0,CU,r);LV=[tube((s*.25,.5,z),(s*.25,.9,z),.018,FR) for s in (1,-1)];tube((-.25,.47,z-.13),(.25,.47,z-.13),.02,FR);tube((0,.3,z-.24),(0,.47,z-.13),.03,FR,True)
    def f(k):
        h=V3(0,0,z);base(h,rad(91),headup=rad(24));t=rad(mix(4,112,k));kn=h+V3(0,L1*.999,-.02);d=V3(0,math.cos(t),math.sin(t));nr=V3(0,-math.sin(t),math.cos(t))
        for s in 'LR':legs(s,V3(S(s)*.11,0,0)+kn+d*(L2-.004),pole=V3(0,.2,-1),pitch=rad(90)+t*.97)
        p=kn+d*(L2-.07)+nr*.095;r.location=p
        for s,l in zip((1,-1),LV):link(l,V3(s*.25,.47,z-.13),p+V3(s*.25,0,0))
        lift(.3*k)
        for s in 'LR':grab(s,V3(S(s)*.2,-.62,z-.24),V3(0,-.5,-1),V3(-S(s),0,0),V3(S(s)*1,.3,-.1))
        tint({'femoral':.2+.8*k,'gluteo':.1+.15*k})
    return f,(rad(68),1.6,4.6,.72)
def abductor():
    CU,FR,CH,PL=mats();z=.56;lift=tower(.95,CH,FR,PL,sel=5,h=1.6);seat(z,CU,FR,0,16);tube((0,.95,.03),(0,-.45,.03),.035,FR,True);tube((-.3,-.45,.03),(.3,-.45,.03),.03,FR,True);PD=[box((.05,.26,.17),(0,0,0),(0,0,0),CU,.02) for _ in 'LR'];RD=[tube((0,0,0),(0,0,1),.02,FR) for _ in 'LR'];FT=[box((.13,.2,.025),(0,0,0),(0,0,0),PL,.006) for _ in 'LR']
    for s in (1,-1):tube((s*.24,.12,z-.18),(s*.24,.12,z-.02),.014,CH);tube((0,.12,z-.18),(s*.24,.12,z-.18),.014,CH)
    def f(k):
        base(V3(0,0,z),rad(-13),headup=rad(-9));lift(.28*k);a=rad(mix(7,44,k))
        for s,p_,r_,t_ in zip('LR',PD,RD,FT):
            d=V3(S(s)*math.sin(a),-math.cos(a),0);h_=pb['upperleg01.'+s].matrix.translation;kn=h_+d*(L1-.02);ft=V3(kn.x+d.x*.02,kn.y+d.y*.02,.18);legs(s,ft,pole=d+V3(0,0,.6),yaw=a)
            o=V3(S(s)*math.cos(a),math.sin(a),0);q=h_+d*(L1-.13)+o*.125;q.z=z-.0;p_.location=q;p_.rotation_euler=(0,0,S(s)*a);link(r_,V3(S(s)*.06,-.05,z-.2),V3(q.x,q.y,z-.1));t_.location=ft+d*.05+V3(0,0,-FZ-.014);t_.rotation_euler=(0,0,S(s)*a)
        for s in 'LR':grab(s,(S(s)*.24,.12,z-.06),V3(0,-.25,-1),V3(-S(s),0,0),V3(S(s)*.3,1,0))
        tint({'abductor':.2+.8*k})
    return f,(rad(40),1.5,4.3,.78)
def calf():
    CU,FR,CH,PL=mats();lift=tower(-.85,CH,FR,PL,side=-1,h=2.1);box((.6,.3,.11),(0,-.2,.055),(0,0,0),PL,.01);tube((-.3,-.85,.03),(-.3,.25,.03),.03,FR,True);tube((.3,-.85,.03),(.3,.25,.03),.03,FR,True);tube((-.3,.25,.03),(.3,.25,.03),.03,FR,True);AR=[tube((0,0,0),(0,0,1),.028,FR) for _ in 'LR'];PD=[box((.13,.3,.08),(0,0,0),(0,0,0),CU,.03) for _ in 'LR'];tube((-.2,-.85,1.72),(.2,-.85,1.72),.025,FR)
    def f(k):
        up_=mix(-.045,.095,k);pt=rad(mix(-16,30,k));az=FZ+.11+up_;ay=ank.y-.02-.1*(1-math.cos(pt));base(V3(0,ay-.005,az+L1+L2-.006),rad(1),headup=rad(0))
        for s in 'LR':legs(s,V3(S(s)*.1,ay,az),pole=V3(0,-1,.1),pitch=pt,yaw=rad(4))
        lift(.14*k+.02)
        for s,a_,p_ in zip('LR',AR,PD):
            sp=pb['upperarm01.'+s].matrix.translation;q=V3(S(s)*.15,sp.y-.02,sp.z+.125);p_.location=q;link(a_,V3(S(s)*.15,-.85,1.72),q+V3(0,-.12,.02))
            grab(s,V3(S(s)*.2,sp.y-.3,sp.z-.02),V3(0,-.4,1),V3(-S(s),-.2,0),V3(S(s)*1,.2,-.8))
        tint({'gemelo':.2+.8*k})
    return f,(rad(150),1.2,4.2,1.0)

# ---- segunda tanda
def banco(y0,y1,z,CU,FR):
    box((.3,y1-y0,.09),(0,(y0+y1)/2,z-.115),(0,0,0),CU)
    for y in (y0+.15,y1-.15):tube((0,y,0),(0,y,z-.16),.03,FR,True);tube((-.25,y,.03),(.25,y,.03),.03,FR,True)
def incline():
    CU,FR,CH,PL=mats();D={s:dumb() for s in 'LR'};z=.5;a=rad(-52);box((.3,.36,.08),(0,-.08,z-.1),(0,0,0),CU);d=V3(0,-math.sin(a),math.cos(a));box((.3,.08,.86),V3(0,.1,z-.02)+d*.42+V3(0,math.cos(a)*.06,-abs(math.sin(a))*.06),(a,0,0),CU);tube((0,-.1,0),(0,-.1,z-.14),.03,FR,True);tube((0,.5,0),(0,.5,z+.1),.03,FR,True);tube((0,-.25,.03),(0,.65,.03),.03,FR,True)
    for y in (-.25,.65):tube((-.25,y,.03),(.25,y,.03),.03,FR,True)
    def f(k):
        base(V3(0,.0,z+.03),a,headup=rad(-6));q=pb['spine01'].matrix.to_quaternion()
        for s in 'LR':
            legs(s,V3(S(s)*.24,-.44,FZ),pole=V3(S(s)*.25,-1,.8),yaw=rad(16));sp=pb['upperarm01.'+s].matrix.translation;r=A1+A2;w=sp+V3(S(s)*mix(.02,.2,k),mix(-.16,-.13,k),mix(r*.93,.13,k));arms(s,w,V3(S(s)*1,-.3,-.9));hand(s,V3(0,0,1),V3(0,-1,0));fist(s);place(D[s],grip(s),V3(1,0,0))
        tint({'pecho':.2+.8*k,'hombro':.15+.5*k,'triceps':.1+.3*k})
    return f,(rad(52),1.5,3.9,.85)
def ohp():
    bar=barbell()
    def f(k):
        base(V3(0,0,hc.z-.01),rad(-2),headup=rad(-2))
        for s in 'LR':legs(s,V3(S(s)*.15,ank.y,FZ),pole=V3(S(s)*.3,-1,.1),yaw=rad(12))
        sp=pb['upperarm01.L'].matrix.translation;b=V3(0,mix(sp.y-.2,sp.y-.03,k),mix(sp.z+.03,sp.z+A1+A2+.03,k));bar_at(bar,b);rack_grip(.3,b,V3(0,-1,0),V3(.7,-.6,-1),V3(0,.1,1))
        tint({'hombro':.2+.8*k,'triceps':.15+.45*k})
    return f,(rad(32),1.5,4.3,1.12)
def skull():
    CU,FR,CH,PL=mats();z=.56;banco(-.25,.95,z,CU,FR);e=empty();cyl(.014,1.0,0,CH,e)
    for s in (1,-1):cyl(.12,.045,s*.42,RU,e,.01);cyl(.122,.01,s*.42,OR,e)
    def f(k):
        base(V3(0,-.02,z+.01),rad(-90),rad(3),headup=rad(4))
        for s in 'LR':legs(s,V3(S(s)*.24,-.44,FZ),pole=V3(S(s)*.25,-.5,1),yaw=rad(14))
        sp=pb['upperarm01.L'].matrix.translation;a=rad(mix(4,100,k));t=rad(mix(6,14,k));el_=V3(0,sp.y+math.sin(t)*A1,sp.z+math.cos(t)*A1);fd=V3(0,math.sin(a),math.cos(a));b=el_+fd*(A2+.085);place(e,b)
        for s in 'LR':grab(s,b+V3(S(s)*.14,0,0),fd,V3(0,-math.cos(a),math.sin(a)),V3(S(s)*.25,-.3,1))
        tint({'triceps':.2+.8*k})
    return f,(rad(62),1.5,3.6,.75)
def rack(CU,FR,CH,h=2.42,y=.45):
    for s in (1,-1):tube((s*.62,y,0),(s*.62,y,h),.035,FR,True);tube((s*.62,y-.5,.03),(s*.62,y+.35,.03),.035,FR,True);tube((s*.62,y,h-.03),(s*.62,0,h-.03),.03,FR,True)
    tube((-.62,y,h-.03),(.62,y,h-.03),.03,FR,True);tube((-.62,y+.33,.03),(.62,y+.33,.03),.03,FR,True);tube((-.62,0,h-.03),(.62,0,h-.03),.017,CH);return V3(0,0,h-.03)
def pullup():
    CU,FR,CH,PL=mats();B_=rack(CU,FR,CH)
    def f(k):
        sh=B_.z-mix(A1+A2+.05,.13,k);tl=rad(mix(2,-12,k));d=V3(0,math.sin(-tl),math.cos(tl));top_=V3(0,mix(.02,.12,k),sh);h=top_-Quaternion((1,0,0),tl)@V3(0,0,sho.z-hc.z);base(h,tl,headup=rad(mix(6,-8,k)))
        for s in 'LR':ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,h+V3(S(s)*.08,.42,-L1-.08),V3(0,-1,-.1));setw('foot.'+s,Quaternion((1,0,0),rad(75))@rest['foot.'+s].to_quaternion())
        for s in 'LR':grab(s,V3(S(s)*.36,0,B_.z),V3(0,0,1),V3(0,-1,0),V3(S(s)*1,.1,-.6))
        tint({'espalda':.2+.8*k,'biceps':.15+.5*k})
    return f,(rad(150),1.9,4.9,1.5)
def legraise():
    CU,FR,CH,PL=mats();B_=rack(CU,FR,CH)
    def f(k):
        sh=B_.z-(A1+A2+.05);tl=rad(mix(0,-12,k));h=V3(0,.02,sh)-Quaternion((1,0,0),tl)@V3(0,0,sho.z-hc.z);base(h,tl,rad(mix(0,10,k)),headup=rad(8));a=rad(mix(4,88,k));d=V3(0,-math.sin(a),-math.cos(a))
        for s in 'LR':
            h_=pb['upperleg01.'+s].matrix.translation;ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,h_+d*(L1+L2-.02)+V3(-S(s)*.02,0,0),V3(0,-math.cos(a),math.sin(a)));setw('foot.'+s,Quaternion((1,0,0),rad(35)-a)@rest['foot.'+s].to_quaternion())
            grab(s,V3(S(s)*.3,0,B_.z),V3(0,0,1),V3(0,-1,0),V3(S(s)*1,.1,-.6))
        tint({'abdomen':.2+.8*k})
    return f,(rad(60),1.5,4.9,1.4)
def facepull():
    CU,FR,CH,PL=mats();lift=tower(-1.0,CH,FR,PL,side=-1,h=2.1);cy=1.62;tube((0,-1.0,cy),(0,-.88,cy),.02,FR);cyl(.05,.03,0,CU,(w:=empty()));w.location=(0,-.86,cy);cab=tube((0,0,0),(0,0,1),.005,metal('cable2',(.02,.02,.02),.5,0));RP=[tube((0,0,0),(0,0,1),.014,metal('soga',(.55,.5,.42),.8,0)) for _ in 'LR']
    def f(k):
        base(V3(0,.28,hc.z-.03),rad(mix(2,-6,k)),headup=rad(0))
        for s,y in zip('LR',(-.14,.2)):legs(s,V3(S(s)*.14,ank.y+.28+y,FZ),pole=V3(S(s)*.2,-1,.1),yaw=rad(8))
        sp=pb['upperarm01.L'].matrix.translation;n_=V3(0,mix(sp.y-.62,sp.y-.24,k),mix(cy-.02,sp.z+.15,k));link(cab,V3(0,-.86,cy),n_);lift(max(0,n_.y-sp.y+.62)*.9+.02)
        for s,r_ in zip('LR',RP):t=V3(S(s)*mix(.06,.27,k),mix(sp.y-.5,sp.y-.14,k),mix(sp.z+.08,sp.z+.16,k));grab(s,t,V3(-S(s)*.1,-1,.1+.5*k),V3(-S(s),0,-.2),V3(S(s)*1,.5,-.05));link(r_,n_,t+V3(S(s)*.04,.03,-.03))
        tint({'hombro':.2+.8*k,'espalda':.1+.35*k})
    return f,(rad(128),1.6,4.0,1.2)
def cablefly():
    CU,FR,CH,PL=mats();L_=[tower(.25,CH,FR,PL,x=s*1.25,h=2.15) for s in (1,-1)];C_=[tube((0,0,0),(0,0,1),.005,metal('cable2'+str(s),(.02,.02,.02),.5,0)) for s in (1,-1)];H_=[tube((0,0,0),(0,0,1),.015,RU) for _ in 'LR'];cy=1.75
    for s in (1,-1):cyl(.05,.03,0,CU,(w:=empty()));w.location=(s*1.2,.13,cy)
    def f(k):
        base(V3(0,.02,hc.z-.05),rad(14),headup=rad(8))
        for s,y in zip('LR',(-.28,.26)):legs(s,V3(S(s)*.1,ank.y+y,FZ+(.03 if y>0 else 0)),pole=V3(S(s)*.1,-1,.1),yaw=rad(6),pitch=rad(14 if y>0 else 0))
        a=rad(mix(78,4,k))
        for s,l,c_,h_ in zip('LR',L_,C_,H_):
            sp=pb['upperarm01.'+s].matrix.translation;c0=V3(0,sp.y,sp.z);t=V3(S(s)*.17,sp.y,sp.z-mix(.02,.2,k))+V3(S(s)*math.sin(a),-math.cos(a),0)*.5
            if abs(t.x)<.05 or S(s)*t.x<0:t.x=S(s)*.05
            if k>.9:pass
            t.x=S(s)*max(.045,S(s)*t.x-.13*k);d=V3(S(s)*math.sin(a),-math.cos(a),-.2);grab(s,t,d,V3(-S(s)*math.cos(a),-math.sin(a),0),V3(S(s)*1,.5,-.15));link(h_,t+V3(0,0,-.06),t+V3(0,0,.06));link(c_,V3(S(s)*1.2,.13,cy),t+V3(S(s)*.02,0,0));l(.45*k+.02)
        tint({'pecho':.2+.8*k,'hombro':.1+.2*k})
    return f,(rad(16),1.6,4.8,1.12)
def preacher():
    CU,FR,CH,PL=mats();z=.56;seat(z,CU,FR,.05);a=rad(42);box((.5,.08,.42),(0,-.36,1.0),(a,0,0),CU);tube((0,-.42,0),(0,-.42,.92),.035,FR,True);tube((0,.3,.03),(0,-.6,.03),.035,FR,True)
    for y in (-.6,.3):tube((-.25,y,.03),(.25,y,.03),.03,FR,True)
    e=empty();cyl(.014,1.0,0,CH,e)
    for s in (1,-1):cyl(.12,.045,s*.42,RU,e,.01);cyl(.122,.01,s*.42,OR,e)
    def f(k):
        base(V3(0,.05,z),rad(13),rad(6),headup=rad(8))
        for s in 'LR':legs(s,V3(S(s)*.26,-.36,FZ),pole=V3(S(s)*.4,-1,.8),yaw=rad(18))
        sp=pb['upperarm01.L'].matrix.translation;ad=V3(0,-math.sin(rad(48)),-math.cos(rad(48)));el_=V3(0,sp.y,sp.z)+ad*A1*.99;g=rad(mix(58,168,k));fd=V3(0,-math.sin(g),-math.cos(g));b=el_+fd*(A2+.085);place(e,b)
        for s in 'LR':grab(s,b+V3(S(s)*.16,0,0),fd,V3(0,-math.cos(g),math.sin(g)),V3(S(s)*.12,-.35,-1))
        tint({'biceps':.2+.8*k})
    return f,(rad(62),1.5,3.5,.95)
def bulgarian():
    CU,FR,CH,PL=mats();D={s:dumb() for s in 'LR'};box((.9,.32,.09),(0,.78,.42),(0,0,0),CU)
    for x in (-.35,.35):tube((x,.78,0),(x,.78,.38),.03,FR,True);tube((x,.6,.03),(x,.96,.03),.03,FR,True)
    def f(k):
        h=V3(0,mix(.0,.06,k),mix(hc.z-.05,knee.z+.1,k));base(h,rad(mix(5,16,k)),headup=rad(mix(2,10,k)));legs('L',V3(.1,-.2+ank.y,FZ),pole=V3(.1,-1,.1),yaw=rad(4))
        ik(['upperleg01.R','upperleg02.R'],['lowerleg01.R','lowerleg02.R'],L1,L2,V3(-.1,.70,.53),V3(0,-1,-.6));setw('foot.R',Quaternion((1,0,0),rad(72))@rest['foot.R'].to_quaternion())
        for s in 'LR':
            sp=pb['upperarm01.'+s].matrix.translation;w=sp+V3(S(s)*.07,-.02,-(A1+A2-.015));arms(s,w,V3(S(s)*.3,1,0));hand(s,V3(0,0,-1),V3(-S(s),0,0));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'cuadriceps':.2+.8*k,'gluteo':.2+.8*k})
    return f,(rad(62),1.3,4.0,.88)
def crunch():
    def f(k):
        z=.115;base(V3(0,.12,z),rad(-90),rad(mix(0,58,k)),headup=rad(mix(4,-24,k)))
        for s in 'LR':
            legs(s,V3(S(s)*.14,-.40,FZ),pole=V3(S(s)*.1,-.3,1),yaw=rad(6));hd=pb['head'].matrix.translation;q=pb['spine01'].matrix.to_quaternion();u_=q@V3(0,1,0);fr=u_.cross(V3(1,0,0));fr=-fr if fr.z<0 and k<.3 else fr
            t=hd+u_*.05+V3(S(s)*.13,0,0);arms(s,t,V3(S(s)*1,0,0)+u_*.5);hand(s,V3(-S(s)*.8,0,0)+u_*.5,V3(-S(s)*.5,0,0)-u_*.1+V3(0,-.3,.2))
        tint({'abdomen':.2+.8*k})
    return f,(rad(74),1.1,3.3,.32)
def plank():
    def f(k):
        sh=A1+.045;toe=V3(0,.98,.09);sl=sho.z-FZ;pitch=math.asin((sh-toe.z)/sl);u=.012*math.sin(k*math.pi);d=V3(0,-math.cos(pitch),math.sin(pitch));h=toe+d*(hc.z-FZ)+V3(0,0,u);base(h,rad(90)-pitch,rad(-1),headup=rad(20))
        for s in 'LR':
            ft=toe+V3(S(s)*.09,-.02,.02);ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,ft,V3(0,0,-1));setw('foot.'+s,Quaternion((1,0,0),rad(62))@rest['foot.'+s].to_quaternion());setw('toe1-1.'+s,Quaternion((1,0,0),rad(5))@rest['toe1-1.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;el_=V3(sp.x,sp.y+.02,.05);aim(['upperarm01.'+s,'upperarm02.'+s],el_-sp);e2=pb['lowerarm01.'+s].matrix.translation;aim(['lowerarm01.'+s,'lowerarm02.'+s],V3(-S(s)*.35,-1,0));hand(s,V3(-S(s)*.3,-1,0),V3(-S(s),0,-.2));fist(s,.7)
        tint({'abdomen':.55+.45*math.sin(k*math.pi),'gluteo':.3})
    return f,(rad(68),.9,3.4,.3)
def birddog():
    def f(k):
        h=V3(0,.2,L1+.06);base(h,rad(82),rad(3),headup=rad(mix(18,30,k)));sp0=pb['upperarm01.L'].matrix.translation.z
        for s in 'LR':
            h_=pb['upperleg01.'+s].matrix.translation;kn=V3(h_.x,h_.y+.0,.06)
            if s=='R':
                t=V3(h_.x,h_.y+.36,.07).lerp(V3(h_.x,h_.y+L1+L2-.02,h.z+.04),k);ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,t,V3(0,-.3,-1));setw('foot.'+s,Quaternion((1,0,0),rad(mix(150,92,k)))@rest['foot.'+s].to_quaternion())
            else:ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,V3(h_.x,h_.y+.36,.07),V3(0,-.3,-1));setw('foot.'+s,Quaternion((1,0,0),rad(150))@rest['foot.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;g=V3(sp.x+S(s)*.02,sp.y-.03,.05)
            if s=='L':t=g.lerp(V3(sp.x,sp.y-(A1+A2)*.96,sp.z+.06),k);arms(s,t,V3(S(s)*.3,.6,-.4));hand(s,V3(0,-1,mix(-.16,0,k)),V3(0,0,-1).lerp(V3(-S(s),0,-.2),k))
            else:arms(s,g,V3(S(s)*.3,1,0));hand(s,V3(S(s)*.1,-1,-.16),V3(0,0,-1))
        tint({'espalda':.15+.5*k,'gluteo':.2+.8*k})
    return f,(rad(72),1.0,3.9,.45)
def bike():
    CU,FR,CH,PL=mats();z=.86;box((.2,.26,.07),(0,.16,z-.06),(0,0,0),CU,.03);tube((0,.16,z-.08),(0,-.02,.3),.03,FR,True);tube((0,-.02,.3),(0,-.62,.34),.045,FR,True);tube((0,-.6,.3),(0,-.52,1.08),.03,FR,True);tube((-.22,-.56,1.1),(.22,-.56,1.1),.016,RU);tube((0,-.52,1.06),(0,-.56,1.1),.02,FR)
    for s in (1,-1):tube((s*.22,-.56,1.1),(s*.22,-.72,1.14),.018,RU)
    box((.16,.05,.11),(0,-.52,1.2),(rad(-25),0,0),PL,.012);fw=empty();cyl(.24,.05,0,PL,fw,.01);cyl(.245,.012,0,OR,fw);fw.location=(0,-.64,.3)
    for y in (-.85,.35):tube((-.26,y,.03),(.26,y,.03),.03,FR,True)
    tube((0,-.85,.03),(0,.35,.03),.03,FR,True);tube((0,-.02,.03),(0,-.02,.3),.03,FR,True);c0=V3(0,-.1,.33);CR={s:(tube((0,0,0),(0,0,1),.014,CH),box((.1,.09,.02),(0,0,0),(0,0,0),PL,.006)) for s in 'LR'}
    def f(k,g=[0]):
        a0=2*math.pi*(g[0]%NF)/NF;g[0]+=1;base(V3(0,.16,z),rad(26),rad(6),headup=rad(20))
        for s in 'LR':
            a=a0+(0 if s=='L' else math.pi);p=c0+V3(S(s)*.1,-math.cos(a)*.16,-math.sin(a)*.16);link(CR[s][0],c0+V3(S(s)*.05,0,0),p-V3(S(s)*.03,0,0));CR[s][1].location=p;legs(s,p+V3(0,.1,.03+FZ-.02),pole=V3(S(s)*.05,-1,.3),pitch=rad(8))
            grab(s,V3(S(s)*.22,-.6,1.115),V3(0,-1,-.15),V3(0,-.1,-1),V3(S(s)*.5,.3,-1));
        tint({'cuadriceps':.75,'gluteo':.45,'gemelo':.5})
    return f,(rad(62),1.35,4.0,.86)

# ---- tercera tanda
ZN['trapecio']=sm(Z,sho.z-.09,sho.z-.02)*sm(-Z,-sho.z-.17,-sho.z-.11)*sm(-X,-.19,-.12)*sm(N[:,1]+.5*N[:,2],.0,.45)
def cardio():
    CU,FR,CH,PL=mats();d=.17;box((.62,1.55,.1),(0,0,d-.06),(0,0,0),FR,.02);box((.46,1.5,.012),(0,0,d-.004),(0,0,0),CU,.003)
    for s in (1,-1):tube((s*.31,-.68,.1),(s*.31,-.86,1.12),.028,FR,True);tube((s*.31,-.84,1.02),(s*.31,-.42,.98),.018,RU)
    box((.66,.07,.26),(0,-.87,1.2),(rad(-22),0,0),PL,.02);tube((-.31,-.8,1.04),(.31,-.8,1.04),.018,RU)
    def f(k,g=[0]):
        p=(g[0]%NF)/NF;g[0]+=1;top=L1+L2+FZ+d;base(V3(0,.03,top-.045-.012*math.cos(4*math.pi*p)),rad(4),headup=rad(3))
        for s in 'LR':
            u=(p+(0 if s=='L' else .5))%1;st=.3
            if u<.55:v=u/.55;y=mix(-st,st,v);z=0;pt=rad(mix(-12,0,min(1,v*6)) if v<.17 else mix(0,24,max(0,(v-.7)/.3)))
            else:v=(u-.55)/.45;e_=v*v*(3-2*v);y=mix(st,-st,e_);z=.11*math.sin(math.pi*v);pt=rad(mix(24,-12,v))
            legs(s,V3(S(s)*.09,ank.y+y,FZ+d+z+max(0,math.sin(pt))*.1),pole=V3(S(s)*.05,-1,.1),pitch=pt,yaw=rad(4))
            sw=math.cos(2*math.pi*(p+(.5 if s=='L' else 0)));sp=pb['upperarm01.'+s].matrix.translation;e=rad(24*sw);el=sp+V3(S(s)*.05,-math.sin(e),-math.cos(e)).normalized()*A1;f2=e+rad(58+14*sw);w=el+V3(-S(s)*.05,-math.sin(f2),-math.cos(f2)).normalized()*A2;arms(s,w,V3(S(s)*.2,1,-.3));hand(s,(w-el).normalized(),V3(-S(s),0,0));fist(s,.8)
        tint({'cuadriceps':.55,'gemelo':.6,'gluteo':.4})
    return f,(rad(58),1.45,4.7,1.0)
def stretch():
    def f(k):
        pi_=rad(mix(2,104,k));base(V3(0,mix(0,.13,k),hc.z-.012),pi_,rad(mix(0,26,k)),headup=rad(mix(0,-16,k)))
        for s in 'LR':
            legs(s,V3(S(s)*.1,ank.y,FZ),pole=V3(S(s)*.1,-1,.1),yaw=rad(4));sp=pb['upperarm01.'+s].matrix.translation;up_=sp+V3(S(s)*.06,-.02,-(A1+A2-.02));dn=V3(S(s)*.12,ank.y-.17,max(.14,sp.z-(A1+A2)*.97));t=up_.lerp(dn,ss(k));v=t-sp;t=sp+v*min(1,(A1+A2-.01)/v.length);arms(s,t,V3(S(s)*.5,.5,0));hand(s,(t-sp).normalized(),V3(-S(s),0,0))
        tint({'femoral':.2+.8*k,'espalda':.1+.4*k,'gemelo':.1+.4*k})
    return f,(rad(68),1.25,4.2,.92)
def catcow():
    def f(k):
        b=mix(-26,34,k);h=V3(0,.22,L1+.06);base(h,rad(82)-rad(b)*.5,rad(b),headup=rad(mix(38,-22,k)))
        for s in 'LR':
            h_=pb['upperleg01.'+s].matrix.translation;ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,V3(h_.x,h_.y+.36,.07),V3(0,-.3,-1));setw('foot.'+s,Quaternion((1,0,0),rad(150))@rest['foot.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;arms(s,V3(S(s)*.2,sp.y-.02,.05),V3(S(s)*.3,1,0));hand(s,V3(S(s)*.1,-1,-.16),V3(0,0,-1))
        tint({'espalda':.2+.8*k,'abdomen':.15+.5*k})
    return f,(rad(78),1.0,3.7,.45)
def dbrow():
    CU,FR,CH,PL=mats();D=dumb();z=.5;box((.3,1.2,.09),(.13,-.05,z-.045),(0,0,0),CU)
    for y in (-.45,.35):tube((.13,y,0),(.13,y,z-.08),.03,FR,True);tube((-.1,y,.03),(.36,y,.03),.03,FR,True)
    def f(k):
        h=V3(.01,.3,hc.z-.06);base(h,rad(74),rad(4),headup=rad(28));hl=pb['upperleg01.L'].matrix.translation
        ik(['upperleg01.L','upperleg02.L'],['lowerleg01.L','lowerleg02.L'],L1,L2,V3(.13,hl.y+.37,z+.07),V3(0,-.5,-1));setw('foot.L',Quaternion((1,0,0),rad(150))@rest['foot.L'].to_quaternion())
        legs('R',V3(-.2,ank.y+.34,FZ),pole=V3(-.2,-1,.1),yaw=rad(12));sl=pb['upperarm01.L'].matrix.translation;arms('L',V3(.16,sl.y-.05,z+.05),V3(.5,1,0));hand('L',V3(.1,-1,-.16),V3(0,0,-1))
        sp=pb['upperarm01.R'].matrix.translation;lo=sp+V3(-.02,-.05,-(A1+A2-.02));hi=V3(sp.x-.05,sp.y+.2,sp.z-.19);t=lo.lerp(hi,k);arms('R',t,V3(-.25,1,.9));hand('R',V3(0,-.25*k,-1),V3(1,0,0));fist('R');place(D,grip('R'),V3(0,1,0))
        tint({'espalda':.2+.8*k,'biceps':.15+.45*k})
    return f,(rad(-62),1.45,3.9,.8)
def shrug():
    D={s:dumb() for s in 'LR'}
    def f(k):
        base(V3(0,0,hc.z-.01),rad(1),headup=rad(0))
        for s in 'LR':
            legs(s,V3(S(s)*.13,ank.y,FZ),pole=V3(S(s)*.3,-1,.1),yaw=rad(10));a=-rad(15*k)*S(s);spin('clavicle.'+s,Quaternion((0,1,0),a));spin('shoulder01.'+s,Quaternion((0,1,0),a*.7))
            sp=pb['upperarm01.'+s].matrix.translation;w=sp+V3(S(s)*.07,-.01,-(A1+A2-.012));arms(s,w,V3(S(s)*.3,1,0));hand(s,V3(0,0,-1),V3(-S(s),0,0));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'trapecio':.2+.8*k})
    return f,(rad(150),1.6,3.1,1.28)
def goblet():
    D=dumb()
    def f(k):
        h=V3(0,mix(0,.27,k),mix(hc.z-.02,knee.z+.03,k));base(h,rad(mix(3,26,k)),rad(mix(0,3,k)),headup=rad(mix(2,16,k)))
        for s in 'LR':legs(s,V3(S(s)*.22,ank.y,FZ),V3(S(s)*.55,-1,.1),yaw=rad(24))
        q=pb['spine01'].matrix.to_quaternion();u_=(q@V3(0,1,0)).normalized();fr=V3(0,-u_.z,u_.y).normalized();m_=(pb['upperarm01.L'].matrix.translation+pb['upperarm01.R'].matrix.translation)/2;c_=m_+fr*.25-u_*.07;place(D,c_,u_)
        for s in 'LR':grab(s,c_+V3(S(s)*.055,0,0)+u_*.03,(u_+fr*.25).normalized(),V3(-S(s),0,0),V3(S(s)*.35,0,0)-u_)
        tint({'cuadriceps':.2+.8*k,'gluteo':.2+.8*k})
    return f,(rad(36),1.3,3.9,.95)
f,(ang,cz_,dist,tz)=dict(squat=squat,pushup=pushup,curl=curl,lunge=lunge,dbpress=dbpress,lateral=lateral,pulldown=pulldown,legext=legext,legpress=legpress,chestpress=chestpress,bench=bench,deadlift=deadlift,rdl=rdl,row=row,hipthrust=hipthrust,pushdown=pushdown,cablerow=cablerow,pecdeck=pecdeck,legcurl=legcurl,abductor=abductor,calf=calf,incline=incline,ohp=ohp,skull=skull,pullup=pullup,legraise=legraise,facepull=facepull,cablefly=cablefly,preacher=preacher,bulgarian=bulgarian,crunch=crunch,plank=plank,birddog=birddog,bike=bike,cardio=cardio,stretch=stretch,catcow=catcow,dbrow=dbrow,shrug=shrug,goblet=goblet)[EX]()
# ---- luces, piso y cámara
def light(nm,loc,e,size,col=(1,1,1)):
    l=bpy.data.lights.new(nm,'AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new(nm,l);o.location=loc;o.rotation_euler=(V3(0,0,-1.1)-V3(*loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
light('luz',(1.6,-3,3.6),235,2.2);light('borde',(-2.6,1.8,2.6),190,1.2,(1,.85,.7));light('borde2',(2.8,2,2.4),210,1.2,(.7,.8,1));light('relleno',(-2.6,-2.8,1.6),110,2.4)
bpy.ops.mesh.primitive_plane_add(size=30);pl=bpy.context.object;pm=metal('piso',(.02,.02,.024),.6,0);t=pm.node_tree;br=t.nodes.new('ShaderNodeTexBrick');br.offset=0;br.inputs['Color1'].default_value=(.030,.030,.036,1);br.inputs['Color2'].default_value=(.036,.036,.043,1);br.inputs['Mortar'].default_value=(.014,.014,.018,1);br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.6;br.inputs['Row Height'].default_value=.6;br.inputs['Mortar Size'].default_value=.008;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],br.inputs[0]);t.links.new(br.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);pl.data.materials.append(pm)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.011,.011,.014,1)
c=bpy.data.cameras.new('c');c.lens=58;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;
def orbit(k):
    a=ang+rad(16)*(k-.5);co.location=(dist*math.sin(a),-dist*math.cos(a),cz_);co.rotation_euler=(V3(0,dict(legext=-.28,legpress=.12,pulldown=-.2,chestpress=.1,bench=.3,hipthrust=.02,cablerow=-.3,legcurl=-.02,abductor=.12,pushdown=-.25,calf=-.2,pecdeck=.12,deadlift=.08,rdl=.06,row=.0,incline=.15,skull=.3,facepull=-.25,cablefly=0,preacher=-.12,bulgarian=.2,crunch=.05,plank=.1,birddog=.05,bike=-.15,cardio=-.1,stretch=-.02,catcow=.1,dbrow=.1,shrug=0,goblet=.05).get(EX,.05),tz)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'
def gpu():
    # usa la tarjeta gráfica si hay; si no, sigue con el procesador
    pf=bpy.context.preferences.addons['cycles'].preferences
    for t_ in ('OPTIX','CUDA'):
        try:
            pf.compute_device_type=t_;pf.get_devices();ds=[d for d in pf.devices if d.type==t_]
            if ds:
                for d in pf.devices:d.use=d.type==t_
                sc.cycles.device='GPU';return t_+' '+ds[0].name
        except Exception:pass
    return 'PROCESADOR'
print('PINTA CON',gpu(),flush=True)
sc.cycles.samples=SP;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4;sc.render.use_persistent_data=True;sc.render.resolution_x=WI;sc.render.resolution_y=WI*2//3;c.sensor_fit='VERTICAL';c.sensor_height=36;sc.view_settings.view_transform='Standard'
os.makedirs(R+'cuadros/'+EX,exist_ok=True);t0=time.time()
for i in range(NF):
    kk=(1-math.cos(math.pi*i/max(1,NF-1)))/2;f(kk);orbit(.5 if EX in('bike','cardio') else kk);sc.render.filepath=f'{R}cuadros/{EX}/{i:02d}.png';bpy.ops.render.render(write_still=True)
print('seg',round(time.time()-t0,1))
