from pathlib import Path
from PIL import Image, ImageEnhance
import numpy as np
R=str(Path(__file__).resolve().parents[3]/'public')+'/'
pal={'.':None,'k':'05060f','n':'101a4a','b':'2038a0','t':'0c4a52','T':'188078','m':'5cd0b0','w':'fcf0c0','y':'f8b830','o':'e07018','r':'c02818','B':'4a2410','g':'8088a0','p':'5c2a80','q':'d0508a'}
def rgb(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
keys=[k for k in pal if pal[k]]
P=np.array([rgb(pal[k]) for k in keys])
def lab(c):
    from skimage.color import rgb2lab
    return rgb2lab(np.clip(c,0,255).reshape(1,-1,3)/255).reshape(-1,3)
def quant(img,use,sat=1.5,con=1.25):
    im=Image.fromarray(img.astype('uint8'));im=ImageEnhance.Color(im).enhance(sat);im=ImageEnhance.Contrast(im).enhance(con)
    a=np.asarray(im).astype(float);idx=[keys.index(u) for u in use]
    L=lab(a);Q=lab(P[idx]);d=((L[:,None]-Q[None])**2).sum(-1)
    return np.array(use)[d.argmin(1)].reshape(a.shape[:2])
def down(p,w,h,box=None):
    im=Image.open(R+p).convert('RGBA')
    if box: im=im.crop(box)
    a=np.asarray(im).astype(float);A=a[...,3:]/255
    pm=Image.fromarray((a[...,:3]*A).astype('uint8')).resize((w,h),Image.BOX)
    al=Image.fromarray((A[...,0]*255).astype('uint8')).resize((w,h),Image.BOX)
    al=np.asarray(al)/255.;c=np.asarray(pm)/np.maximum(al,.02)[...,None]
    return c,al
def sprite(p,w,h,use,th=.5):
    c,al=down(p,w,h);q=quant(c,use)
    m=al>th;q=np.where(m,q,'.')
    # dark outline outside
    out=q.copy()
    for y in range(h):
        for x in range(w):
            if not m[y,x]:
                n=[(y+dy,x+dx) for dy,dx in ((0,1),(0,-1),(1,0),(-1,0))]
                if any(0<=a<h and 0<=b<w and m[a,b] for a,b in n): out[y,x]='k'
    return out
def show(q,s=8,bg='101a4a'):
    h,w=q.shape;a=np.zeros((h,w,3),'uint8')
    for y in range(h):
        for x in range(w): a[y,x]=rgb(pal[q[y,x]] if q[y,x]!='.' else bg)
    return Image.fromarray(a).resize((w*s,h*s),Image.NEAREST)
e=sprite('june/engine.webp',61,26,'k t T m y w o B g'.split())
c=sprite('june/coach.webp',61,26,'k t T m y w B g'.split())
# waterfront: whole width 1000 units x 428; keep buildings 90..240
im=Image.open(R+'july/waterfront.webp');W,H=im.size
c2,al=down('july/waterfront.webp',190,40,(0,int(H*.10),W,int(H*.56)))
s=quant(c2,'k n b p q o y w g'.split(),1.6,1.35)
ims=[show(e),show(c),show(s)]
S=Image.new('RGB',(max(i.width for i in ims),sum(i.height+8 for i in ims)));y=0
for i in ims: S.paste(i,(0,y));y+=i.height+8
S.save('pix.png')
np.save('engine.npy',e);np.save('coach.npy',c)
