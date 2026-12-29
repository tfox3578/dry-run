import base64,io,json
from PIL import Image
def enc(im,q):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
A={};pos={}
import numpy as np
def grade(n):   # same lift on both floors so they stay matched
    a=np.asarray(Image.open(f'r/{n}.png').convert('RGB')).astype('f4')/255
    a=a**.86*(1.30 if n=='dry' else 1.12);a=np.where(a>.8,.8+(1-np.exp(-(a-.8)/.2))*.2,a)
    return Image.fromarray((a*255).clip(0,255).astype('u1'))
for n in('dry','wet'):A[n]=enc(grade(n),78)
for n in('wand','wide'):
    i=Image.open(f'r/{n}.png').convert('RGBA');a=i.split()[3].point(lambda v:255 if v>5 else 0);bb=a.getbbox()
    pos[n]=[bb[0],bb[1],bb[2]-bb[0],bb[3]-bb[1]];A[n]=enc(i.crop(bb),86)
    if n=='wide':
        w=bb[2]-bb[0];c=(bb[0]+bb[2])//2;hd=i.crop((230,200,850,470));s=Image.new('RGBA',(620,620));s.paste(hd,(0,170));A['head']=enc(s.resize((160,160)),80)
m=Image.open('r/mover.png').convert('RGBA');al=np.asarray(m.split()[3]).astype('f4');yy,xx=np.mgrid[0:520,0:520];al*=np.clip(np.minimum.reduce([xx,yy,519-xx,519-yy])/70.,0,1);m.putalpha(Image.fromarray(al.astype('u1')));A['mover']=enc(m.transpose(Image.FLIP_LEFT_RIGHT),86)
A['pos']=pos
open('site/assets.js','w').write('// Blender renders, packed by build.py\nconst ART='+json.dumps(A,indent=0)+';\n')
print({k:len(v)//1024 for k,v in A.items()},pos)
