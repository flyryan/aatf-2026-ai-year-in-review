# The drawing of the second version: 10,000 short strokes along the painted
# lines of July's own train. Writes public/ending/music/lines.bin
from pathlib import Path
from PIL import Image
import numpy as np, sys, json
from scipy import ndimage as nd
from skimage.feature import canny
from skimage.morphology import skeletonize, remove_small_objects
R=str(Path(__file__).resolve().parents[3]/'public')+'/'
rng=np.random.default_rng(7)
def lines(path,box,scale_w,sigma,k,gold=True,mask=None,mini=14):
    im=Image.open(R+path).convert('RGBA')
    im=im.crop(box) if box else im
    im=im.resize((scale_w,round(im.height*scale_w/im.width)),Image.LANCZOS)
    a=np.asarray(im).astype(float)/255;A=a[...,3];rgb=a[...,:3]*A[...,None]+.35*(1-A[...,None])
    L=rgb@np.array([.3,.59,.11])
    # dark ink: valleys of brightness; gold trim: ridges of (r-b)
    def ridge(f,s):
        H=np.array([[nd.gaussian_filter(f,s,order=(2,0)),nd.gaussian_filter(f,s,order=(1,1))],[nd.gaussian_filter(f,s,order=(1,1)),nd.gaussian_filter(f,s,order=(0,2))]])*s*s
        tr=H[0,0]+H[1,1];d=np.sqrt((H[0,0]-H[1,1])**2+4*H[0,1]**2);l1=(tr+d)/2;l2=(tr-d)/2
        th=.5*np.arctan2(2*H[0,1],H[1,1]-H[0,0]) # orientation of max curvature in x
        return l1,l2,H
    l1,_,H1=ridge(L,sigma);w=np.clip(l1,0,None)
    ink=w>k
    if gold:
        g=np.clip(rgb[...,0]-rgb[...,2],0,1);_,l2,H2=ridge(g,sigma*1.2);ink|=(-l2)>k*1.25
    if mask is not None: ink&=~mask(ink.shape)
    ink=nd.gaussian_filter(nd.binary_closing(ink,iterations=2).astype(float),1.6)>.5
    sk=skeletonize(remove_small_objects(ink,mini))
    sk=remove_small_objects(sk,mini,connectivity=2)
    # tangent from the skeleton itself
    s=nd.gaussian_filter(sk.astype(float),2.2);gy=nd.sobel(s,0);gx=nd.sobel(s,1)
    J=[nd.gaussian_filter(v,2.5) for v in (gx*gx,gx*gy,gy*gy)]
    ang=.5*np.arctan2(2*J[1],J[0]-J[2])+np.pi/2
    ys,xs=np.nonzero(sk)
    return xs,ys,ang[ys,xs],w[ys,xs],rgb[ys,xs],sk
def thin(xs,ys,n):
    # Even spacing: take points far enough from each other (grid hashing), adjusting the distance to reach n
    lo,hi=.5,40;order=rng.permutation(len(xs));best=None
    for _ in range(18):
        d=(lo+hi)/2;cell={};keep=[]
        for i in order:
            cx,cy=int(xs[i]//d),int(ys[i]//d);ok=True
            for a in (-1,0,1):
                for b in (-1,0,1):
                    for j in cell.get((cx+a,cy+b),()):
                        if (xs[i]-xs[j])**2+(ys[i]-ys[j])**2<d*d: ok=False;break
                    if not ok: break
                if not ok: break
            if ok: cell.setdefault((cx,cy),[]).append(i);keep.append(i)
        if len(keep)>=n: best=(keep,d);lo=d
        else: hi=d
    keep,d=best
    keep=np.array(keep);keep=keep[rng.permutation(len(keep))[:n]]
    return keep,d
if __name__=='__main__':
    U=555.
    def wheels(shape):
        y,x=np.mgrid[:shape[0],:shape[1]]*U/shape[1];m=np.zeros(shape,bool)
        for h in (189.9,250.9,312.1): m|=(x-h)**2+(y-177.45)**2<27.5**2
        m|=(np.abs(y-177)<4)&(x>312)&(x<404)
        m|=(x>160)&(x<324)&(y>84)&(y<116) # the name plate is drawn on its own
        return m
    e=lines('june/engine.webp',None,1500,2.0,.018,mask=wheels)
    c=lines('june/coach.webp',None,1500,2.0,.020)
    # The town: the clean edges of the painting, 1000 x 428.6 units
    im=Image.open(R+'july/waterfront.webp').convert('RGB');W,H=im.size;u=W/1000
    a=np.asarray(im.crop((0,int(60*u),W,int(243*u)))).astype(float)/255
    sk=canny(a@np.array([.3,.59,.11]),sigma=2.6,low_threshold=.035,high_threshold=.09)
    sk=remove_small_objects(sk,60,connectivity=2)
    g=nd.gaussian_filter(sk.astype(float),2.4);gy=nd.sobel(g,0);gx=nd.sobel(g,1)
    J=[nd.gaussian_filter(v,3) for v in (gx*gx,gx*gy,gy*gy)];ang=.5*np.arctan2(2*J[1],J[0]-J[2])+np.pi/2
    ys,xs=np.nonzero(sk);s=(xs,ys,ang[ys,xs],None,a[ys,xs],sk)
    for name,q in (('engine',e),('coach',c),('sky',s)):
        print(name,len(q[0]));Image.fromarray((~q[5]*255).astype('uint8')).save(f'sk-{name}.png')

    out=[]
    for kind,(q,n,unit,oy) in enumerate(((e,2900,555/1500,0),(c,1900,555/1500,0),(s,2200,1/u,60))):
        xs,ys,ang,w,rgb,sk=q
        keep,d=thin(xs,ys,n);print(kind,len(keep),'spacing',d)
        o=np.argsort(xs[keep]);keep=keep[o]
        for i in keep: out.append((kind,xs[i]*unit,ys[i]*unit+oy,ang[i]%np.pi,d*unit*1.45,rgb[i]))
    a=np.array([[k*1000,x*16,y*16,an*8000,l*256,int(255*(r@np.array([.3,.6,.1])))] for k,x,y,an,l,r in out]).round().astype('<i2')
    a.tofile(R+'ending/music/lines.bin');print(a.shape)
