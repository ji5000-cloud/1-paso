# Arma el atleta (cuerpo, short, pelo, esqueleto) y lo guarda en maniqui3.blend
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
D3=(C-Q)*fade[:,None];C=C+D3*.45
me.vertices.foreach_set('co',C.ravel());me.update()
N=np.zeros(n*3);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
fm=np.clip((ank+.045-C[:,2])/.02,0,1)[:,None];Q=C.copy()
for _ in range(170):
    A=np.zeros_like(Q);np.add.at(A,E[:,0],Q[E[:,1]]);np.add.at(A,E[:,1],Q[E[:,0]]);Q=.5*Q+.5*A/deg
C=C*(1-fm)+(Q+N*.03)*fm;low=(fm[:,0]>.5)&(C[:,2]<.03);C[low,2]=np.clip(C[low,2]*.35,0,.012)
x,y,z=abs(C[:,0]),C[:,1],C[:,2];ga=lambda d,s:np.exp(-(d/s)**2);sm=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
chest=cv(J['spine01____head']).z;nav=hipz+.13;ribs=chest-.06;fr=np.clip(-N[:,1],0,1)**.7*(x<.2)
ab=sm(z,nav-.07,nav-.02)*sm(-z,-ribs-.03,-ribs+.02)*fr;h=ribs-nav
d=-.0075*ga(x,.009)*ab-.006*ga(x-.082,.014)*ab+.004*ga(x-.043,.03)*ab
for t in (.12,.42,.72):d+=-.0065*ga(z-(nav+h*t),.0085)*ab*ga(x-.04,.045)
ba=np.clip(N[:,1],0,1)*sm(z,hipz+.08,hipz+.16)*sm(-z,-neckz+.02,-neckz+.1);d+=-.009*ga(x,.016)*ba+.004*ga(x-.05,.03)*ba*(z<chest)
C=C+N*(d*.35*(~bd))[:,None];me.vertices.foreach_set('co',C.ravel());me.update()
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
# cabeza lisa: la envolvente de la cabeza, suavizada
import bmesh
ht=max(P[i].z for f in body for i in f);HW=np.zeros(len(V))
for b,l in W.items():
    if not b.startswith(('neck','spine','clavicle','shoulder','root','breast')) and not b.endswith(('.L','.R')) or b.startswith(('eye','levator','orbicularis','oculi','risorius','temporalis','tongue','oris','jaw','head','special')):
        for i,w in l:HW[i]+=w
bi=sorted({i for f in body for i in f});hp=[P[i] for i in bi if HW[i]>.55];ear=max(abs(p.x) for p in hp);print('cabeza',len(hp))
bm=bmesh.new()
for p in hp:
    q=p.copy()
    if abs(q.x)>.083:q.x=math.copysign(.083,q.x)
    bm.verts.new(q)
bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');hm=bpy.data.meshes.new('cabeza');bm.to_mesh(hm);bm.free()
ho=bpy.data.objects.new('cabeza',hm);sc.collection.objects.link(ho);bpy.context.view_layer.objects.active=ho
r=ho.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.006;bpy.ops.object.modifier_apply(modifier='r');r=ho.modifiers.new('s','SMOOTH');r.factor=.5;r.iterations=45;bpy.ops.object.modifier_apply(modifier='s')
me=ho.data
for v in me.vertices:v.co*=1
for f in me.polygons:f.use_smooth=True
vg=ho.vertex_groups.new(name='head');vg.add(list(range(len(me.vertices))),1,'REPLACE');ho.parent=ao;ho.modifiers.new('rig','ARMATURE').object=ao
eyz=cv(V[[i for n,f in F if n=='helper-l-eye' for i in f]].mean(0)).z;cy=sum(v.co.y for v in me.vertices)/len(me.vertices)
# se quita la cara del cuerpo, queda el cuello
bm=bmesh.new();bm.from_mesh(bo.data);dl=bm.verts.layers.deform.active;gi={g.index:g.name for g in bo.vertex_groups}
def hw(v):return sum(w for g,w in v[dl].items() if gi[g].startswith(('head','jaw','eye','levator','orbicularis','oculi','risorius','temporalis','tongue','oris','special')))
bmesh.ops.delete(bm,geom=[v for v in bm.verts if hw(v)>.72],context='VERTS');bm.to_mesh(bo.data);bm.free();bo.data.update()
# materiales
def mat(n,col,rough,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a].default_value=v
    return m,b
AMB=(1,.5,.0,1);sm,b=mat('piel',AMB[:3],.48);b.inputs['Subsurface Weight'].default_value=.12;b.inputs['Subsurface Radius'].default_value=(.02,.008,.004)
nt=sm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=90;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=0;nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
# músculo que trabaja: atributo 'mu' (0 a 1), lo llena cada ejercicio
mu=bo.data.attributes.new('mu','FLOAT','POINT');ma=nt.nodes.new('ShaderNodeAttribute');ma.attribute_name='mu';mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA';mx2.inputs[7].default_value=(.8,.03,.015,1);nt.links.new(ma.outputs[2],mx2.inputs[0]);mx2.inputs[6].default_value=AMB;nt.links.new(mx2.outputs[2],b.inputs['Base Color']);b.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=nt.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.55;nt.links.new(ma.outputs[2],ml.inputs[0]);nt.links.new(ml.outputs[0],b.inputs['Emission Strength'])
bo.data.materials.append(sm);so.data.materials.append(mat('tela',(.012,.012,.016),.8)[0])
ho.data.materials.append(mat('piel2',AMB[:3],.48)[0]);ho.data.materials.append(mat('visor',(.006,.006,.008),.12)[0])
for f in ho.data.polygons:
    c=f.center
    if (c.x/.066)**2+((c.z-eyz+.028)/.083)**2<1 and c.y<cy-.01:f.material_index=1
bo.data.materials.append(mat('zapatilla',(.012,.012,.016),.6)[0]);bo.data.materials.append(mat('suela',(.85,.85,.85),.5)[0])
for f in bo.data.polygons:
    c=f.center
    if c.z<ank+.034:f.material_index=2 if c.z<.026 else 1
# el short también deja ver el músculo
sa=so.data.attributes.new('mu','FLOAT','POINT');sn=so.data.materials[0].node_tree;q=sn.nodes.new('ShaderNodeAttribute');q.attribute_name='mu';pb_=sn.nodes['Principled BSDF'];pb_.inputs['Emission Color'].default_value=(1,.03,.01,1);ml=sn.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.75;sn.links.new(q.outputs[2],ml.inputs[0]);sn.links.new(ml.outputs[0],pb_.inputs['Emission Strength'])
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/311770458818/scratchpad/tresd/maniqui3.blend')
print('listo',len(bo.data.vertices),'huesos',len(ar.bones))
