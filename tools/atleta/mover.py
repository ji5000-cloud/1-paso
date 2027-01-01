# mover.py ejercicio cuadros ancho muestras: pinta una vuelta (k 0→1) en out/<ejercicio>/NN.png
import bpy,sys,math,os,time
import numpy as np
from mathutils import Vector,Matrix,Quaternion
R='/tmp/claude-0/s/311770458818/scratchpad/tresd/';EX,NF,WI,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.open_mainfile(filepath=R+'atleta.blend');sc=bpy.context.scene;ao=bpy.data.objects['rig'];bo=bpy.data.objects['cuerpo'];pb=ao.pose.bones;B=ao.data.bones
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
    for j,a in ((1,25),(2,35),(3,40)):
        b=f'finger1-{j}.{s}';d=pb[b].matrix.to_quaternion()@V3(0,1,0);ax=d.cross(n).normalized();spin(b,Quaternion(ax,rad(a*c)))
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
 'hombro':sm(AR,.3,.6)*sm(-al,-.34,-.2)*sm(N[:,2]+abs(N[:,0]),.3,.7),
 'cuadriceps':sm(-N[:,1],.0,.4)*sm(Z,knee.z+.04,knee.z+.1)*sm(-Z,-hc.z,-hc.z+.05),'femoral':sm(N[:,1],.0,.4)*sm(Z,knee.z+.02,knee.z+.1)*sm(-Z,-hc.z,-hc.z+.05),
 'gemelo':sm(N[:,1],.0,.45)*sm(Z,knee.z-.28,knee.z-.2)*sm(-Z,-knee.z+.03,-knee.z+.08),
 'espalda':sm(N[:,1],.1,.5)*sm(Z,cz-.2,cz-.1)*sm(-Z,-cz-.1,-cz)*(1-sm(AR,.3,.7)),
 'abdomen':sm(-N[:,1],.2,.6)*sm(Z,hc.z+.1,hc.z+.14)*sm(-Z,-cz+.06,-cz+.1)*sm(-X,-.12,-.09)}
def tint(w):
    m=np.zeros(n)
    for k,v in w.items():m=np.maximum(m,ZN[k]*v)
    bo.data.attributes['mu'].data.foreach_set('value',m*.75);bo.data.update()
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
        tint({'cuadriceps':.5+.5*k})
    return f,(rad(52),1.3,3.75,.98)
def pushup():
    def f(k):
        sh=mix(A1+A2+.075,.23,k);body=hc.z-FZ+.0;toe=V3(0,.98,.09);sl=(sho.z-FZ);pitch=math.asin((sh-toe.z)/sl);d=V3(0,-math.cos(pitch),math.sin(pitch));h=toe+d*body
        base(h,rad(90)-pitch,rad(-2),headup=rad(28))
        for s in 'LR':
            ft=toe+V3(S(s)*.09,-.02,.02);ik(['upperleg01.'+s,'upperleg02.'+s],['lowerleg01.'+s,'lowerleg02.'+s],L1,L2,ft,V3(0,0,-1));setw('foot.'+s,Quaternion((1,0,0),rad(62))@rest['foot.'+s].to_quaternion());setw('toe1-1.'+s,Quaternion((1,0,0),rad(5))@rest['toe1-1.'+s].to_quaternion())
            sp=pb['upperarm01.'+s].matrix.translation;hy=toe.y-math.cos(math.asin((A1+A2+.075-toe.z)/sl))*sl
            arms(s,V3(S(s)*.27,hy+.02,.045),V3(S(s)*.8,1,.2));hand(s,V3(S(s)*.1,-1,-.06),V3(0,0,-1))
        tint({'pecho':.5+.5*k,'triceps':.45+.45*k})
    return f,(rad(64),.95,3.3,.33)
def curl():
    D={s:dumb() for s in 'LR'}
    def f(k):
        base(V3(0,0,hc.z-.01),rad(1),headup=rad(0))
        for s in 'LR':
            legs(s,V3(S(s)*.15,ank.y,FZ),pole=V3(S(s)*.35,-1,.1),yaw=rad(12));sp=pb['upperarm01.'+s].matrix.translation;el=sp+V3(S(s)*.07,-.02+ -.05*k,-1).normalized()*A1;a=rad(mix(12,132,k));w=el+V3(S(s)*.05,-math.sin(a),-math.cos(a)).normalized()*A2
            arms(s,w,V3(S(s)*.1,1,-.3));fw=(w-el).normalized();hand(s,fw,Quaternion((1,0,0),0)@(V3(0,-math.cos(a),math.sin(a)) if 1 else None));fist(s);place(D[s],grip(s),V3(1,0,0))
        tint({'biceps':.5+.5*k})
    return f,(rad(30),1.4,3.55,1.02)
def lunge():
    D={s:dumb() for s in 'LR'}
    def f(k):
        h=V3(0,mix(.02,.08,k),mix(hc.z-.17,knee.z+.06,k));base(h,rad(mix(2,7,k)),headup=rad(3))
        legs('L',V3(.1,ank.y-.42,FZ),V3(.05,-1,.1))
        t=V3(-.1,ank.y+.66,FZ+.1);ik(['upperleg01.R','upperleg02.R'],['lowerleg01.R','lowerleg02.R'],L1,L2,t,V3(0,-1,-.4));setw('foot.R',Quaternion((1,0,0),rad(mix(42,55,k)))@rest['foot.R'].to_quaternion())
        for s in 'LR':
            sp=pb['upperarm01.'+s].matrix.translation;w=sp+V3(S(s)*.1,0,-1).normalized()*(A1+A2-.02);arms(s,w,V3(0,1,0));hand(s,V3(0,0,-1),V3(-S(s),0,0));fist(s);place(D[s],grip(s),V3(0,1,0))
        tint({'cuadriceps':.5+.5*k})
    return f,(rad(62),1.25,3.75,.93)
f,(ang,cz_,dist,tz)=dict(squat=squat,pushup=pushup,curl=curl,lunge=lunge)[EX]()
# ---- luces, piso y cámara
def light(nm,loc,e,size,col=(1,1,1)):
    l=bpy.data.lights.new(nm,'AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new(nm,l);o.location=loc;o.rotation_euler=(V3(0,0,.8)-V3(*loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
light('luz',(2.4,-2.6,3.4),210,1.3);light('borde',(-2.6,1.6,2.4),330,1,(1,.55,.25));light('borde2',(2.6,2.4,2.2),200,1,(.35,.55,1));light('relleno',(-2.5,-3,1.2),45,2)
bpy.ops.mesh.primitive_plane_add(size=30);pl=bpy.context.object;pl.data.materials.append(metal('piso',(.03,.022,.025),.62,0))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.0035,.002,.0025,1)
c=bpy.data.cameras.new('c');c.lens=58;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;co.location=(dist*math.sin(ang),-dist*math.cos(ang),cz_);co.rotation_euler=(V3(0,.05,tz)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=SP;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4;sc.render.use_persistent_data=True;sc.render.resolution_x=WI;sc.render.resolution_y=WI;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
os.makedirs(R+'out/'+EX,exist_ok=True);t0=time.time()
for i in range(NF):
    f((1-math.cos(math.pi*i/max(1,NF-1)))/2);sc.render.filepath=f'{R}out/{EX}/{i:02d}.png';bpy.ops.render.render(write_still=True)
print('seg',round(time.time()-t0,1))
