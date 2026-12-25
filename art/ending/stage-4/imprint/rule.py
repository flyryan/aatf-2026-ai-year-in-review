"""One rule for the dents in every light, held against the renders: rule.py RAW FIELD wide|tall [DEPTH]
light on a dent / light on the flat paper = 1 + K * low * (slope of the film's word towards the light)
K = depth / (.45 * size of a page unit); low = cotangent of the light's height. Needs the renders at depth 0 too."""
import sys,numpy as np
from look import *
raw,field,shape=sys.argv[1:4];D=float((sys.argv[4:] or [.06])[0]);MM={'wide':250/710,'tall':170/410}[shape];K=D/(.45*MM)
z,s=Shot(raw,field,shape,0.),Shot(raw,field,shape,D);load=lambda n,d:np.load(f'{raw}/{shape}-{n}-{d:.2f}.npy');gy,gx=[g*z.q for g in np.gradient(z.f)];fx,fy=z.map(gx),z.map(gy);g=np.hypot(fx,fy)
b=load('burst',0);core=cv2.erode((z.inside&z.on&(b>.9*np.median(b[z.flat]))).astype(np.uint8),np.ones((9,9)))>0;strong=core&(g>.06);says=lambda v:f'{100*np.percentile(v,2):+6.1f} to {100*np.percentile(v,98):+5.1f} %';rule={}
print(f'{shape}, {D} mm: the darkest and brightest 2 % of the strokes, against flat paper')
for n in z.L:
    r=load(n,D)/load(n,0)-1;m=core&(g>.02);v,*_=np.linalg.lstsq(np.stack([fx[m],fy[m]],1)*K,r[m],rcond=None);low=np.hypot(*v);p=rule[n]=K*(v[0]*fx+v[1]*fy)
    # A stroke across the light has its slope along it.
    c=np.abs(p)/(K*low*np.maximum(g,1e-6));w=[100*np.sqrt(np.mean(p[strong&(c>=a)&(c<e)]**2)) for a,e in((.87,1.01),(.5,.87),(0,.5))]
    print(f'{n:6s} comes from {v[0]/low:+.3f},{v[1]/low:+.3f}, low {low:.2f} | render {says(r[strong])} | rule {says(p[strong])} | alike {np.corrcoef(r[strong],p[strong])[0,1]:.3f} | across {w[0]:.1f}, slanted {w[1]:.1f}, along {w[2]:.1f} %')
lum=np.array([.2126,.7152,.0722])
for n,w in MOMENTS.items():
    f=lambda k,d:load(k,d)[...,None]/np.median(load(k,0)[z.flat]);t=sum(w.values());r=sum(f(k,D)*c for k,c in w.items())/sum(f(k,0)*c for k,c in w.items())@lum-1;p=sum(rule[k][...,None]*c for k,c in w.items())/t@lum;print(f'{n:6s} all lights together: render {says(r[strong])} | rule {says(p[strong])}')
