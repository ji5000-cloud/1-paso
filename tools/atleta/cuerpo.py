# Arma el atleta (cuerpo, short, pelo, esqueleto) y lo guarda en atleta.blend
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
for n,w in (('torso/torso-muscle-pectoral-incr',.6),('torso/torso-muscle-dorsi-incr',.5),('torso/torso-vshape-incr',.45),('stomach/stomach-tone-incr',1.0)):target(n,w)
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
D3=(C-Q)*fade[:,None];C=C+D3*.75
me.vertices.foreach_set('co',C.ravel());me.update()
N=np.zeros(n*3);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
x,y,z=abs(C[:,0]),C[:,1],C[:,2];ga=lambda d,s:np.exp(-(d/s)**2);sm=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
chest=cv(J['spine01____head']).z;nav=hipz+.13;ribs=chest-.06;fr=np.clip(-N[:,1],0,1)**.7*(x<.2)
ab=sm(z,nav-.07,nav-.02)*sm(-z,-ribs-.03,-ribs+.02)*fr;h=ribs-nav
d=-.0075*ga(x,.009)*ab-.006*ga(x-.082,.014)*ab+.004*ga(x-.043,.03)*ab
for t in (.12,.42,.72):d+=-.0065*ga(z-(nav+h*t),.0085)*ab*ga(x-.04,.045)
ba=np.clip(N[:,1],0,1)*sm(z,hipz+.08,hipz+.16)*sm(-z,-neckz+.02,-neckz+.1);d+=-.009*ga(x,.016)*ba+.004*ga(x-.05,.03)*ba*(z<chest)
C=C+N*(d*(~bd))[:,None];me.vertices.foreach_set('co',C.ravel());me.update()
for f in me.polygons:f.use_smooth=True
so,su=mesh('short',short,P)
# el short queda holgado, más abajo que arriba
me=so.data;me.update()
for v in me.vertices:
    n=v.normal;t=(top-v.co.z)/(top-bot);v.co+=n*(.006+.026*max(0,t)**1.2)+Vector((0,0,0))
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
# ojos
for side in 'lr':
    eo,_=mesh('ojo-'+side,[f for n,f in F if n==f'helper-{side}-eye'],P);eo.parent=ao;eo.modifiers.new('rig','ARMATURE').object=ao
# pelo: mechones en punta sobre el cuero cabelludo
head=ar.bones['head'];hb=cv(J['head____head']);ht=max(P[i].z for f in body for i in f);front=min(P[i].y for i in used if P[i].z>ht-.16)
random.seed(4);hv=[];hf=[];c=Vector((0,(front+max(P[i].y for i in used if P[i].z>ht-.16))/2,ht-.115));back=max(P[i].y for i in used if P[i].z>ht-.16)
me=bo.data;me.update();roots=[(v.co.copy(),v.normal.copy()) for v in me.vertices if v.co.z>ht-.13 and (v.co.z>ht-.062 and v.co.y>front+.035 or v.co.y>c.y+.012 and abs(v.co.x)<.2)]
print('raices',len(roots),'alto',round(ht,3))
def lock(p,n,L,w):
    up=Vector((0,.25,1));d=(n*.75+up*.55+Vector((random.uniform(-.25,.25),random.uniform(-.2,.2),random.uniform(-.1,.25)))).normalized();t=d.cross(Vector((.3,1,.2))).normalized();b=d.cross(t);bend=Vector((random.uniform(-.3,.3),random.uniform(0,.35),-.25));s=len(hv);S=5
    for i in range(S+1):
        k=i/S;q=p-n*.006+d*L*k+bend*L*k*k*.6;r=w*(1-k)**.8*(1+.5*k)+.0003
        for j in range(5):a=j*2*math.pi/5;hv.append(q+t*math.cos(a)*r+b*math.sin(a)*r*.55)
    for i in range(S):
        for j in range(5):hf.append([s+i*5+j,s+i*5+(j+1)%5,s+(i+1)*5+(j+1)%5,s+(i+1)*5+j])
for p,n in roots:
    topk=max(0,min(1,(p.z-(ht-.1))/.1))
    for _ in range(2):lock(p+Vector((random.uniform(-.006,.006),random.uniform(-.006,.006),0)),n,.016+.075*topk**1.3*random.uniform(.6,1.1),.0085)
hm=bpy.data.meshes.new('pelo');hm.from_pydata(hv,[],hf);hm.update()
for p in hm.polygons:p.use_smooth=True
ho=bpy.data.objects.new('pelo',hm);sc.collection.objects.link(ho);vg=ho.vertex_groups.new(name='head');vg.add(list(range(len(hv))),1,'REPLACE');ho.parent=ao;ho.modifiers.new('rig','ARMATURE').object=ao
# materiales
def mat(n,col,rough,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a].default_value=v
    return m,b
sm,b=mat('piel',(.36,.17,.1),.5);b.inputs['Subsurface Weight'].default_value=.12;b.inputs['Subsurface Radius'].default_value=(.02,.008,.004)
nt=sm.node_tree;nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=90;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.06;nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
at=bo.data.attributes.new('tono','FLOAT_COLOR','POINT');co=np.zeros(len(bo.data.vertices)*3);bo.data.vertices.foreach_get('co',co);co=co.reshape(-1,3);ey=cv(V[[i for n,f in F if n=='helper-l-eye' for i in f]].mean(0))
X,Y,Zz=abs(co[:,0]),co[:,1],co[:,2];brow=np.exp(-((X-ey.x)/.021)**4)*np.exp(-((Zz-ey.z-.021-.12*(X-ey.x)*(X<ey.x+.01))/.0045)**2)*(Y<ey.y+.02);scalp=np.clip((Zz-(ht-.085))/.02,0,1)*(Y>front+.035)+(Y>c.y+.012)*(Zz>ht-.125)*(X<.2)
k=np.clip(1-.8*brow-.35*np.clip(scalp,0,1),.15,1);at.data.foreach_set('color',np.stack([k,k,k,np.ones_like(k)],1).ravel())
an=nt.nodes.new('ShaderNodeAttribute');an.attribute_name='tono';mixn=nt.nodes.new('ShaderNodeMix');mixn.data_type='RGBA';mixn.blend_type='MULTIPLY';mixn.inputs[0].default_value=1;mixn.inputs[6].default_value=(.36,.17,.1,1);nt.links.new(an.outputs[0],mixn.inputs[7])
# músculo que trabaja: atributo 'mu' (0 a 1), lo llena cada ejercicio
mu=bo.data.attributes.new('mu','FLOAT','POINT');ma=nt.nodes.new('ShaderNodeAttribute');ma.attribute_name='mu';mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA';mx2.inputs[7].default_value=(.8,.03,.015,1);nt.links.new(ma.outputs[2],mx2.inputs[0]);nt.links.new(mixn.outputs[2],mx2.inputs[6]);nt.links.new(mx2.outputs[2],b.inputs['Base Color'])
bo.data.materials.append(sm);so.data.materials.append(mat('tela',(.012,.012,.016),.8)[0]);ho.data.materials.append(mat('pelo',(.72,.68,.6),.45)[0])
em,eb=mat('ojo',(.75,.74,.72),.15)
et=em.node_tree;tc=et.nodes.new('ShaderNodeTexCoord');ob=et.nodes.new('ShaderNodeSeparateXYZ');et.links.new(tc.outputs['Generated'],ob.inputs[0])
vm=et.nodes.new('ShaderNodeVectorMath');vm.operation='DISTANCE';vm.inputs[1].default_value=(.5,0,.5);et.links.new(tc.outputs['Generated'],vm.inputs[0]);rp=et.nodes.new('ShaderNodeValToRGB');rp.color_ramp.interpolation='CONSTANT';e=rp.color_ramp.elements;e[0].color=(.005,.005,.005,1);e[1].position=.3;e[1].color=(.7,.69,.67,1);q=e.new(.13);q.color=(.05,.09,.13,1);et.links.new(vm.outputs['Value'],rp.inputs[0]);et.links.new(rp.outputs[0],eb.inputs['Base Color'])
for o in sc.objects:
    if o.name.startswith('ojo'):o.data.materials.append(em)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/311770458818/scratchpad/tresd/atleta.blend')
print('listo',len(bo.data.vertices),'huesos',len(ar.bones))
