"""Contact sheet renderer used while tailoring."""
import bpy, numpy as np, sys, time
from mathutils import Vector
def material(name,color,rough=.7):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; return m
def sheet(objects,path,center=(0,0,.65),span=1.4,views=(0,90,180,235),px=420):
    sc=bpy.context.scene; made=[]
    for k,a in enumerate(views):
        e=bpy.data.objects.new('turn',None); sc.collection.objects.link(e); e.location=(k*span*.72,0,0); e.rotation_euler=(0,0,np.radians(a)); made.append(e)
        for o in objects:
            d=o.copy(); d.animation_data_clear(); d.parent=e; d.hide_render=False; sc.collection.objects.link(d); made.append(d)
    for o in objects:o.hide_render=True
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); c.data.type='ORTHO'; n=len(views); c.data.ortho_scale=max(span*.72*n,span); sc.collection.objects.link(c); sc.camera=c
    c.location=(span*.72*(n-1)/2,-6,center[2]); c.rotation_euler=(np.pi/2,0,0); made.append(c)
    s=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); s.data.energy=3; s.rotation_euler=(np.radians(52),0,np.radians(38)); sc.collection.objects.link(s); made.append(s)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.5,.62,1)
    sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=int(px*n*.72); sc.render.resolution_y=px; sc.render.filepath=path; sc.eevee.taa_render_samples=24
    bpy.ops.render.render(write_still=True)
    for m in made:bpy.data.objects.remove(m)
    for o in objects:o.hide_render=False
