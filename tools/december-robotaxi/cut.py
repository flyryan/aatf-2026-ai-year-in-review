# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "opencv-python-headless", "pillow==11.3.0"]
# ///
# Offline. Turn the two approved masters into the film's cels:
#  car.png   the car, cropped                      nose.png  its front third at full size
#  wheel.png  rim and tyre, openings cut out, made exactly 15-fold symmetrical
# and print the crop boxes and silhouette in millimetres (nose = 0, road = 0, y up).
import json,os,numpy as np,cv2
from pathlib import Path
from PIL import Image
HOME=Path(__file__).resolve().parents[2]/'working/december/robotaxi'
HOME.mkdir(parents=True,exist_ok=True);os.chdir(HOME)
M='../../masters/'
S,OX,OY=1.2,252,2494
car=np.asarray(Image.open(M+'december-robotaxi.png').convert('RGBA')).copy()
car[car[...,3]<6]=0
ys,xs=np.where(car[...,3]>20)
x0,x1,y0,y1=xs.min()-4,xs.max()+5,ys.min()-4,ys.max()+5
mm=lambda x,y:((x-OX)/S,(OY-y)/S)
body=car[y0:y1,x0:x1];Image.fromarray(body).save('car.png')
# nose: up to the front door, from under the chin to over the wing sensor
nx1,ny0,ny1=int(OX+1500*S),int(OY-1230*S),int(OY-130*S)
nose=car[ny0:ny1,x0:nx1];Image.fromarray(nose).save('nose.png')
box=lambda a,b,c,d:[round(v,2) for v in (*mm(a,b),(c-a)/S,(d-b)/S)]
out={'body':box(x0,y0,x1,y1),'nose':box(x0,ny0,nx1,ny1)}
mask=(car[...,3]>128).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(mask);print('parts',sorted(st[1:,4])[::-1][:5])
cs,h=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
d=''
for q,k in zip(cs,h[0]):
    if cv2.contourArea(q)<4000:continue
    p=cv2.approxPolyDP(q,2.2,True)[:,0]
    print('hole' if k[3]>=0 else 'outer',len(p),cv2.contourArea(q))
    d+='M'+'L'.join('%d %d'%tuple(round(v) for v in mm(*pt)) for pt in p)+'Z'
out['outline']=d
json.dump(out,open('geometry.json','w'),indent=1);print(out['body'],out['nose'],len(d))
# ---- wheel
w=np.asarray(Image.open(M+'december-robotaxi-wheel.png').convert('RGBA')).astype(np.float32)
r,g,b,a=[w[...,i] for i in range(4)]
key=np.array([0,198,78.]);D=198-78
gap=np.clip((g-np.maximum(r,b)-6)/(D-14),0,1)
c=1023.5;R=940.5
yy,xx=np.mgrid[0:2048,0:2048];rad=np.hypot(xx-c,yy-c)
gap[(rad>R*.62)|(rad<R*.15)]=0
al=1-gap
rgb=w[...,:3]
un=np.where(al[...,None]>.04,(rgb-gap[...,None]*key)/np.maximum(al[...,None],.04),rgb*0+28)
un=np.clip(un,0,255)
# spill: nothing on this wheel is green
m=np.maximum(un[...,0],un[...,2]);un[...,1]=np.minimum(un[...,1],m)
pre=np.dstack([un*al[...,None],al*a])            # premultiplied
pre[...,:3]*=(a/255)[...,None]
# polar resample, keep 24° (72° for the five nuts), feather between spokes
N=15*24*20;Rn=1024
th=np.arange(N)/N*2*np.pi;rr=np.arange(Rn)/Rn*(R+6)
mapx=(c+np.outer(np.sin(th),rr)).astype(np.float32);mapy=(c-np.outer(np.cos(th),rr)).astype(np.float32)
pol=np.dstack([cv2.remap(pre[...,i].astype(np.float32),mapx,mapy,cv2.INTER_LANCZOS4) for i in range(4)])
def fold(n,centre):
    step=N//n;half=step//2;f=step//6   # feather straddles the middle of an opening
    acc=np.zeros((step,Rn,4),np.float32);ww=np.zeros((step,1,1),np.float32)
    for j in range(-half-f,half+f):
        t=min(1,max(0,(half+f-abs(j+.5))/(2*f)));t=t*t*(3-2*t)
        acc[j%step]+=t*pol[(centre*step+j)%N];ww[j%step]+=t
    return np.tile(acc/ww,(n,1,1))
# average every spoke and the tyre over all 15 positions, then keep the sharpest one's ink
spokes=fold(15,1);hub=fold(5,0)
k=np.clip((rr/R-.165)/.01,0,1)[None,:,None]
sym=hub*(1-k)+spokes*k
# tyre: average all the way round, retaining the painted ribs
ring=pol.mean(0,keepdims=True);k=np.clip((rr/R-.70)/.02,0,1)[None,:,None]
sym=sym*(1-k)+(ring*.75+sym*.25)*k
# back to a square cel, 1024 across with the tyre touching a 4 px margin
O=1024;r1=O/2-4;yy,xx=np.mgrid[0:O*2,0:O*2]/2.
dx,dy=xx-O/2+.25,yy-O/2+.25
q=np.hypot(dx,dy)/r1*R/(R+6)*Rn;ang=(np.arctan2(dx,-dy)%(2*np.pi))/(2*np.pi)*N
pad=np.concatenate([sym,sym[:4]],0)
sq=np.dstack([cv2.remap(pad[...,i].astype(np.float32),q.astype(np.float32),ang.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT) for i in range(4)])
sq=cv2.resize(sq,(O,O),interpolation=cv2.INTER_AREA)
A=np.clip(sq[...,3:],0,255);col=np.where(A>2,sq[...,:3]*255/np.maximum(A,2),0)
Image.fromarray(np.dstack([np.clip(col,0,255),A]).astype(np.uint8),'RGBA').save('wheel.png')
