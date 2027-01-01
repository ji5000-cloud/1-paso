# mover.py ejercicio cuadros ancho muestras: pinta una vuelta (k 0→1) en out/<ejercicio>/NN.png
import bpy,sys,math,os,time
import numpy as np
from mathutils import Vector,Matrix,Quaternion
R='/tmp/claude-0/s/311770458818/scratchpad/tresd/';EX,NF,WI,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.open_mainfile(filepath=R+'maniqui5.blend');sc=bpy.context.scene;ao=bpy.data.objects['rig'];bo=bpy.data.objects['cuerpo'];pb=ao.pose.bones;B=ao.data.bones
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
so=bpy.data.objects['short'];sn=len(so.data.vertices);SC=np.zeros(sn*3);so.data.vertices.foreach_get('co',SC);SC=SC.reshape(-1,3);SN=np.zeros(sn*3);so.data.vertices.foreach_get('normal',SN);SN=SN.reshape(-1,3)
SZ={'cuadriceps':sm(-SN[:,1],.0,.45)*sm(-SC[:,2],-hc.z-.01,-hc.z+.06)*sm(abs(SC[:,0]),.02,.05),'femoral':sm(SN[:,1],.0,.45)*sm(-SC[:,2],-hc.z+.1,-hc.z+.16),'gluteo':sm(SN[:,1],.1,.5)*sm(SC[:,2],hc.z-.13,hc.z-.08)*sm(-SC[:,2],-hc.z-.1,-hc.z-.05)*sm(abs(SC[:,0]),.005,.03)}
ss=lambda v:v*v*(3-2*v)
def tint(w):
    m=np.zeros(n);q=np.zeros(sn)
    for k,v in w.items():
        if k in ZN:m=np.maximum(m,ss(np.clip(ZN[k]*1.35,0,1))*v)
        if k in SZ:q=np.maximum(q,ss(SZ[k])*v)
    bo.data.attributes['mu'].data.foreach_set('value',m);bo.data.update();so.data.attributes['mu'].data.foreach_set('value',q);so.data.update()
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
        sh=mix(A1+A2+.075,.23,k);body=hc.z-FZ+.0;toe=V3(0,.98,.09);sl=(sho.z-FZ);pitch=math.asin((sh-toe.z)/sl);d=V3(0,-math.cos(pitch),math.sin(pitch));h=toe+d*body
        base(h,rad(90)-pitch,rad(-2),headup=rad(28))
        for s in 'LR':
            ft=toe+V3(S(s)*.09,-.02,.02);ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,ft,V3(0,0,-1));setw('foot.'+s,Quaternion((1,0,0),rad(62))@rest['foot.'+s].to_quaternion());setw('toe1-1.'+s,Quaternion((1,0,0),rad(5))@rest['toe1-1.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;hy=toe.y-math.cos(math.asin((A1+A2+.075-toe.z)/sl))*sl
            arms(s,V3(S(s)*.27,hy+.02,.045),V3(S(s)*.8,1,.2));hand(s,V3(S(s)*.1,-1,-.06),V3(0,0,-1))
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
    return f,(rad(30),1.4,3.75,.99)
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
    return f,(rad(20),1.7,3.85,.93)
def lateral():
    D={s:dumb() for s in 'LR'}
    def f(k):
        base(V3(0,0,hc.z-.01),rad(3),headup=rad(1))
        for s in 'LR':
            legs(s,V3(S(s)*.15,ank.y,FZ),pole=V3(S(s)*.35,-1,.1),yaw=rad(12));sp=pb['upperarm01.'+s].matrix.translation;a=rad(mix(12,88,k));d=V3(S(s)*math.sin(a),-.16,-math.cos(a)).normalized();arms(s,sp+d*(A1+A2-.03),V3(0,1,-.2));d=(pb['wrist.'+s].matrix.translation-pb['lowerarm01.'+s].matrix.translation).normalized();hand(s,d,V3(-S(s)*math.cos(a),0,-math.sin(a)));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'hombro':.2+.8*k})
    return f,(rad(14),1.35,3.9,1.0)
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
f,(ang,cz_,dist,tz)=dict(squat=squat,pushup=pushup,curl=curl,lunge=lunge,dbpress=dbpress,lateral=lateral,pulldown=pulldown,legext=legext,legpress=legpress,chestpress=chestpress)[EX]()
# ---- luces, piso y cámara
def light(nm,loc,e,size,col=(1,1,1)):
    l=bpy.data.lights.new(nm,'AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new(nm,l);o.location=loc;o.rotation_euler=(V3(0,0,.8)-V3(*loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
light('luz',(1.6,-3,3.6),120,2.2);light('borde',(-2.6,1.8,2.6),170,1.2,(1,.85,.7));light('borde2',(2.8,2,2.4),170,1.2,(.7,.8,1));light('relleno',(-2.6,-2.8,1.6),55,2.4)
bpy.ops.mesh.primitive_plane_add(size=30);pl=bpy.context.object;pm=metal('piso',(.02,.02,.024),.6,0);t=pm.node_tree;br=t.nodes.new('ShaderNodeTexBrick');br.offset=0;br.inputs['Color1'].default_value=(.012,.012,.016,1);br.inputs['Color2'].default_value=(.015,.015,.02,1);br.inputs['Mortar'].default_value=(.004,.004,.006,1);br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.6;br.inputs['Row Height'].default_value=.6;br.inputs['Mortar Size'].default_value=.008;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],br.inputs[0]);t.links.new(br.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);pl.data.materials.append(pm)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.0012,.0012,.0016,1)
c=bpy.data.cameras.new('c');c.lens=58;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;
def orbit(k):
    a=ang+rad(16)*(k-.5);co.location=(dist*math.sin(a),-dist*math.cos(a),cz_);co.rotation_euler=(V3(0,dict(legext=-.28,legpress=.12,pulldown=-.2,chestpress=.1).get(EX,.05),tz)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=SP;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4;sc.render.use_persistent_data=True;sc.render.resolution_x=WI;sc.render.resolution_y=WI;sc.view_settings.view_transform='Standard'
os.makedirs(R+'out5/'+EX,exist_ok=True);t0=time.time()
for i in range(NF):
    kk=(1-math.cos(math.pi*i/max(1,NF-1)))/2;f(kk);orbit(kk);sc.render.filepath=f'{R}out5/{EX}/{i:02d}.png';bpy.ops.render.render(write_still=True)
print('seg',round(time.time()-t0,1))
