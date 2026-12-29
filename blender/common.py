import bpy,math,numpy as np
from mathutils import Vector
TH=math.radians(20);D=5.0;FOV=2*math.atan(1.45/5)
def reset(w,h,spp,transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles
    c.device='CPU';c.samples=spp;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.film_transparent=transparent
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    return s
def mat(name,col,rough=.5,metal=0,coat=0,trans=0,spec=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    if not b:
        n=m.node_tree.nodes;b=n.new('ShaderNodeBsdfPrincipled');o=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat
    b.inputs['Transmission Weight'].default_value=trans;b.inputs['Specular IOR Level'].default_value=spec
    return m,b
def cam(scene):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=FOV
    o=bpy.data.objects.new('c',c);scene.collection.objects.link(o)
    o.location=(0,-D*math.sin(TH),D*math.cos(TH));o.rotation_euler=(TH,0,0);scene.camera=o;return o
def area(scene,loc,target,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size;l.color=col
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('a',l);scene.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def lights(scene,k=1):
    area(scene,(-3.2,2.6,3.2),(0,.1,0),1.6,210*k,(1,.95,.87),2.4)
    area(scene,(3,-2,4.5),(0,0,0),3,55*k,(.86,.93,1))
    w=bpy.data.worlds.new('w');scene.world=w;w.use_nodes=True
    bg=w.node_tree.nodes.get('Background')
    if not bg:
        n=w.node_tree.nodes;bg=n.new('ShaderNodeBackground');o=n.new('ShaderNodeOutputWorld');w.node_tree.links.new(bg.outputs[0],o.inputs[0])
    bg.inputs[0].default_value=(.8,.87,.95,1);bg.inputs[1].default_value=.35*k
def meshobj(scene,name,v,f,m=None,bevel=0,seg=3,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.validate();me.update()
    o=bpy.data.objects.new(name,me);scene.collection.objects.link(o)
    if m:me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.harden_normals=True
    return o
def box(scene,name,c,s,m,bevel=.002):
    x,y,z=[q/2 for q in s];cx,cy,cz=c
    v=[(cx+a*x,cy+b*y,cz+d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return meshobj(scene,name,v,f,m,bevel)
def tube(scene,name,pts,r,m,cyc=False,res=24):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=8;c.use_fill_caps=True;c.resolution_u=res
    s=c.splines.new('NURBS');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*q,1)
    s.use_endpoint_u=True;s.order_u=min(4,len(pts));s.use_cyclic_u=cyc
    o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);c.materials.append(m);return o
