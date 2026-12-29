import sys;sys.path.insert(0,'.')
from common import *
W=float(sys.argv[1]);out=sys.argv[2];scale=float(sys.argv[3]);spp=int(sys.argv[4])
s=reset(int(1080*scale),int(2400*scale),spp,True);cam(s);lights(s,1.0)
s.view_settings.look='AgX - High Contrast'
g,gb=mat('green',(.0,.235,.035),.24,coat=1);blk,_=mat('rub',(.012,.012,.013),.55);st,_=mat('steel',(.75,.76,.77),.17,1)
org,_=mat('org',(.95,.16,.005),.3,coat=1);clr,cb=mat('clear',(.75,.95,.9),.03,trans=.0,coat=1);cb.inputs['Base Color'].default_value=(.10,.17,.17,1)
yh=1.25;h=W/2;z0=.010
# tapered head: cross-sections from lip (far, +y) to neck (near, -y)
secs=[(yh+.050,h,z0,z0+.022),(yh+.028,h,z0,z0+.046),(yh-.02,h*.97,z0+.004,z0+.062),(yh-.075,h*.62+.01,z0+.018,z0+.082),(yh-.125,.05,z0+.04,z0+.105),(yh-.16,.032,z0+.062,z0+.122)]
v=[];f=[]
for y,w,a,b in secs:v+=[(-w,y,a),(w,y,a),(w,y,b),(-w,y,b)]
for i in range(len(secs)-1):
    for j in range(4):f.append((i*4+j,i*4+(j+1)%4,i*4+4+(j+1)%4,i*4+4+j))
f+=[(3,2,1,0),(20,21,22,23)]
o=meshobj(s,'head',v,f,g,.007,4)
bpy.context.view_layer.objects.active=o;o.select_set(True)
import bmesh
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
box(s,'lip',(0,yh+.056,z0+.010),(W+.012,.017,.020),st,.004)
box(s,'squeegee',(0,yh+.067,z0+.006),(W+.004,.006,.012),blk,.002)
# sight window, set into the sloped top
def top(y):
    for (a,_,_,za),(b,_,_,zb) in zip(secs,secs[1:]):
        if b<=y<=a:t=(a-y)/(a-b);return za+(zb-za)*t
def slab(name,y1,y2,w1,w2,m,lift,th=.004):
    a,b=top(y1)+lift,top(y2)+lift
    vv=[(-w1,y1,a),(w1,y1,a),(w2,y2,b),(-w2,y2,b)];vv+=[(x,y,z-th) for x,y,z in vv]
    return meshobj(s,name,vv,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,.0015)
slab('frame',yh+.020,yh-.014,h*.88,h*.86,blk,.0035);slab('win',yh+.015,yh-.009,h*.85,h*.835,clr,.006)
slab('orange',yh-.024,yh-.033,h*.86,h*.80,org,.003)
for sx in(-1,1):
    bpy.ops.mesh.primitive_cylinder_add(radius=.026,depth=.02,location=(sx*(h+.012),yh-.005,.03),rotation=(0,math.pi/2,0),vertices=48)
    c=bpy.context.object;c.data.materials.append(blk);b=c.modifiers.new('b','BEVEL');b.width=.004;b.segments=3
    for p in c.data.polygons:p.use_smooth=True
    for t in(-.35,.35):
        bpy.ops.mesh.primitive_cylinder_add(radius=.0055,depth=.004,location=(sx*h*.52+t*.05,yh-.043,top(yh-.043)+.002),vertices=6)
        bpy.context.object.data.materials.append(st)
# tube: rises towards the operator at the bottom of the screen
A=Vector((0,yh-.15,z0+.09));dr=Vector((0,-1,.42)).normalized()
P=lambda d:tuple(A+dr*d)
tube(s,'collar',[P(-.01),P(.05)],.034,blk);tube(s,'ring',[P(.052),P(.066)],.031,org)
tube(s,'tube',[P(.03),P(1.25)],.0245,st)
tube(s,'sleeve',[P(.40),P(.66)],.0285,g);tube(s,'grip',[P(.95),P(1.22)],.031,blk)
for i in range(9):tube(s,'rb',[P(.98+i*.026),P(.987+i*.026)],.0335,blk)
tube(s,'cuff',[P(1.22),P(1.30)],.034,org)
# corrugated hose off the bottom
hp=[Vector(P(1.28)),Vector(P(1.5)),Vector((.03,-.75,.55)),Vector((.07,-1.2,.42)),Vector((.03,-1.7,.3)),Vector((-.05,-2.3,.2))]
tube(s,'hose',[tuple(p) for p in hp],.026,blk)
def bez(t):
    q=t*(len(hp)-1);i=min(int(q),len(hp)-2);u=q-i
    p0,p1,p2,p3=hp[max(i-1,0)],hp[i],hp[i+1],hp[min(i+2,len(hp)-1)]
    return .5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3)
bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,.009));c=bpy.context.object;c.is_shadow_catcher=True
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=out
bpy.ops.render.render(write_still=True)
