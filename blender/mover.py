import sys;sys.path.insert(0,'.')
from common import *
s=reset(520,520,96,True);s.view_settings.look='AgX - High Contrast'
c=bpy.data.cameras.new('c');c.angle=.42;o=bpy.data.objects.new('c',c);s.collection.objects.link(o);s.camera=o
o.location=(1.5,-1.75,1.45);o.rotation_euler=(Vector((0.02,0.04,.2))-o.location).to_track_quat('-Z','Y').to_euler()
lights(s,.55);area(s,(2.5,-1.5,2.5),(0,0,.2),1.2,45)
g,_=mat('g',(0,.235,.035),.27,coat=1);blk,_=mat('b',(.012,.012,.013),.5);org,_=mat('o',(.95,.16,.005),.3,coat=1);st,_=mat('s',(.75,.76,.77),.2,1);dk,_=mat('d',(.004,.004,.004),.9)
# snail-shell housing: spiral in the x-z plane, extruded in y, outlet pointing -x
cz=.23;pts=[]
for i in range(49):
    a=math.radians(-90-i*270/48)   # bottom, round the back, over the top
    a=math.radians(-90+i*250/48);r=.205-.035*i/48
    pts.append((math.cos(a)*r+.05,cz+math.sin(a)*r))
pts+=[(-.17,.20),(-.33,.165),(-.33,.028),(-.1,.025)]
hw=.15;v=[(x,-hw,z) for x,z in pts]+[(x,hw,z) for x,z in pts];n=len(pts)
f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
ob=meshobj(s,'h',v,f,g,.014,4)
import bmesh
bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
box(s,'mouth',(-.331,0,.097),(.012,.27,.115),dk,.003)
for i in range(5):box(s,'l',(-.338,-.11+i*.055,.097),(.01,.006,.115),blk,.001)
box(s,'rim1',(-.335,0,.158),(.016,.29,.012),blk,.003);box(s,'rim2',(-.335,0,.036),(.016,.29,.012),blk,.003)
def cyl(r,d,loc,m,bev=.004):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,location=loc,rotation=(math.pi/2,0,0),vertices=64);q=bpy.context.object;q.data.materials.append(m)
    for p in q.data.polygons:p.use_smooth=True
    b=q.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;b.limit_method='ANGLE'
cyl(.135,.012,(.05,-hw-.002,cz),blk);cyl(.118,.004,(.05,-hw-.009,cz),dk,.001)
for r in(.115,.094,.073,.052):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.0035,location=(.05,-hw-.018,cz),rotation=(math.pi/2,0,0),major_segments=72);bpy.context.object.data.materials.append(st)
for k in range(4):
    a=k*math.pi/4;tube(s,'sp',[(.05-math.cos(a)*.12,-hw-.015,cz-math.sin(a)*.12),(.05+math.cos(a)*.12,-hw-.015,cz+math.sin(a)*.12)],.0032,st)
cyl(.03,.016,(.05,-hw-.018,cz),org)
tube(s,'handle',[(-.06,0,.40),(-.06,0,.47),(.0,0,.49),(.10,0,.49),(.16,0,.47),(.16,0,.38)],.016,blk)
for x in(-.24,.07):
    for y in(-.11,.11):box(s,'ft',(x,y,.012),(.05,.04,.03),blk,.006)
bpy.ops.mesh.primitive_plane_add(size=6);bpy.context.object.is_shadow_catcher=True
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath='/home/claude/game/r/mover.png'
bpy.ops.render.render(write_still=True)
