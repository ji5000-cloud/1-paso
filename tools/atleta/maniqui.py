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
target('macrodetails/universal-male-young-maxmuscle-averageweight',1.5);target('macrodetails/universal-male-young-averagemuscle-averageweight',-.5)
target('macrodetails/height/male-young-maxmuscle-averageweight-maxheight',.35)
target('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.8)
for s in 'lr':
    for n,w in (('upperarm-muscle-incr',.55),('upperarm-shoulder-muscle-incr',.5),('lowerarm-muscle-incr',.4),('upperleg-muscle-incr',.35),('lowerleg-muscle-incr',.4)):target(f'armslegs/{s}-{n}',w)
for n,w in (('torso/torso-muscle-pectoral-incr',.6),('torso/torso-muscle-dorsi-incr',.5),('torso/torso-vshape-incr',.2),('stomach/stomach-tone-incr',.5),('hip/hip-scale-horiz-decr',.25)):target(n,w)
for n,w in [('head/head-square', 0.45), ('chin/chin-width-incr', 0.35), ('chin/chin-prominent-incr', 0.35), ('chin/chin-height-incr', 0.2), ('chin/chin-bones-incr', 0.5), ('eyebrows/eyebrows-angle-down', 0.5), ('eyebrows/eyebrows-trans-down', 0.35), ('forehead/forehead-trans-backward', 0.2), ('mouth/mouth-scale-horiz-incr', 0.15), ('neck/neck-scale-horiz-incr', 0.45), ('cheek/l-cheek-bones-incr', 0.5), ('cheek/r-cheek-bones-incr', 0.5), ('cheek/l-cheek-volume-decr', 0.5), ('cheek/r-cheek-volume-decr', 0.5)]:target(n,w)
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
top=hipz+.105;bot=hipz-(hipz-kneez)*.55
short=[f for f in tights if bot<legz(f)<top]
# lo que tapa el short no se dibuja
cover=[f for f in body if not (bot+.03<legz(f)<top-.03 and abs(sum(P[i].x for i in f)/len(f))<.24)]
bo,used=mesh('cuerpo',cover,P)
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
C=C+D3*.62+(C-Q)*fade[:,None]*1.1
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
C=C+N*((d*.85+g)*(~bd))[:,None]
me.vertices.foreach_set('co',C.ravel());me.update();Q=C.copy()
for _ in range(2):
    A=np.zeros_like(Q);np.add.at(A,E[:,0],Q[E[:,1]]);np.add.at(A,E[:,1],Q[E[:,0]]);Q=.6*Q+.4*A/deg
C=C*(1-fade[:,None]*.7)+Q*fade[:,None]*.7;me.vertices.foreach_set('co',C.ravel());me.update()
for f in me.polygons:f.use_smooth=True
so,su=mesh('short',short,P)
# el short queda holgado, más abajo que arriba
me=so.data;me.update()
for v in me.vertices:
    n=v.normal;t=(top-v.co.z)/(top-bot);v.co+=n*(.001+.008*max(0,t)**1.2)+Vector((0,0,0))
    v.co+=n*.006*noise.noise(Vector((v.co.x*9,v.co.y*9,v.co.z*16)))
# esqueleto
ar=bpy.data.armatures.new('rig');ao=bpy.data.objects.new('rig',ar);sc.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao
bpy.ops.object.mode_set(mode='EDIT')
for n,b in sk['bones'].items():
    e=ar.edit_bones.new(n);e.head=cv(J[b['head']]);e.tail=cv(J[b['tail']])
    if (e.tail-e.head).length<1e-4:e.tail=e.head+Vector((0,0,.01))
for n,b in sk['bones'].items():
    if b['parent']:ar.edit_bones[n].parent=ar.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
for o in (bo,so):
    o.parent=ao;a=o.modifiers.new('rig','ARMATURE');a.object=ao;a.use_deform_preserve_volume=True
    if o is so:
        s=o.modifiers.new('tela','SOLIDIFY');s.thickness=.006;s.offset=1
    s=o.modifiers.new('sub','SUBSURF');s.levels=0;s.render_levels=1 if o is bo else 2
import bmesh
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
            k=(v.co.y-y0)/(y1-y0);v.co.x+=nn.x*.005;v.co.y+=nn.y*.005;v.co.z=max(v.co.z,.014*max(0,1-k*5)**2)
            if v.co.z<.008 and k>.2:v.co.z=0
    for nm,c,ro in (('zapatilla',(.014,.014,.018),.55),('suela',(.8,.8,.8),.5),('franja',(1,.25,.02),.4)):o.data.materials.append(mat(nm,c,ro)[0])
    for f in me.polygons:
        f.use_smooth=True;c=f.center;k=(c.y-y0)/(y1-y0);f.material_index=1 if c.z<.027 else 2 if abs((c.z-.05)-(k-.5)*.16)<.006 and .36<k<.72 and abs(f.normal.x)>.5 else 0
    vg=o.vertex_groups.new(name='foot.'+sd);vg.add(list(range(len(me.vertices))),1,'REPLACE');o.parent=ao;o.modifiers.new('rig','ARMATURE').object=ao
for side in 'lr':
    eo,_=mesh('ojo-'+side,[f for n,f in F if n==f'helper-{side}-eye'],P);eo.parent=ao;eo.modifiers.new('rig','ARMATURE').object=ao
# materiales
def mat(n,col,rough,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a].default_value=v
    return m,b
AMB=(1,.5,.0,1);sm,b=mat('piel',AMB[:3],.42);b.inputs['Subsurface Weight'].default_value=.12;b.inputs['Subsurface Radius'].default_value=(.02,.008,.004)
nt=sm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=90;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=0;nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
# músculo que trabaja: atributo 'mu' (0 a 1), lo llena cada ejercicio
mu=bo.data.attributes.new('mu','FLOAT','POINT');ma=nt.nodes.new('ShaderNodeAttribute');ma.attribute_name='mu';mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA';mx2.inputs[7].default_value=(.8,.03,.015,1);nt.links.new(ma.outputs[2],mx2.inputs[0]);mx2.inputs[6].default_value=AMB;nt.links.new(mx2.outputs[2],b.inputs['Base Color']);b.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=nt.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.55;nt.links.new(ma.outputs[2],ml.inputs[0]);nt.links.new(ml.outputs[0],b.inputs['Emission Strength'])
bo.data.materials.append(sm);so.data.materials.append(mat('tela',(.012,.012,.016),.8)[0])
eyeM,eb=mat('ojo',(.8,.8,.8),.12);et=eyeM.node_tree;ge=et.nodes.new('ShaderNodeAttribute');ge.attribute_name='iris';rp=et.nodes.new('ShaderNodeValToRGB');rp.color_ramp.interpolation='CONSTANT';e=rp.color_ramp.elements;e[0].color=(.004,.004,.004,1);e[1].position=.62;e[1].color=(.82,.82,.8,1);q=e.new(.3);q.color=(.09,.035,.012,1);et.links.new(ge.outputs[2],rp.inputs[0]);et.links.new(rp.outputs[0],eb.inputs['Base Color'])
for o in sc.objects:
    if o.name.startswith('ojo'):
        vs=o.data.vertices;c=sum((v.co for v in vs),Vector())/len(vs);r_=max((v.co-c).length for v in vs);md=o.modifiers.new('x','SUBSURF');md.levels=2;bpy.context.view_layer.objects.active=o;o.modifiers.move(1,0);bpy.ops.object.modifier_apply(modifier='x');vs=o.data.vertices;a=o.data.attributes.new('iris','FLOAT','POINT')
        for v in vs:
            w=v.co-c;a.data[v.index].value=math.hypot(w.x,w.z)/r_ if w.y<0 else 1
for o in sc.objects:
    if o.name.startswith('ojo'):o.data.materials.append(eyeM)
for q in 'LR':shoe(q)
bm=bmesh.new();bm.from_mesh(bo.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<ank+.012],context='VERTS');bm.to_mesh(bo.data);bm.free()
# pelo corto: la misma piel de la cabeza, levantada y oscura; cejas y barba de días pintadas
me=bo.data;me.update();m_=len(me.vertices);co=np.zeros(m_*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);no=np.zeros(m_*3);me.vertices.foreach_get('normal',no);no=no.reshape(-1,3)
X,Y,Zz=abs(co[:,0]),co[:,1],co[:,2];fy=min(P[i].y for i in used if P[i].z>ht-.16);hd=Zz>ht-.3;st=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
line_=ht-.062-.022*st(X,.03,.06)-.075*st(Y,fy+.075,fy+.105);ear=np.exp(-(((Y-(fy+.118))/.028)**4+((Zz-(ht-.135))/.04)**4))*(X>.066)
hair=st(Zz,line_-.003,line_+.004)*(Zz>ht-.17)*(1-np.clip(ear*1.6,0,1));nape=st(Zz,ht-.175,ht-.165);hair*=nape
brow=np.exp(-((X-ex.x-.001)/.0225)**6)*np.exp(-((Zz-ex.z-.0215-.16*np.minimum(X-ex.x,.008))/.0042)**2)*(Y<ex.y+.03)
beard=st(-Zz,-(ex.z-.03),-(ex.z-.075))*st(Zz,ht-.262,ht-.245)*(Y<fy+.105)*(no[:,1]<.5);lips=np.exp(-((X/.026)**4+((Zz-(ex.z-.0705))/.0095)**4));beard=beard*(1-np.clip(lips*1.5,0,1))*.2
amt=.0095*hair*(.45+.55*st(Zz,ht-.11,ht-.05))
rng=np.random.default_rng(3);co=co+no*(amt*(1+.18*rng.standard_normal(m_)))[:,None]+no*(brow*.0016)[:,None];me.vertices.foreach_set('co',co.ravel());me.update()
at=me.attributes.new('pelo','FLOAT','POINT');at.data.foreach_set('value',np.clip(np.maximum(np.maximum(hair,np.clip(brow*1.3,0,1)),beard),0,1))
nh=nt.nodes.new('ShaderNodeAttribute');nh.attribute_name='pelo';mh_=nt.nodes.new('ShaderNodeMix');mh_.data_type='RGBA';mh_.inputs[7].default_value=(.014,.01,.01,1);nt.links.new(nh.outputs[2],mh_.inputs[0]);nt.links.new(mx2.outputs[2],mh_.inputs[6]);nt.links.new(mh_.outputs[2],b.inputs['Base Color'])
# el short también deja ver el músculo
sa=so.data.attributes.new('mu','FLOAT','POINT');sn=so.data.materials[0].node_tree;q=sn.nodes.new('ShaderNodeAttribute');q.attribute_name='mu';pb_=sn.nodes['Principled BSDF'];pb_.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=sn.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.75;sn.links.new(q.outputs[2],ml.inputs[0]);sn.links.new(ml.outputs[0],pb_.inputs['Emission Strength'])
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/311770458818/scratchpad/tresd/maniqui5.blend')
print('listo',len(bo.data.vertices),'huesos',len(ar.bones))
