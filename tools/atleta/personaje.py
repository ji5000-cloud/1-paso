import os
DI='persona'  # personaje del dueño: polera, short con franja, calzas, reloj
MANI=DI in('gris','grafito')
# Arma el atleta (cuerpo, short, pelo, esqueleto) y lo guarda en maniqui5.blend
import bpy,json,math,random,sys
import numpy as np
from mathutils import Vector,Matrix,noise
D='/tmp/claude-0/s/311770458818/scratchpad/tresd/mh/makehuman/data/'
V=[];F=[];g=None
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l[2:].strip()
    elif l.startswith('f '):F.append((g,[int(x.split('/')[0])-1 for x in l.split()[1:]]))
V=np.array(V)
def target(path,w):
    for l in open(D+'targets/'+path+'.target'):
        if l[0]=='#' or not l.strip():continue
        i,x,y,z=l.split();V[int(i)]+=np.array([float(x),float(y),float(z)])*w
target('macrodetails/caucasian-male-young',.5);target('macrodetails/african-male-young',.25);target('macrodetails/asian-male-young',.25)
target('macrodetails/universal-male-young-maxmuscle-averageweight',.8);target('macrodetails/universal-male-young-averagemuscle-averageweight',.2)
target('macrodetails/height/male-young-maxmuscle-averageweight-maxheight',.35)
target('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.8)
for s in 'lr':
    for n,w in (('upperarm-muscle-incr',.95),('upperarm-shoulder-muscle-incr',.6),('lowerarm-muscle-incr',.8),('upperleg-muscle-incr',.6),('lowerleg-muscle-incr',.95)):target(f'armslegs/{s}-{n}',w)
for n,w in (('torso/torso-muscle-pectoral-incr',.6),('torso/torso-muscle-dorsi-incr',.45),('torso/torso-vshape-incr',.15),('stomach/stomach-tone-incr',.5),('hip/hip-scale-horiz-decr',.25)):target(n,w)
E_=[('head/head-invertedtriangular',.55),('head/head-oval',.3),('head/head-age-decr',.7),('chin/chin-width-decr',.6),('chin/chin-triangle',.45),('chin/chin-height-decr',.9),('mouth/mouth-trans-up',.75),('mouth/mouth-trans-backward',.25),('chin/chin-bones-incr',.35),('chin/chin-prominent-incr',.2),('nose/nose-scale-vert-decr',.15),('nose/nose-hump-decr',.3),('nose/nose-nostrils-angle-up',.2),('nose/nose-scale-depth-decr',.15),('nose/nose-scale-horiz-decr',1.1),('nose/nose-flaring-decr',.7),('nose/nose-point-width-decr',.6),('nose/nose-point-up',.35),('nose/nose-nostrils-width-decr',.4),('mouth/mouth-angles-up',1.1),('mouth/mouth-scale-horiz-incr',.25),('neck/neck-scale-horiz-incr',.3),('cheek/l-cheek-volume-decr',.35),('cheek/r-cheek-volume-decr',.35),('mouth/mouth-lowerlip-volume-decr',.6),('mouth/mouth-upperlip-volume-decr',.6),('mouth/mouth-lowerlip-height-decr',.6),('mouth/mouth-upperlip-height-decr',.6)]
for q in 'lr':E_+=[(f'eyes/{q}-eye-scale-incr',2.0),(f'eyes/{q}-eye-height2-incr',1.5),(f'eyes/{q}-eye-height1-incr',.8),(f'eyes/{q}-eye-height3-incr',.8),(f'eyes/{q}-eye-bag-decr',1.2),(f'ears/{q}-ear-wing-decr',.3)]
for n,w in E_:target(n,w)
# cabeza un poco más grande, como en el dibujo
_sk=json.load(open(D+'rigs/default.mhskel'))['joints'];nk=V[_sk['neck01____head']].mean(0);hd_=V[_sk['head____head']].mean(0);k_=np.clip((V[:,1]-nk[1])/(hd_[1]-nk[1]+.25),0,1);k_=k_*k_*(3-2*k_)*(abs(V[:,0])<1.6);V=V+(V-np.array([0,hd_[1]-.1,hd_[2]]))*(.17*k_)[:,None]
W=json.load(open(D+'rigs/default_weights.mhw'))['weights'];mx=max(i for v in W.values() for i,_ in v);print('pesos hasta',mx,'de',len(V))
sk=json.load(open(D+'rigs/default.mhskel'));J={k:V[v].mean(0) for k,v in sk['joints'].items()}
floor=V[[i for n,f in F if n=='body' for i in f],1].min()
cv=lambda p:Vector((p[0]*.1,-p[2]*.1,(p[1]-floor)*.1))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def mesh(name,faces,P):
    used=sorted({i for f in faces for i in f});m={v:i for i,v in enumerate(used)};me=bpy.data.meshes.new(name);me.from_pydata([P[i] for i in used],[],[[m[i] for i in f] for f in faces]);me.update()
    for p in me.polygons:p.use_smooth=True
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
    wg={v:m[v] for v in used}
    for b,l in W.items():
        l=[(wg[i],w) for i,w in l if i in wg]
        if l:
            vg=o.vertex_groups.new(name=b)
            for i,w in l:vg.add([i],w,'REPLACE')
    return o,used
P=[cv(p) for p in V]
body=[f for n,f in F if n=='body'];tights=[f for n,f in F if n=='helper-tights']
hipz=cv(J['upperleg01.L____head']).z;kneez=cv(J['lowerleg01.L____head']).z
legz=lambda f:sum(P[i].z for i in f)/len(f)
top=hipz+.10;bot=hipz-(hipz-kneez)*.74;hem=hipz+.055
short=[f for f in tights if max(P[i].z for i in f)>bot and min(P[i].z for i in f)<top and abs(sum(P[i].x for i in f)/len(f))<.24]
# lo que tapa el short no se dibuja
cover=[f for f in body if not (legz(f)>bot+.05 and max(P[i].z for i in f)<hem and abs(sum(P[i].x for i in f)/len(f))<.24)]
bo,used=mesh('cuerpo',cover,P)
import bmesh
def corta(o,z,abajo,sel=lambda v:True):
    # corte parejo con un plano horizontal
    bm=bmesh.new();bm.from_mesh(o.data);vs=[v for v in bm.verts if sel(v.co)];st_=set(vs);ge=vs+[e for e in bm.edges if all(v in st_ for v in e.verts)]+[f for f in bm.faces if all(v in st_ for v in f.verts)]
    bmesh.ops.bisect_plane(bm,geom=ge,plane_co=(0,0,z),plane_no=(0,0,1),clear_inner=abajo,clear_outer=not abajo);bm.to_mesh(o.data);bm.free();o.data.update()
corta(bo,hem,True,lambda c:abs(c.x)<.25 and c.z>hipz-.06)
# más resolución y músculos más marcados: se exagera lo que ya sobresale y se tallan abdomen, pecho y espalda
bpy.context.view_layer.objects.active=bo;md=bo.modifiers.new('fino','SUBSURF');md.levels=1;bpy.ops.object.modifier_apply(modifier='fino')
me=bo.data;n=len(me.vertices);C=np.zeros(n*3);me.vertices.foreach_get('co',C);C=C.reshape(-1,3);E=np.zeros(len(me.edges)*2,int);me.edges.foreach_get('vertices',E);E=E.reshape(-1,2)
neckz=cv(J['neck01____head']).z;wr=abs(cv(J['wrist.L____head']).x);ank=cv(J['foot.L____head']).z
deg=np.bincount(E.ravel(),minlength=n)[:,None].clip(1);Q=C.copy()
for _ in range(26):
    A=np.zeros_like(Q);np.add.at(A,E[:,0],Q[E[:,1]]);np.add.at(A,E[:,1],Q[E[:,0]]);Q=.5*Q+.5*A/deg
bd=np.zeros(n,bool);cnt=np.zeros(n,int)
for f in me.polygons:
    for k in f.edge_keys:pass
ec=np.zeros(len(me.edges),int)
for l in me.loops:ec[l.edge_index]+=1
bd[E[ec==1].ravel()]=True
fade=np.clip((neckz+.02-C[:,2])/.06,0,1)*np.clip((wr-.03-abs(C[:,0]))/.05,0,1)*np.clip((C[:,2]-ank-.05)/.08,0,1)*(~bd)
D3=(C-Q)*fade[:,None];Q=C.copy()
for _ in range(7):
    A=np.zeros_like(Q);np.add.at(A,E[:,0],Q[E[:,1]]);np.add.at(A,E[:,1],Q[E[:,0]]);Q=.5*Q+.5*A/deg
C=C+D3*.42+(C-Q)*fade[:,None]*.35
me.vertices.foreach_set('co',C.ravel());me.update()
N=np.zeros(n*3);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
x,y,z=abs(C[:,0]),C[:,1],C[:,2];ga=lambda d,s:np.exp(-(d/s)**2);sm=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
chest=cv(J['spine01____head']).z;nav=hipz+.13;ribs=chest-.06;fr=np.clip(-N[:,1],0,1)**.7*(x<.2)
ab=sm(z,nav-.07,nav-.02)*sm(-z,-ribs-.03,-ribs+.02)*fr;h=ribs-nav
d=-.0075*ga(x,.009)*ab-.006*ga(x-.082,.014)*ab+.004*ga(x-.043,.03)*ab
for t in (.12,.42,.72):d+=-.0125*ga(z-(nav+h*t),.0095)*ab*ga(x-.042,.04)
ba=np.clip(N[:,1],0,1)*sm(z,hipz+.08,hipz+.16)*sm(-z,-neckz+.02,-neckz+.1);d+=-.009*ga(x,.016)*ba+.004*ga(x-.05,.03)*ba*(z<chest)
# surcos propios: borde del pecho, serratos, V del abdomen, cuádriceps, gemelos, hombro y brazo
def groove(pts,w,dep,side=-1,sym=True):
    # pts: polilínea (x,z) en la pose de descanso; side -1 = cara delantera, 1 = espalda
    g=np.zeros(n)
    for (x0,z0),(x1,z1) in zip(pts,pts[1:]):
        L=(x1-x0)**2+(z1-z0)**2;t=np.clip(((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/L,0,1);g=np.maximum(g,np.exp(-(((x-x0-t*(x1-x0))**2+(z-z0-t*(z1-z0))**2)/w**2)))
    return -dep*g*np.clip(N[:,1]*side,0,1)**.5
sz=sho_=cv(J['upperarm01.L____head']);el=cv(J['lowerarm01.L____head']);kz=kneez;hz=hipz;A_=lambda t,o=0:(sz.x+(el.x-sz.x)*t+o*.7,sz.z+(el.z-sz.z)*t+o*.7)
g=groove([(.012,chest-.07),(.07,chest-.085),(.135,chest-.05),(.165,chest+.0)],.011,.0075)
for i in range(4):g+=groove([(.15,ribs-.0-.032*i),(.118,ribs-.022-.032*i)],.007,.005)
g+=groove([(.125,hz+.15),(.085,hz+.085),(.05,hz+.03)],.012,.008)
g+=groove([A_(.02,-.07),A_(.3,-.01),A_(.44,.035)],.010,.007)+groove([A_(.44,.035),A_(.3,.07)],.010,.006)+groove([A_(.5,-.012),A_(.92,-.02)],.009,.005)+groove([A_(.02,-.07),A_(.3,-.01),A_(.44,.035)],.011,.007,1)+groove([A_(.45,.0),A_(.72,.012)],.012,.006,1)
g+=groove([(.125,hz-.12),(.12,kz+.13),(.102,kz+.065)],.011,.006)+groove([(.155,hz-.1),(.15,kz+.14),(.137,kz+.06)],.010,.005)+groove([(.095,kz+.045),(.118,kz+.035),(.142,kz+.045)],.008,.005)
g+=groove([(.125,kz-.05),(.125,kz-.2)],.012,.006,1)+groove([(.095,kz-.2),(.125,kz-.235),(.155,kz-.19)],.011,.006,1)+groove([(.12,hz-.14),(.118,kz+.05)],.013,.006,1)
g+=groove([(.02,chest+.06),(.1,chest-.02),(.15,chest+.03)],.014,.007,1)+groove([(.045,hz+.16),(.1,hz+.26),(.16,chest-.04)],.013,.007,1)
armw=np.zeros(n);gn={g_.index:g_.name for g_ in bo.vertex_groups}
for v in me.vertices:
    for g_ in v.groups:
        if gn[g_.group].startswith(('upperarm','lowerarm','wrist','finger','metacarpal')):armw[v.index]+=g_.weight
nb_=cv(J['neck01____head']);al=((x-sz.x)*(el.x-sz.x)+(z-sz.z)*(el.z-sz.z))/((el.x-sz.x)**2+(el.z-sz.z)**2);La=math.hypot(el.x-sz.x,el.z-sz.z)
cuello=((y-nb_.y)*-.50+(z-(nb_.z+.010))*.866)*-1;manga=np.where(armw>.5,(.56-al)*La,.2);torso=np.where(z>hipz-.01,1,-1)
polera=np.minimum(np.minimum(cuello,manga),.2);polera=np.where(torso>0,polera,-.1)
calza=np.where((z<hipz-.01)&(x<.3),z-(ank+(kz-ank)*.40),-.1)
ropa=np.where(torso>0,np.minimum(polera,z-hem+.004),calza);cl=np.clip(ropa/.006,0,1);cl=cl*cl*(3-2*cl)
fl=.0065+.007*np.exp(-np.clip(ropa,0,1)/.03)*(armw>.5)+.021*np.clip((hem+.10-z)/.10,0,1)**1.5*(torso>0)
C=C+N*((d*.55*(1-.85*cl)+g*.6*(1-.7*cl))*(~bd))[:,None]
me.vertices.foreach_set('co',C.ravel());me.update();Q=C.copy()
for _ in range(2):
    A=np.zeros_like(Q);np.add.at(A,E[:,0],Q[E[:,1]]);np.add.at(A,E[:,1],Q[E[:,0]]);Q=.6*Q+.4*A/deg
C=C*(1-fade[:,None]*.7)+Q*fade[:,None]*.7
C=C+N*(cl*np.where(torso>0,fl,.004))[:,None]
_a=me.attributes.new('ropa','FLOAT','POINT');_a.data.foreach_set('value',np.clip(ropa,-.1,.2))
def recta(p,q):
    L=math.hypot(q[0]-p[0],q[1]-p[1]);return ((x-p[0])*(q[1]-p[1])-(z-p[1])*(q[0]-p[0]))/L
_r=recta((.060,nb_.z+.035),(sz.x-.012,chest+.035));_c=recta((.135,chest+.02),(.108,hem));_r=np.where((ropa>0)&(torso>0),_r,.1);_c=np.where((torso>0)&(armw<.3)&(z<chest+.03),_c,.1)
for nm_,v_ in (('ranglan',_r),('costado',_c)):_a=me.attributes.new(nm_,'FLOAT','POINT');_a.data.foreach_set('value',np.clip(v_,-.1,.1))
me.vertices.foreach_set('co',C.ravel());me.update()
for f in me.polygons:f.use_smooth=True
so,su=mesh('short',short,P)
corta(so,top,False);corta(so,bot,True);bpy.context.view_layer.objects.active=so;md=so.modifiers.new('a','SUBSURF');md.levels=1;bpy.ops.object.modifier_apply(modifier='a')
me=so.data;me.update();hx=cv(J['upperleg01.L____head']).x;ns=[v.normal.copy() for v in me.vertices]
ry=me.attributes.new('raya','FLOAT','POINT');ld=me.attributes.new('lado','FLOAT','POINT')
for v,n_ in zip(me.vertices,ns):
    t=max(0,min(1,(top-v.co.z)/(top-bot)));sg=1 if v.co.x>0 else -1;yc=cv(J['upperleg01.L____head']).y
    ry.data[v.index].value=(v.co.y-yc)+.02-.0*t+.085*max(0,t-.55)**1.3*2.2;ld.data[v.index].value=n_.x*sg
    inner=max(0,-n_.x*sg);h_=Vector((n_.x,n_.y,0));v.co+=h_*(.002+.030*t**1.1*(1-.65*inner))
    v.co+=h_*(.010*t+.002)*noise.noise(Vector((v.co.x*11,v.co.y*11,v.co.z*6)))+h_*.004*t*math.sin(math.atan2(v.co.y-yc,abs(v.co.x)-hx)*5+v.co.z*9)
me.update()
# polera deportiva: la malla del torso, holgada
po=None
if DI=='deporte':
    shx=cv(J['upperarm01.L____head']);nz=cv(J['neck01____head']).z
    def inpo(f):
        c=sum((P[i] for i in f),Vector())/len(f);return hipz+.02<c.z<nz+.0 and abs(c.x)<shx.x-.045 and not (c.z>nz-.06 and abs(c.x)<.075)
    pf=[f for f in body if inpo(f)];po,_u=mesh('polera',pf,P);bpy.context.view_layer.objects.active=po;md=po.modifiers.new('a','SUBSURF');md.levels=1;bpy.ops.object.modifier_apply(modifier='a');md=po.modifiers.new('b','SMOOTH');md.iterations=14;bpy.ops.object.modifier_apply(modifier='b');me=po.data;me.update()
    # bordes parejos: se alisa cada contorno y el ruedo queda a una sola altura
    cnt={}
    for l in me.loops:cnt[l.edge_index]=cnt.get(l.edge_index,0)+1
    nb={}
    for e in me.edges:
        if cnt.get(e.index)==1:
            a_,b_=e.vertices;nb.setdefault(a_,[]).append(b_);nb.setdefault(b_,[]).append(a_)
    for _ in range(60):
        nw={v:(me.vertices[v].co*.4+sum((me.vertices[q].co for q in w_),Vector())/len(w_)*.6) for v,w_ in nb.items()}
        for v,c_ in nw.items():me.vertices[v].co=c_
    for v in nb:
        if me.vertices[v].co.z<hipz+.12:me.vertices[v].co.z=hipz-.005
    me.update()
    for v in me.vertices:v.co+=v.normal*(.012+.010*max(0,min(1,(hipz+.25-v.co.z)/.25)))
# esqueleto
ar=bpy.data.armatures.new('rig');ao=bpy.data.objects.new('rig',ar);sc.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao
bpy.ops.object.mode_set(mode='EDIT')
for n,b in sk['bones'].items():
    e=ar.edit_bones.new(n);e.head=cv(J[b['head']]);e.tail=cv(J[b['tail']])
    if (e.tail-e.head).length<1e-4:e.tail=e.head+Vector((0,0,.01))
for n,b in sk['bones'].items():
    if b['parent']:ar.edit_bones[n].parent=ar.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
for o in [x_ for x_ in (bo,so,po) if x_]:
    o.parent=ao;a=o.modifiers.new('rig','ARMATURE');a.object=ao;a.use_deform_preserve_volume=True
    if o is not bo:
        s=o.modifiers.new('tela','SOLIDIFY');s.thickness=.006;s.offset=1
    s=o.modifiers.new('sub','SUBSURF');s.levels=0;s.render_levels=1 if o is bo else 2
ht=max(P[i].z for f in body for i in f);ex=cv(V[[i for n,f in F if n=='helper-l-eye' for i in f]].mean(0))
def shoe(sd):
    sg=1 if sd=='L' else -1;bm=bmesh.new()
    for i in sorted({i for f in body for i in f}):
        p=P[i]
        if p.z<ank+.035 and p.x*sg>0:bm.verts.new(p)
    bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');hm=bpy.data.meshes.new('zapa');bm.to_mesh(hm);bm.free()
    o=bpy.data.objects.new('zapatilla.'+sd,hm);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.0045;bpy.ops.object.modifier_apply(modifier='r');r=o.modifiers.new('s','SMOOTH');r.factor=.5;r.iterations=14;bpy.ops.object.modifier_apply(modifier='s')
    me=o.data;me.update();ns=[v.normal.copy() for v in me.vertices];y0=min(v.co.y for v in me.vertices);y1=max(v.co.y for v in me.vertices)
    for v,nn in zip(me.vertices,ns):
        v.co+=nn*.009
        if v.co.z<.03:
            k=(v.co.y-y0)/(y1-y0);w_=.008 if v.co.z>.006 else .003;v.co.x+=nn.x*w_;v.co.y+=nn.y*w_;v.co.z=max(v.co.z,.016*max(0,1-k*5)**2)
            if v.co.z<.008 and k>.2:v.co.z=0
    for v in me.vertices:
        if v.co.z<.013 and (v.co.y-y0)/(y1-y0)>.16:v.co.z=0
    me.update();F_={k_:me.attributes.new(k_,'FLOAT','POINT') for k_ in ('suela','talon','franja')}
    for v in me.vertices:
        k=(v.co.y-y0)/(y1-y0);z_=v.co.z;F_['suela'].data[v.index].value=.029+.012*max(0,k-.55)+.010*max(0,.16-k)*3-z_;F_['talon'].data[v.index].value=min((k-.70)*.25,.090-(1-k)*.14-z_);F_['franja'].data[v.index].value=(z_-.050)-(k-.5)*.10 if .36<k<.72 and abs(v.normal.x)>.35 else .1
    zm_,zb=mat('zapatilla',(.022,.021,.024),.6);zt=zm_.node_tree;gt=lambda a_:math_(zt,'GREATER_THAN',attr(zt,a_),0.0);c_=mixc(zt,math_(zt,'COMPARE',attr(zt,'franja'),0.0,.0035),(.022,.021,.024),(.16,.16,.175));c_=mixc(zt,gt('talon'),c_,(.16,.16,.175));c_=mixc(zt,gt('suela'),c_,(.74,.71,.70));zt.links.new(c_,zb.inputs['Base Color']);me.materials.append(zm_)
    for f in me.polygons:f.use_smooth=True
    from mathutils.bvhtree import BVHTree as _B
    bb=_B.FromObject(o,bpy.context.evaluated_depsgraph_get());VL=[];FL=[]
    for i in range(5):
        yy=y0+(y1-y0)*(.37+.062*i);xs=[v.co.x for v in me.vertices if abs(v.co.y-yy)<.006];xm=(min(xs)+max(xs))/2;hw=(.021-.0012*i)
        for cr_ in (1,-1):
            pts=[]
            for j in range(9):
                u=j/8*2-1;h=bb.ray_cast(Vector((xm+u*hw,yy+cr_*u*.007,.4)),Vector((0,0,-1)))[0]
                if h:pts.append(h+Vector((0,0,.0022)))
            b0=len(VL)
            for j,p in enumerate(pts):
                for r_ in range(6):an=2*math.pi*r_/6;VL.append(p+Vector((0,math.cos(an)*.0027,math.sin(an)*.0022)))
            for j in range(len(pts)-1):
                for r_ in range(6):FL.append((b0+j*6+r_,b0+j*6+(r_+1)%6,b0+(j+1)*6+(r_+1)%6,b0+(j+1)*6+r_))
    lm=bpy.data.meshes.new('cordon');lm.from_pydata(VL,[],FL);lo_=bpy.data.objects.new('cordon.'+sd,lm);sc.collection.objects.link(lo_);lm.materials.append(mat('cordon',(.10,.10,.11),.7)[0]);lo_.vertex_groups.new(name='foot.'+sd).add(list(range(len(VL))),1,'REPLACE');lo_.parent=ao;lo_.modifiers.new('rig','ARMATURE').object=ao
    vg=o.vertex_groups.new(name='foot.'+sd);vg.add(list(range(len(me.vertices))),1,'REPLACE');o.parent=ao;o.modifiers.new('rig','ARMATURE').object=ao
for side in 'lr':
    eo,_=mesh('ojo-'+side,[f for n,f in F if n==f'helper-{side}-eye'],P);eo.parent=ao;eo.modifiers.new('rig','ARMATURE').object=ao
# materiales
def mat(n,col,rough,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a].default_value=v
    return m,b
def attr(t,nm):
    q=t.nodes.new('ShaderNodeAttribute');q.attribute_name=nm;return q.outputs[2]
def mixc(t,f,a,b_):
    q=t.nodes.new('ShaderNodeMix');q.data_type='RGBA';t.links.new(f,q.inputs[0])
    for i_,v in ((6,a),(7,b_)):
        if isinstance(v,tuple):q.inputs[i_].default_value=(*v[:3],1)
        else:t.links.new(v,q.inputs[i_])
    return q.outputs[2]
def math_(t,op,a,b_,c_=None):
    q=t.nodes.new('ShaderNodeMath');q.operation=op
    for i_,v in enumerate((a,b_,c_)):
        if v is None:continue
        if isinstance(v,(int,float)):q.inputs[i_].default_value=v
        else:t.links.new(v,q.inputs[i_])
    return q.outputs[0]
AMB=dict(persona=(.74,.30,.145,1),deporte=(.52,.27,.165,1),gris=(.56,.57,.6,1),grafito=(.045,.05,.06,1))[DI];sm,b=mat('piel',AMB[:3],(.5 if not MANI else .55));b.inputs['Subsurface Weight'].default_value=.12;b.inputs['Subsurface Radius'].default_value=(.02,.008,.004)
nt=sm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=90;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=0;nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
# músculo que trabaja: atributo 'mu' (0 a 1), lo llena cada ejercicio
mu=bo.data.attributes.new('mu','FLOAT','POINT');ma=nt.nodes.new('ShaderNodeAttribute');ma.attribute_name='mu';mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA';mx2.inputs[7].default_value=(.8,.03,.015,1);nt.links.new(ma.outputs[2],mx2.inputs[0]);mx2.inputs[6].default_value=AMB;nt.links.new(mx2.outputs[2],b.inputs['Base Color']);b.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=nt.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.55;nt.links.new(ma.outputs[2],ml.inputs[0]);nt.links.new(ml.outputs[0],b.inputs['Emission Strength'])
bo.data.materials.append(sm);po and po.data.materials.append(mat('tela2',(.86,.86,.86),.85)[0]);so.data.materials.append(mat('tela',(.034,.031,.034),.8)[0])
eyeM,eb=mat('ojo',(.8,.8,.8),.12);et=eyeM.node_tree;ge=et.nodes.new('ShaderNodeAttribute');ge.attribute_name='iris';rp=et.nodes.new('ShaderNodeValToRGB');rp.color_ramp.interpolation='CONSTANT';e=rp.color_ramp.elements;e[0].color=(.004,.004,.004,1);e[1].position=.62;e[1].color=(.82,.82,.8,1);e[1].position=.70;q=e.new(.40);q.color=(.11,.036,.011,1);et.links.new(ge.outputs[2],rp.inputs[0]);et.links.new(rp.outputs[0],eb.inputs['Base Color'])
for o in sc.objects:
    if o.name.startswith('ojo'):
        vs=o.data.vertices;c=sum((v.co for v in vs),Vector())/len(vs);r_=max((v.co-c).length for v in vs);md=o.modifiers.new('x','SUBSURF');md.levels=2;bpy.context.view_layer.objects.active=o;o.modifiers.move(1,0);bpy.ops.object.modifier_apply(modifier='x');vs=o.data.vertices;a=o.data.attributes.new('iris','FLOAT','POINT')
        for v in vs:
            w=v.co-c;a.data[v.index].value=math.hypot(w.x,w.z)/r_ if w.y<0 else 1
if MANI:eyeM=mat('ojoM',AMB[:3],.55)[0]
for o in sc.objects:
    if o.name.startswith('ojo'):o.data.materials.append(eyeM)
for q in 'LR':shoe(q)
bm=bmesh.new();bm.from_mesh(bo.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<ank+.012],context='VERTS');bm.to_mesh(bo.data);bm.free()
# pelo corto: la misma piel de la cabeza, levantada y oscura; cejas y barba de días pintadas
me=bo.data;me.update();m_=len(me.vertices);co=np.zeros(m_*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);no=np.zeros(m_*3);me.vertices.foreach_get('normal',no);no=no.reshape(-1,3)
X,Y,Zz=abs(co[:,0]),co[:,1],co[:,2];fy=min(P[i].y for i in used if P[i].z>ht-.16);hd=Zz>ht-.3;st=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
ez=ex.z;dz=ht-ez
line_=ez+.064-.012*st(X,.02,.05)-.045*st(X,.05,.068)*st(Y,fy+.04,fy+.07)-.055*st(Y,fy+.085,fy+.115);ear=np.exp(-(((Y-(fy+.128))/.030)**4+((Zz-(ez-.018))/.043)**4))*(X>.066)
hair=st(Zz,line_-.003,line_+.004)*(1-np.clip(ear*1.6,0,1))*st(Zz,ez-.085,ez-.075)*(Zz>ez-.1)
lips=np.exp(-((X/.027)**4+((Zz-(ez-.077))/.0085)**4))*(Y<fy+.04)
amt=.022*hair*(.25+.75*st(Zz,ez+.005,ez+.075));co=co+no*amt[:,None];me.vertices.foreach_set('co',co.ravel());me.update()
at=me.attributes.new('pelo','FLOAT','POINT');at.data.foreach_set('value',hair);at=me.attributes.new('labio','FLOAT','POINT');at.data.foreach_set('value',lips)
HA=(.040,.023,.016);hm_,hb=mat('pelo',HA,.6);N_=nt.nodes;K=nt.links.new
TE=(.040,.036,.040);ro=attr(nt,'ropa');lb=math_(nt,'MULTIPLY',attr(nt,'labio'),.28);skc=mixc(nt,lb,AMB,(.50,.13,.085));skc=mixc(nt,attr(nt,'pelo'),skc,HA)
cos_=math_(nt,'MAXIMUM',math_(nt,'COMPARE',ro,.016,.0011),math_(nt,'MAXIMUM',math_(nt,'COMPARE',attr(nt,'ranglan'),0.0,.0013),math_(nt,'COMPARE',attr(nt,'costado'),0.0,.0011)));tel=mixc(nt,cos_,TE,(.10,.095,.10));dentro=math_(nt,'GREATER_THAN',ro,0.0);col=mixc(nt,dentro,skc,tel);mm=math_(nt,'MULTIPLY',attr(nt,'mu'),.85);K(mixc(nt,mm,col,(.8,.03,.015)),b.inputs['Base Color']);K(math_(nt,'ADD',.5,math_(nt,'MULTIPLY',dentro,.3)),b.inputs['Roughness'])
from mathutils.bvhtree import BVHTree
bv=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(f.vertices) for f in me.polygons if all(me.vertices[i].co.z>ez-.17 for i in f.vertices)])
def pega(o,m_):
    o.data.materials.append(m_);o.vertex_groups.new(name='head').add(list(range(len(o.data.vertices))),1,'REPLACE');o.parent=ao;o.modifiers.new('rig','ARMATURE').object=ao
    for f in o.data.polygons:f.use_smooth=True
def malla(nm,VV,FF):
    q=bpy.data.meshes.new(nm);q.from_pydata(VV,[],FF);q.update();o=bpy.data.objects.new(nm,q);sc.collection.objects.link(o);return o
def mechon(VV,FF,pts,nrm,w,th):
    # cinta gruesa que se afina hacia la punta
    R_=8;b0=len(VV);M=len(pts)
    for i,p in enumerate(pts):
        u=i/(M-1);d=(pts[min(i+1,M-1)]-pts[max(i-1,0)]).normalized();a=d.cross(nrm[i]).normalized();c=a.cross(d).normalized();q=max(.03,(1-u**2.1)*(.75+.9*u*(1-u)*2))
        for r in range(R_):
            an=2*math.pi*r/R_;VV.append(p+a*math.cos(an)*w*q+c*math.sin(an)*th*q)
    for i in range(M-1):
        for r in range(R_):FF.append((b0+i*R_+r,b0+i*R_+(r+1)%R_,b0+(i+1)*R_+(r+1)%R_,b0+(i+1)*R_+r))
    FF.append(tuple(b0+r for r in range(R_))[::-1]);FF.append(tuple(b0+(M-1)*R_+r for r in range(R_)))
random.seed(11);VV=[];FF=[];cr=Vector((.012,fy+.125,ht+.01));ra=[];cand=[i for i in range(m_) if hair[i]>.9];random.shuffle(cand)
for i in cand:
    p=Vector(co[i]);tp=max(0,min(1,(p.z-(ez+.035))/.05));gap=.0140+.0045*tp
    if any((p-q).length<gap for q in ra):continue
    ra.append(p);nn=Vector(no[i]).normalized();fl_=p-cr;fl_=fl_-nn*fl_.dot(nn);front=max(0,min(1,(fy+.075-p.y)/.05))
    if fl_.length<.02:fl_=Vector((random.uniform(-1,1),random.uniform(-1,1),0))
    fl_=fl_.normalized()+noise.noise_vector(p*14)*(.55+.75*tp)+Vector((random.uniform(-1,1),random.uniform(-1,1),0))*.16;side=1 if p.x>.006 else -1
    if front>0:fl_+=Vector((side*.9,-.3,-.25))*front
    L_=(.030+.062*tp)*random.uniform(.8,1.2);lift=.12+.62*tp*random.uniform(.5,1.15);tw_=(1 if noise.noise(p*17+Vector((3,1,7)))>0 else -1)*random.uniform(.5,1.0)*(.45+.55*tp);ph_=random.uniform(-.5,.7);d=(fl_.normalized()+nn*lift).normalized();pts=[p-nn*.004];nr=[nn];curl=Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-.3,.3)))*(.08+.2*tp)
    for k in range(11):
        d=(d+Vector((0,0,-.13-.05*front))+curl*.25+d.cross(nn)*.30*tw_*math.cos(ph_+k*.42)+nn*(.13*(k>7))).normalized();q=pts[-1]+d*L_/11;lo,nq,_,ds=bv.find_nearest(q)
        if lo is not None:
            h_=(q-lo).dot(nq);mn=.004+.004*tp
            if h_<mn:q+=nq*(mn-h_)
            nr.append(nq)
        else:nr.append(nn)
        if q.z<ez+.040 and q.y<fy+.05:break
        pts.append(q)
    if len(pts)>4:mechon(VV,FF,pts,nr[:len(pts)],(.0125+.0060*tp)*random.uniform(.8,1.25),.0042+.0030*tp)
print('mechones',len(ra));ho=malla('mechones',VV,FF);pega(ho,hm_);ho.modifiers.new('s','SUBSURF').render_levels=1
# cejas gruesas, pegadas a la frente
VV=[];FF=[]
for sg in (1,-1):
    pts=[];nr=[]
    for k in range(11):
        u=k/10;xx=ex.x-.021+.050*u;zz=ez+.0275+.0125*math.sin(min(1,u/.68)*math.pi/2)-.012*max(0,u-.62)/.38;h_=bv.ray_cast(Vector((sg*xx,fy-.1,zz)),Vector((0,1,0)))
        if h_[0]:pts.append(h_[0]+h_[1]*.0012);nr.append(h_[1])
    mechon(VV,FF,pts,nr,.0088,.0034)
pega(malla('cejas',VV,FF),hm_)
# pestañas, brillo de los ojos y aros
ng,_g=mat('pestana',(.006,.004,.004),.6);wh,wb=mat('brillo',(1,1,1),.3);wb.inputs['Emission Color'].default_value=(1,1,1,1);wb.inputs['Emission Strength'].default_value=1
for q in 'lr':
    o,_u=mesh('pest-'+q,[f for n,f in F if n==f'helper-{q}-eyelashes-2'],P);o.data.materials.append(ng);o.modifiers.new('g','SOLIDIFY').thickness=.0016;o.parent=ao;o.modifiers.new('rig','ARMATURE').object=ao
def bola(nm,c,r,m_):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=c,segments=16,ring_count=10);o=bpy.context.object;bpy.ops.object.transform_apply(location=True);o.name=nm;pega(o,m_);return o
for o in [o for o in sc.objects if o.name.startswith('ojo-')]:
    vs=[v.co for v in o.data.vertices];c=sum(vs,Vector())/len(vs);r_=max((v-c).length for v in vs);bola('brillo',c+Vector((.0045,-math.sqrt(max(1e-6,r_**2-.0045**2-.005**2)),.005)),.0017,wh)
es=[v.co for v in me.vertices if abs(v.co.x)>.06 and ez-.07<v.co.z<ez+.03 and hair[v.index]<.2 and v.co.y>fy+.09];xe=max(abs(v.x) for v in es);lz=min((v for v in es if abs(v.x)>xe-.014),key=lambda v:v.z)
for sg in (1,-1):bola('aro',Vector((sg*(abs(lz.x)+.001),lz.y-.002,lz.z+.005)),.0032,ng)
# reloj en la muñeca izquierda
w0=cv(J['wrist.L____head']);e0=cv(J['lowerarm01.L____head']);ax=(w0-e0).normalized();wc=w0-ax*.022;rg=[v.co for v in me.vertices if abs((v.co-wc).dot(ax))<.012 and (v.co-wc).length<.06];cc=sum(rg,Vector())/len(rg);cc-=ax*(cc-wc).dot(ax)
dn=(Vector((0,-.25,1))-ax*ax.dot(Vector((0,-.25,1)))).normalized();si=ax.cross(dn).normalized();ra_=max(abs((v-cc).dot(si)) for v in rg)+.0025;rb_=max(abs((v-cc).dot(dn)) for v in rg)+.0025;VV=[];FF=[];M=40
for i in range(M):
    t=2*math.pi*i/M;o_=si*math.cos(t);u_=dn*math.sin(t)
    for (a,h) in ((-.0095,0),(-.0095,.0035),(.0095,.0035),(.0095,0)):VV.append(cc+o_*(ra_+h)+u_*(rb_+h)+ax*a)
for i in range(M):
    for k in range(4):FF.append((i*4+k,i*4+(k+1)%4,((i+1)%M)*4+(k+1)%4,((i+1)%M)*4+k))
bm_,_g=mat('reloj',(.02,.02,.022),.5);pt_,_g=mat('pantalla',(.01,.012,.016),.08)
def brazo(o,m_):
    o.data.materials.append(m_);o.vertex_groups.new(name='lowerarm02.L').add(list(range(len(o.data.vertices))),1,'REPLACE');o.parent=ao;o.modifiers.new('rig','ARMATURE').object=ao
brazo(malla('correa',VV,FF),bm_)
def caja(nm,c,hx_,hy_,hz_,m_):
    o=malla(nm,[c+si*a*hx_+ax*b_*hy_+dn*c_*hz_ for a in (-1,1) for b_ in (-1,1) for c_ in (-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);q=o.modifiers.new('b','BEVEL');q.width=.003;q.segments=3;brazo(o,m_)
caja('caja',cc+dn*(rb_+.005),.0155,.0185,.0055,bm_);caja('pantalla',cc+dn*(rb_+.0088),.0125,.0155,.0025,pt_)
# el short también deja ver el músculo
st_=so.data.materials[0].node_tree;fr_=math_(st_,'MULTIPLY',math_(st_,'COMPARE',attr(st_,'raya'),0.0,.0095),math_(st_,'GREATER_THAN',attr(st_,'lado'),.25));st_.links.new(mixc(st_,fr_,(.024,.022,.025),(.17,.16,.17)),st_.nodes['Principled BSDF'].inputs['Base Color'])
sa=so.data.attributes.new('mu','FLOAT','POINT');sn=so.data.materials[0].node_tree;q=sn.nodes.new('ShaderNodeAttribute');q.attribute_name='mu';pb_=sn.nodes['Principled BSDF'];pb_.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=sn.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.75;sn.links.new(q.outputs[2],ml.inputs[0]);sn.links.new(ml.outputs[0],pb_.inputs['Emission Strength'])
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/311770458818/scratchpad/tresd/leo2.blend')
print('listo',len(bo.data.vertices),'huesos',len(ar.bones))
