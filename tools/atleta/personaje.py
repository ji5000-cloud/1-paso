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

# ---- pone el esqueleto al personaje del dueño (personaje.glb ya limpio en pj0.blend)
R='/tmp/claude-0/s/311770458818/scratchpad/tresd/'
P=np.array([[p[0]*.1,-p[2]*.1,(p[1]-floor)*.1] for p in V]);J={k:np.array([p[0]*.1,-p[2]*.1,(p[1]-floor)*.1]) for k,p in J.items()};H=P[[i for n,f in F if n=='body' for i in f],2].max()
bpy.ops.wm.open_mainfile(filepath=R+'pj0.blend');sc=bpy.context.scene;bo=[o for o in sc.objects if o.type=='MESH'][0];bo.name='cuerpo';me=bo.data
SC=1.94/.9985;zo=.5001
T=lambda x,y,z:np.array([x,y-.02,z+zo])*SC
for v in me.vertices:v.co=Vector(T(*v.co))
j=lambda n,p='head':J[n+'____'+p]
def sym(p):return {'L':T(*p),'R':T(-p[0],p[1],p[2])}
TG=dict(sho=sym((.110,.050,.266)),elb=sym((.146,.058,.122)),wri=sym((.168,.020,.012)),hnd=sym((.168,.006,-.045)),hip=sym((.055,.016,-.012)),kne=sym((.075,.024,-.208)),ank=sym((.101,.040,-.415)),toe=sym((.115,-.045,-.470)))
mid=lambda a,b:(a+b)/2
seg={}
def frame(d,ref):
    d=d/np.linalg.norm(d);x=ref-d*ref.dot(d);x/=np.linalg.norm(x);return np.stack([x,np.cross(d,x),d],1)
def add(n,a,b,a2,b2,wr,ref=np.array([0,-1.,0]),ref2=None,lat=None):
    l=np.linalg.norm(b-a);l2=np.linalg.norm(b2-a2);A=frame(b-a,ref);B=frame(b2-a2,ref if ref2 is None else ref2);k=np.diag([wr if lat is None else lat,wr,l2/l]);seg[n]=(a,a2,B@k@A.T)
pel=mid(j('upperleg01.L'),j('upperleg01.R'));pel2=mid(TG['hip']['L'],TG['hip']['R']);ne=j('neck01');ne2=T(0,.030,.335);he=j('head');he2=T(0,.014,.380);tp=np.array([he[0],he[1],H]);tp2=T(0,.014,.497)
add('torso',pel,ne,pel2,ne2,1.0);add('cuello',ne,he,ne2,he2,1.0);add('cabeza',he,tp,he2,tp2,1.1)
for q in 'LR':
    add('ub'+q,j('upperarm01.'+q),j('lowerarm01.'+q),TG['sho'][q],TG['elb'][q],1.15);add('fb'+q,j('lowerarm01.'+q),j('wrist.'+q),TG['elb'][q],TG['wri'][q],1.1)
    sg=1 if q=='L' else -1;k0=j('finger3-1.'+q)
    # la palma mira hacia el cuerpo
    pn=np.cross(j('finger2-1.'+q)-j('wrist.'+q),j('finger5-1.'+q)-j('wrist.'+q))*(-sg);pn/=np.linalg.norm(pn)
    add('mn'+q,j('wrist.'+q),j('finger3-3.'+q),TG['wri'][q],TG['hnd'][q],.9,pn,np.array([-sg,0.05,0]))
    add('mu'+q,j('upperleg01.'+q),j('lowerleg01.'+q),TG['hip'][q],TG['kne'][q],1.1);add('pi'+q,j('lowerleg01.'+q),j('foot.'+q),TG['kne'][q],TG['ank'][q],1.1);add('pe'+q,j('foot.'+q),j('toe1-1.'+q),TG['ank'][q],TG['toe'][q],1.1,np.array([0,0,1.]))
def segof(b):
    q=b[-1] if b[-2]=='.' else ''
    for pre,s_ in (('upperarm','ub'),('lowerarm','fb'),('wrist','mn'),('metacarpal','mn'),('finger','mn'),('upperleg','mu'),('lowerleg','pi'),('foot','pe'),('toe','pe')):
        if b.startswith(pre):return s_+q
    if b.startswith('neck'):return 'cuello'
    if q=='' and any(b.startswith(p) for p in ('root','spine')):return 'torso'
    if b.startswith(('clavicle','shoulder','breast','pelvis')):return 'torso'
    return 'cabeza'
ap=lambda s_,p:seg[s_][1]+seg[s_][2]@(p-seg[s_][0])
# cuerpo guía deformado a la misma pose
n_=len(P);PW=np.zeros((n_,3));tw=np.zeros(n_);BW={}
for b,l in W.items():
    M_=seg[segof(b)]
    for i,w in l:PW[i]+=w*ap(segof(b),P[i]);tw[i]+=w;BW.setdefault(i,[]).append((b,w))
ok=sorted({i for n,f in F if n=='body' for i in f if tw[i]>.5});PW[ok]/=tw[ok][:,None]
# huesos
ar=bpy.data.armatures.new('rig');ao=bpy.data.objects.new('rig',ar);sc.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT');NB={}
for n,b in sk['bones'].items():
    h=ap(segof(n),J[b['head']])
    for pre,key in (('upperarm01','sho'),('lowerarm01','elb'),('wrist','wri'),('upperleg01','hip'),('lowerleg01','kne'),('foot','ank')):
        if n.startswith(pre):h=TG[key][n[-1]]
    NB[n]=h
for n,b in sk['bones'].items():
    kids=[c for c,x in sk['bones'].items() if x['parent']==n and x['head']==b['tail']];t=NB[kids[0]] if kids else ap(segof(n),J[b['tail']])
    e=ar.edit_bones.new(n);e.head=NB[n];e.tail=t
    if (e.tail-e.head).length<1e-4:e.tail=e.head+Vector((0,0,.01))
for n,b in sk['bones'].items():
    if b['parent']:ar.edit_bones[n].parent=ar.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
# pesos: se copian del cuerpo guía, separando brazo de torso para que no se mezclen
from mathutils.kdtree import KDTree
isarm={i:sum(w for b,w in BW[i] if segof(b)[:2] in('ub','fb','mn'))/tw[i]>.5 for i in ok}
K_={}
for nm,ss in (('arm',[i for i in ok if isarm[i]]),('rest',[i for i in ok if not isarm[i]]),('all',ok)):
    t=KDTree(len(ss))
    for i in ss:t.insert(PW[i],i)
    t.balance();K_[nm]=t
nv=len(me.vertices);names=list(W);ix={b:k for k,b in enumerate(names)};WM=np.zeros((nv,len(names)))
for v in me.vertices:
    x=abs(v.co.x)/SC;z=v.co.z/SC-zo
    lim=.100 if z>.10 else .100+(.10-z)*.35 if z>-.03 else .130
    lim=lim if z<.10 else .100+.05*max(0,z-.14);g='all' if z>.215 else 'arm' if (x>lim and z>-.085) else 'rest'
    for co,i,d in K_[g].find_n(v.co,6):
        k=1/(d+.004)**2
        for b,w in BW[i]:WM[v.index,ix[b]]+=k*w/tw[i]
WM/=WM.sum(1,keepdims=True)
E=np.array([e.vertices[:] for e in me.edges]);deg=np.bincount(E.ravel(),minlength=nv)[:,None]
for _ in range(5):
    A=np.zeros_like(WM);np.add.at(A,E[:,0],WM[E[:,1]]);np.add.at(A,E[:,1],WM[E[:,0]]);WM=.5*WM+.5*A/deg
WM/=WM.sum(1,keepdims=True)
for k,b in enumerate(names):
    idx=np.nonzero(WM[:,k]>.004)[0]
    if len(idx):
        g=bo.vertex_groups.new(name=b)
        for i in idx:g.add([int(i)],float(WM[i,k]),'REPLACE')
bo.parent=ao;a=bo.modifiers.new('rig','ARMATURE');a.object=ao;a.use_deform_preserve_volume=True
# subdividir antes, para curvas suaves y un brillo de músculo fino
bpy.context.view_layer.objects.active=bo;q=bo.modifiers.new('s','SUBSURF');q.levels=2;q.render_levels=2;bo.modifiers.move(1,0);bpy.ops.object.modifier_apply(modifier='s')
for f in me.polygons:f.use_smooth=True
nn=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('normal',nn);nn=nn.reshape(-1,3);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)/SC;co[:,1]+=.02;co[:,2]-=zo
# pixeles (0..640) de la vista frontal: centro x=0, z=.42, ancho .16
px=320+co[:,0]/.16*640;py=320-(co[:,2]-.42)/.16*640
ix_=323+(px-322)*1.0;iy=np.interp(py,[150,230,262,300,415,472,580,640],[195,268,297,350,447,492,604,655])
sm_=lambda v,p,q:np.clip((v-p)/(q-p),0,1)
fx=abs(px-322);mask=sm_(-nn[:,1],.12,.45)*sm_(-fx,-158,-140)*sm_(py,178,196)*sm_(-py,-592,-574)
# la línea del pelo del modelo: arriba al centro y más baja a los lados; el mechón que cuelga queda afuera
mask*=sm_(py-(168+np.maximum(0,fx-60)*1.05),8,26)*np.where(py<250,sm_(co[:,1],-.0455,-.0425),1)
uv=me.uv_layers.new(name='cara');lv=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',lv);U=np.stack([ix_[lv]/640,1-iy[lv]/640],1).ravel();uv.data.foreach_set('uv',U);me.uv_layers.active_index=0
ax_=sm_(abs(co[:,0]),.062,.085)*sm_(-abs(co[:,0]),-.168,-.145)*sm_(co[:,2],.085,.12)*sm_(-co[:,2],-.262,-.225)
gx=bo.vertex_groups.new(name='axila')
for i in np.nonzero(ax_>.02)[0]:gx.add([int(i)],float(ax_[i]),'REPLACE')
_h=me.attributes.new('mpelo','FLOAT','POINT');_h.data.foreach_set('value',sm_(co[:,2],.352,.362)*(1-mask))
_m=me.attributes.new('mcara','FLOAT','POINT');_m.data.foreach_set('value',mask*mask*(3-2*mask))
me.attributes.new('mu','FLOAT','POINT')
m=me.materials[0];nt=m.node_tree;b=nt.nodes['Principled BSDF'];src=b.inputs['Base Color'].links[0].from_socket
def pinta(dst):
    t0=src.node;t0.image=bpy.data.images.load(R+'tex1.png');u0=nt.nodes.new('ShaderNodeUVMap');u0.uv_map=me.uv_layers[0].name;nt.links.new(u0.outputs[0],t0.inputs[0])
    t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(R+'cara-img.png');u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='cara';nt.links.new(u.outputs[0],t.inputs[0]);a_=nt.nodes.new('ShaderNodeAttribute');a_.attribute_name='mcara';q_=nt.nodes.new('ShaderNodeMix');q_.data_type='RGBA';nt.links.new(a_.outputs[2],q_.inputs[0]);nt.links.new(src,q_.inputs[6]);nt.links.new(t.outputs[0],q_.inputs[7]);return q_.outputs[2]
src=pinta(None)
# pelo castaño: solo lo oscuro de la cabeza
sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(src.node.inputs[6].links[0].from_socket,sp.inputs[0]);lt=nt.nodes.new('ShaderNodeMapRange');lt.inputs[1].default_value=.16;lt.inputs[2].default_value=.07;nt.links.new(sp.outputs[0],lt.inputs[0]);hh=nt.nodes.new('ShaderNodeAttribute');hh.attribute_name='mpelo';mu_=nt.nodes.new('ShaderNodeMath');mu_.operation='MULTIPLY';nt.links.new(hh.outputs[2],mu_.inputs[0]);nt.links.new(lt.outputs[0],mu_.inputs[1])
hc_=nt.nodes.new('ShaderNodeMix');hc_.data_type='RGBA';hc_.blend_type='MULTIPLY';hc_.inputs[7].default_value=(1.9,1.15,.88,1);hc_.clamp_result=False;nt.links.new(mu_.outputs[0],hc_.inputs[0]);nt.links.new(src,hc_.inputs[6]);src=hc_.outputs[2]
at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='mu';mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';ml=nt.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.85
nt.links.new(at.outputs[2],ml.inputs[0]);nt.links.new(ml.outputs[0],mx.inputs[0]);nt.links.new(src,mx.inputs[6]);mx.inputs[7].default_value=(.8,.03,.015,1);nt.links.new(mx.outputs[2],b.inputs['Base Color']);b.inputs['Emission Color'].default_value=(1,.03,.01,1);m2=nt.nodes.new('ShaderNodeMath');m2.operation='MULTIPLY';m2.inputs[1].default_value=.55;nt.links.new(at.outputs[2],m2.inputs[0]);nt.links.new(m2.outputs[0],b.inputs['Emission Strength'])
for l in list(b.inputs['Metallic'].links)+list(b.inputs['Roughness'].links):nt.links.remove(l)
b.inputs['Metallic'].default_value=0;b.inputs['Roughness'].default_value=.65
for p_ in ao.pose.bones:p_.rotation_mode='QUATERNION'
from mathutils import Quaternion
for q,g_ in (('L',1),('R',-1)):
    for bn,an in (('clavicle.',5),('shoulder01.',5),('upperarm01.',24)):
        pb_=ao.pose.bones[bn+q];M=pb_.matrix.copy();t_=M.translation.copy();r_=(Quaternion((0,-1,0),math.radians(an)*g_)@M.to_quaternion()).to_matrix().to_4x4();r_.translation=t_;pb_.matrix=r_;bpy.context.view_layer.update()
bpy.context.view_layer.objects.active=bo
bpy.ops.object.modifier_apply(modifier='rig');sm0=bo.modifiers.new('z','SMOOTH');sm0.factor=.5;sm0.iterations=45;sm0.vertex_group='axila';bpy.ops.object.modifier_apply(modifier='z');bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='POSE');bpy.ops.pose.armature_apply();bpy.ops.object.mode_set(mode='OBJECT');a=bo.modifiers.new('rig','ARMATURE');a.object=ao
cs=bo.modifiers.new('suave','CORRECTIVE_SMOOTH');cs.factor=.7;cs.iterations=60;cs.smooth_type='LENGTH_WEIGHTED';cs.use_only_smooth=False;cs.vertex_group='axila'
bpy.ops.wm.save_as_mainfile(filepath=R+'pj.blend');print('listo',len(me.vertices),'sin guia',nv-int((WM.sum(1)>.99).sum()))
