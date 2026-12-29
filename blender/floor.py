import sys;sys.path.insert(0,'.')
from common import *
wet=sys.argv[1]=='wet';scale=float(sys.argv[2]);spp=int(sys.argv[3]);crop=len(sys.argv)>4
s=reset(int(1080*scale),int(2400*scale),spp);cam(s);lights(s,1.45)
if crop:
    s.render.use_border=True;s.render.use_crop_to_border=True
    a=[float(q) for q in sys.argv[4].split(',')];s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=a
rng=np.random.default_rng(7)
def vnoise(x,y,f,seed):
    r=np.random.default_rng(seed).random((64,64));x=x*f+20;y=y*f+20
    i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    g=lambda a,b:r[a%64,b%64]
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
Y0=-1.135
sp=.0043;xs=np.arange(-.8,.8,sp);ys=np.arange(Y0+.002,1.85,sp)
X,Y=np.meshgrid(xs,ys);X=X.ravel()+rng.normal(0,sp*.22,X.size);Y=np.maximum(Y.ravel()+rng.normal(0,sp*.22,X.size),Y0)
n=X.size;K=6
bx=np.repeat(X,K);by=np.repeat(Y,K);N=n*K
an=rng.random(N)*2*np.pi;rr=np.sqrt(rng.random(N))*.0016
rx=bx+np.cos(an)*rr;ry=by+np.sin(an)*rr
tc=np.repeat(rng.random(n),K)
lx=(vnoise(bx,by,3.1,1)-.5)*.010+np.repeat(rng.normal(0,.0016,n),K)
ly=(vnoise(bx,by,2.3,2)-.62)*.011+np.repeat(rng.normal(0,.0016,n),K)
H=.0115*(.85+.3*np.repeat(rng.random(n),K))
tx=rx+np.cos(an)*.0013+lx+rng.normal(0,.0005,N);ty=ry+np.sin(an)*.0013+ly+rng.normal(0,.0005,N)
if wet:
    cs=.0135;gi=np.floor(bx/cs).astype(int);gj=np.floor(by/cs).astype(int)
    J=np.random.default_rng(3).random((512,512,2));best=np.full(N,9.);cx=bx.copy();cy=by.copy()
    for di in(-1,0,1):
        for dj in(-1,0,1):
            q=J[(gi+di)%512,(gj+dj)%512];px=(gi+di+q[:,0])*cs;py=(gj+dj+q[:,1])*cs
            d=(px-bx)**2+(py-by)**2;m=d<best;best[m]=d[m];cx[m]=px[m];cy[m]=py[m]
    tx=tx*.42+(cx+lx*1.3)*.58;ty=ty*.42+(cy+ly*1.3)*.58;H=H*.66
P=np.empty((N,4,3),np.float32)
for k,t in enumerate((0,.4,.75,1)):
    b=t**1.5;P[:,k,0]=rx+(tx-rx)*b;P[:,k,1]=ry+(ty-ry)*b;P[:,k,2]=H*(t-.12*t*t)
hc=bpy.data.hair_curves.new('pile');hc.add_curves([4]*N)
hc.points.foreach_set('position',P.ravel())
ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT')
ra.data.foreach_set('value',np.tile(np.array([.00062,.0006,.00052,.00034],np.float32),N))
ca=hc.attributes.new('tone','FLOAT','CURVE');ca.data.foreach_set('value',(tc*.75+rng.random(N)*.25).astype(np.float32))
o=bpy.data.objects.new('pile',hc);s.collection.objects.link(o)
m,b=mat('yarn',(.5,.45,.38),.9);nt=m.node_tree
at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='tone'
rp=nt.nodes.new('ShaderNodeValToRGB');e=rp.color_ramp.elements
k=.62 if wet else 1.32
cols=[(0,(.25,.20,.155)),(.2,(.40,.335,.265)),(.6,(.52,.45,.365)),(1,(.68,.61,.52))]
while len(e)<4:e.new(.5)
for q,(p,c) in zip(e,cols):q.position=p;q.color=(*[(min(v*k,.93))**(1.06 if wet else 1) for v in c],1)
nt.links.new(at.outputs['Fac'],rp.inputs[0]);nt.links.new(rp.outputs[0],b.inputs['Base Color'])
b.inputs['Roughness'].default_value=.27 if wet else .88
b.inputs['Specular IOR Level'].default_value=.75 if wet else .2
if not wet:b.inputs['Sheen Weight'].default_value=.25
hc.materials.append(m)
bk,_=mat('back',(.08,.065,.05) if wet else (.24,.2,.16),1)
meshobj(s,'back',[(-1,Y0,0),(1,Y0,0),(1,2.1,0),(-1,2.1,0)],[(0,1,2,3)],bk)
# hardwood planks run left to right
import random;random.seed(4)
for r in range(6):
    y1=-1.172-r*.083;x=-1-random.random()*.6
    while x<1:
        L=.7+random.random()*.6
        w,wb=mat('w',(.4,.2,.1),.09 if wet else .33,coat=.8 if wet else .25);nt=w.node_tree
        tc_=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value=(1.1,17,1);mp.inputs['Location'].default_value=(random.random()*50,random.random()*50,0)
        nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5;nz.inputs['Detail'].default_value=9;nz.inputs['Distortion'].default_value=.7
        cr=nt.nodes.new('ShaderNodeValToRGB');t=.8+random.random()*.35;kk=.5 if wet else 1
        cr.color_ramp.elements[0].position=.33;cr.color_ramp.elements[1].position=.68
        cr.color_ramp.elements[0].color=(.13*t*kk,.055*t*kk,.022*t*kk,1);cr.color_ramp.elements[1].color=(.40*t*kk,.205*t*kk,.088*t*kk,1)
        bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.12;bp.inputs['Distance'].default_value=.002
        L_=nt.links.new;L_(tc_.outputs['Object'],mp.inputs[0]);L_(mp.outputs[0],nz.inputs['Vector']);L_(nz.outputs[0],cr.inputs[0]);L_(cr.outputs[0],wb.inputs['Base Color']);L_(nz.outputs[0],bp.inputs['Height']);L_(bp.outputs[0],wb.inputs['Normal'])
        box(s,'p',(x+L/2,y1-.0412,-.004),(L-.0016,.0814,.018),w,.0014);x+=L
box(s,'gap',(0,-1.4,-.02),(3,.55,.01),mat('g',(.01,.006,.004),1)[0],0)
al,_=mat('alu',(.72,.70,.66),.16 if wet else .28,1)
prof=[(-.021,.001),(-.017,.0065),(-.008,.0105),(0,.0118),(.008,.0115),(.017,.009),(.021,.004)]
v=[];f=[]
for x in(-1,1):
    for a,z in prof:v.append((x,-1.15+a,z))
for i in range(6):f.append((i,i+1,i+8,i+7))
meshobj(s,'strip',v,f,al)
s.render.image_settings.file_format='PNG';s.render.filepath=f"/home/claude/game/r/{'wet' if wet else 'dry'}{'_c' if crop else ''}.png"
bpy.ops.render.render(write_still=True)
