import bpy,numpy as np,math
from mathutils import Vector
R='/tmp/claude-0/s/311770458818/scratchpad/tresd/'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=R+'personaje.glb')
o=[o for o in bpy.data.objects if o.type=='MESH'][0];bpy.context.view_layer.objects.active=o;o.select_set(True);M=o.matrix_world.copy();o.parent=None;o.matrix_world=M;bpy.ops.object.transform_apply()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-5);bpy.ops.object.mode_set(mode='OBJECT')
me=o.data;print('verts',len(me.vertices),'caras',len(me.polygons))
# piezas sueltas
import collections
p=list(range(len(me.vertices)))
def f(a):
    while p[a]!=a:p[a]=p[p[a]];a=p[a]
    return a
for e in me.edges:p[f(e.vertices[0])]=f(e.vertices[1])
print('piezas',collections.Counter(f(i) for i in range(len(p))).most_common(8))
E=[(me.vertices[a].co,me.vertices[b].co) for a,b in (e.vertices for e in me.edges)]
for z in [.47,.43,.40,.375,.35,.33,.31,.28,.25,.22,.19,.16,.13,.10,.06,.03,0,-.03,-.06,-.08,-.10,-.14,-.18,-.21,-.24,-.28,-.32,-.36,-.40,-.43,-.46]:
    pts=[a+(b-a)*((z-a.z)/(b.z-a.z)) for a,b in E if (a.z-z)*(b.z-z)<0];xs=sorted(pts,key=lambda q:q.x);g=[[xs[0]]] if xs else []
    for q in xs[1:]:
        if q.x-g[-1][-1].x>.014:g.append([])
        g[-1].append(q)
    print(z,' | '.join('x %.3f..%.3f y %.3f..%.3f (%d)'%(c[0].x,c[-1].x,min(q.y for q in c),max(q.y for q in c),len(c)) for c in g))
bpy.ops.wm.save_as_mainfile(filepath=R+'pj0.blend')
