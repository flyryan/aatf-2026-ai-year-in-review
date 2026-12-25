"""The four painted sheets of the finished shot, from the film's own paintings:
  python3 art/ending/snow/sheets.py          (opencv-python, numpy, pillow, ImageMagick)

Reads public/may/typing-room.webp and public/may/empty-keys.webp, and desk.webp
beside this file: the same desk with nothing on it, painted by Nano Banana 3 from
empty-keys.webp (receipt in usage.json, with the request). Writes sit, plate,
monitor and keys to public/ending/snow/. Units are those of the film's drawing,
1000 to the width of the painting."""
import json,subprocess,tempfile
from pathlib import Path
import cv2,numpy as np
from PIL import Image
R=str(Path(__file__).resolve().parents[3])+'/'
O=R+'public/ending/snow/'
T=tempfile.mkdtemp()+'/'
def webp(src,dst,quality,*extra): subprocess.run(['magick',T+src,*extra,'-quality',str(quality),'-define','webp:alpha-quality=92',O+dst],check=True)

# Skunky without his head and arms, and the two things on the desk.
k=2.048; oy=528
room=np.array(Image.open(R+'public/may/typing-room.webp').convert('RGB'))
H,W=room.shape[:2]
def mask(polys,holes=(),soft=.9):
    m=np.zeros((H,W),np.uint8)
    f=lambda p:[np.round((np.array(p,float)*k+[0,oy])*16).astype(np.int32)]
    for p in polys: cv2.fillPoly(m,f(p),255,cv2.LINE_AA,4)
    for p in holes: cv2.fillPoly(m,f(p),0,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),soft)
body=[(685,362),(688,383),(685,400),(687,428),(700,447),(719,472),(721,505),(721,540),(705,555),(696,571),(668,582),(650,591),(636,606),(630,613),(625,630),(620,655),(615,680),(612,691),(600,686),(575,672),(555,666),(540,671),(531,682),(531,698),(540,709),(560,723),(585,736),(612,746),(640,747),(650,740),(655,722),(668,700),(677,689),(673,705),(675,724),(690,746),(698,751),(912,757),(950,750),(961,741),(975,722),(976,680),(968,670),(950,661),(934,654),(985,630),(1002,622),(1002,272),(985,284),(965,299),(950,320),(935,345),(928,370),(927,400),(931,430),(936,460),(940,490),(938,528),(934,528),(928,492),(917,457),(906,426),(893,396),(880,370),(872,354),(878,360),(893,361),(911,357),(905,345),(890,335),(877,329),(890,316),(903,303),(916,287),(900,291),(875,296),(860,303),(850,309),(838,308),(825,315),(818,325),(800,325),(760,335),(730,346),(712,356),(700,344)]
legs=[[(690,744),(726,752),(672,1012),(627,1012)],[(789,764),(816,764),(811,975),(798,978),(781,970),(780,955)],[(812,764),(855,764),(860,1012),(810,1012)],[(911,757),(949,749),(992,1012),(953,1012)],
 [(675,922),(684,912),(700,917),(813,965),(813,990),(686,934)],[(855,965),(944,912),(955,918),(951,935),(858,990)],[(703,898),(788,861),(798,863),(797,880),(699,922)],[(854,878),(927,905),(930,926),(855,897)]]
m=mask([body]+legs)
out=np.dstack([room,m]); x0,y0=int(525*k),oy+int(268*k)
c=out[y0:oy+int(1010*k),x0:]
Image.fromarray(c).save(T+'sit.png'); webp('sit.png','sit.webp',88)
# monitor and keyboard from the empty desk
e=np.array(Image.open(R+'public/may/empty-keys.webp').convert('RGB')); EH,EW=e.shape[:2]; ek=EW/1400
def em(p,soft=1.):
    m=np.zeros((EH,EW),np.uint8); cv2.fillPoly(m,[np.round(np.array(p,float)*ek*16).astype(np.int32)],255,cv2.LINE_AA,4); return cv2.GaussianBlur(m,(0,0),soft)
mon=[(301,183),(303,166),(315,152),(340,140),(370,131),(500,121),(650,117),(740,121),(752,127),(757,160),(768,300),(774,440),(774,494),(765,505),(733,513),(728,528),(700,540),(680,541),(672,534),(430,580),(425,590),(395,597),(375,591),(268,545),(262,515),(245,500),(240,440),(222,430),(218,350),(217,250),(225,227)]
key=[(386,634),(392,622),(880,510),(896,511),(1040,577),(1047,588),(1045,602),(1035,610),(560,762),(545,764),(410,692),(400,686),(397,668),(388,656)]
for n,p in(('mon',mon),('key',key)):
    mm=em(p); ys,xs=np.where(mm>0); b=[xs.min(),ys.min(),xs.max()+1,ys.max()+1]
    c=np.dstack([e,mm])[b[1]:b[3],b[0]:b[2]]; Image.fromarray(c).save(T+n+'.png')

# The bare desk.
ai=Image.open(R+'art/ending/snow/desk.webp').convert('RGB')
e=Image.open(R+'public/may/empty-keys.webp').convert('RGB'); W,H=e.size
A=np.array(ai.resize((W,H),Image.LANCZOS)).astype(np.float32); E=np.array(e).astype(np.float32)
# align with the original by ECC on the parts that stayed
g=lambda x:cv2.cvtColor(x.astype(np.uint8),cv2.COLOR_RGB2GRAY)
m=np.zeros((H,W),np.uint8); m[:, :int(W*.15)]=255; m[int(H*.55):,int(W*.76):]=255
M=np.eye(2,3,dtype=np.float32)
cc,M=cv2.findTransformECC(g(E),g(A),M,cv2.MOTION_AFFINE,(3,200,1e-6),m,5)
A=cv2.warpAffine(A,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
hole=np.zeros((H,W),np.uint8); k=W/1400
for p in ([(205,150),(300,110),(760,100),(795,130),(805,520),(780,570),(690,560),(440,600),(370,625),(250,580),(195,530),(180,400),(195,200)],[(350,600),(890,490),(1075,560),(1085,630),(560,788),(520,788),(355,700)]):
    cv2.fillPoly(hole,[(np.array(p)*k).astype(np.int32)],255)
# keep the original lamp
lamp=np.zeros((H,W),np.uint8); cv2.fillPoly(lamp,[(np.array([(0,0),(440,0),(440,60),(270,125),(200,170),(165,560),(285,600),(285,665),(0,680)])*k).astype(np.int32)],255)
hole[lamp>0]=0
# The shadows of the monitor belong to it, on the wall and on the desk.
u=W/1000
extra=np.zeros((H,W),np.uint8); [cv2.fillPoly(extra,[(np.array(q)*u).astype(np.int32)],255) for q in ([(118,150),(160,118),(240,118),(240,440),(140,430),(120,360)],[(540,318),(650,296),(600,360),(520,400)])]
hole=np.maximum(hole,extra); hole[lamp>0]=0
hole=cv2.dilate(hole,np.ones((9,9)))
hole[lamp>0]=0
# Light of the old painting, carried over the hole from its rim: wall and desk
# apart, so that neither colours the other.
yy0,xx0=np.mgrid[0:H,0:W]/u
edge=np.where(xx0<658,390-98*xx0/658,292+51*(xx0-658)/342)
wall=yy0<edge
L=lambda x:np.log(np.maximum(cv2.GaussianBlur(x,(0,0),5),3))
D=L(E)-L(A)
c=8; hh,ww=H//c,W//c
gain=np.zeros_like(A)
for part in (wall,~wall):
    inside=cv2.resize((part).astype(np.float32),(ww,hh),interpolation=cv2.INTER_AREA)>.6
    known=inside&(cv2.resize(cv2.dilate(np.maximum(hole,lamp if part is wall else hole),np.ones((25,25))),(ww,hh),interpolation=cv2.INTER_AREA)==0)
    d=cv2.resize(D,(ww,hh),interpolation=cv2.INTER_AREA); x=np.zeros_like(d); k0=known[...,None]
    # start from a wide normalised blur, then relax
    n=cv2.GaussianBlur(known.astype(np.float32),(0,0),14)[...,None]+1e-5
    x=np.where(k0,d,(cv2.GaussianBlur(d*k0,(0,0),14).reshape(d.shape)+1e-5*d[known].mean(0))/n)
    for _ in range(4000):
        p=np.pad(x,((1,1),(1,1),(0,0)),'edge'); y=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4; x=np.where(k0,d,y)
    G=cv2.resize(x.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); gain[part]=G[part]
A=A*np.exp(np.clip(gain,-3,2))
s=cv2.GaussianBlur(cv2.dilate(hole,np.ones((15,15))),(0,0),9).astype(np.float32)[...,None]/255
s=np.minimum(s,1-cv2.GaussianBlur(lamp,(0,0),2).astype(np.float32)[...,None]/255*(hole==0)[...,None])
out=E*(1-s)+A*s
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(T+'plate-empty.png')
# Into the tall room painting, above and below what the wide one shows.
room=np.array(Image.open(R+'public/may/typing-room.webp').convert('RGB')).astype(np.float32)
RH,RW=room.shape[:2]; q=2.048; y0=528; w=RW; h=int(round(562.5*q))
P=np.array(Image.fromarray(np.clip(out,0,255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(np.float32)
sit=np.array(Image.open(T+'sit.png')); body=np.zeros((RH,RW),np.uint8); x0,yy=int(525*q),528+int(268*q); body[yy:yy+sit.shape[0],x0:x0+sit.shape[1]]=sit[...,3]
a=np.zeros((RH,RW),np.float32); a[y0:y0+h]=1
ramp=np.clip((np.arange(RH)-y0)/70,0,1)*np.clip((y0+h-np.arange(RH))/50,0,1); a*=ramp[:,None]
full=room.copy(); pp=room.copy(); pp[y0:y0+h]=P; full=room*(1-a[...,None])+pp*a[...,None]
# What Skunky hides below the desk: fill from around him.
low=cv2.dilate((body>0).astype(np.uint8)*255,np.ones((31,31))); low[:y0+h-70]=0
small=cv2.resize(full,(RW//4,RH//4),interpolation=cv2.INTER_AREA).astype(np.uint8); ms=cv2.resize(low,(RW//4,RH//4),interpolation=cv2.INTER_NEAREST)
fill=cv2.inpaint(small,ms,9,cv2.INPAINT_TELEA); fill=cv2.GaussianBlur(fill,(0,0),6); fill=cv2.resize(fill,(RW,RH),interpolation=cv2.INTER_CUBIC).astype(np.float32)
fill+=np.random.default_rng(3).normal(0,1.6,fill.shape[:2])[...,None]
sm=cv2.GaussianBlur(low,(0,0),6).astype(np.float32)[...,None]/255
full=full*(1-sm)+fill*sm
# The film widens the painting to the left with its own edge, along the slopes of
# the desk, into the dark: room() in src/may/winter.ts. The same here.
LW=int(round(100*q)); yy1,xx1=np.mgrid[0:RH,0:LW].astype(np.float32); ux=(xx1+.5)/q-100; uy=yy1/q-257.8
slope=np.where(uy>=580-ux*.351,.351,np.where(uy>=500-ux*.218,.218,.132)).astype(np.float32)
edge8=np.repeat(cv2.GaussianBlur(full[:,:8].mean(1,keepdims=True),(1,3),0),3,1).astype(np.float32)
ext=cv2.remap(edge8,np.ones_like(ux,dtype=np.float32),((uy+slope*ux+257.8)*q).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
g=(ux+100)/100; c0,c1,c2=[np.array(v,np.float32) for v in ((7,23,38,.871),(12,25,37,.333),(17,24,34,0))]
tn=np.where((g<.5)[...,None],c0+(c1-c0)*(g*2)[...,None],c1+(c2-c1)*(g*2-1)[...,None])
ext=ext*(1-tn[...,3:])+tn[...,:3]*tn[...,3:]; ext+=np.random.default_rng(5).normal(0,1.2,ext.shape[:2])[...,None]
full=np.concatenate([ext,full],1)
Image.fromarray(np.clip(full,0,255).astype(np.uint8)).save(T+'plate.png')
subprocess.run(['magick',T+'plate.png','-resize','1690x',T+'plate-small.png'],check=True)
# The lamp's lever: a small patch, as in the film's other paintings of it (tools/lamp.mjs).
small=Image.open(T+'plate-small.png').convert('RGB'); lever=Image.open(R+'art/lamp/ending-snow-plate.png')
small.paste(lever,tuple(json.load(open(R+'art/lamp/places.json'))['ending-snow-plate']['at']),lever); small.save(T+'plate-small.png')
webp('plate-small.png','plate.webp',84)

# Contact shadows of monitor and keyboard, taken from the film's own painting,
# laid under the two cut-outs.
E=np.array(Image.open(R+'public/may/empty-keys.webp').convert('RGB')).astype(np.float32); H,W=E.shape[:2]; u=W/1000
P=np.array(Image.open(T+'plate-empty.png').convert('RGB')).astype(np.float32)
lum=lambda x:cv2.GaussianBlur(x@np.array([.25,.6,.15],np.float32),(0,0),1.2)
def full(name,x,y,w):
    im=np.array(Image.open(T+name)).astype(np.float32); s=w*u/im.shape[1]
    M=np.float32([[s,0,x*u],[0,s,y*u]]); a=im.copy(); a[...,:3]*=a[...,3:]/255
    q=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR); q[...,:3]/=np.maximum(q[...,3:]/255,1e-3); return q
objs={'monitor':('mon.png',153.78,82.22,400.89),'keys':('key.png',274.22,363.11,475.56)}
im={k:full(*v) for k,v in objs.items()}
solid={k:v[...,3]>90 for k,v in im.items()}
both=solid['monitor']|solid['keys']
ratio=np.clip(lum(E)/np.maximum(lum(P),1),.06,1)
# Under the objects themselves the shadow goes on, so that no light rim shows.
dark=1-ratio; m=cv2.dilate(both.astype(np.uint8),np.ones((5,5)))
d={k:cv2.distanceTransform((~v).astype(np.uint8),cv2.DIST_L2,5)/u for k,v in solid.items()}
yy,xx=np.mgrid[0:H,0:W]/u
# Behind the back edge of the keyboard the shadow is the monitor's.
near=np.where((d['monitor']<=d['keys'])|(yy<np.where(xx<640,445-(xx-276)*.2253,363)),0,1)
boxes={'monitor':(112,40,520,412),'keys':(252,340,520,222)}
for i,k in enumerate(objs):
    a=dark*(near==i)*(1-m)*np.clip((62-d[k])/40,0,1)
    a[dark<.035]=0
    ring=cv2.GaussianBlur(a.astype(np.float32),(0,0),2.5); w=cv2.GaussianBlur(((near==i)&(m==0)).astype(np.float32),(0,0),2.5)
    a=np.where(m>0,np.where(solid[k]|(d[k]<4),ring/np.maximum(w,.05),0),a); a=np.clip(cv2.GaussianBlur(a.astype(np.float32),(0,0),.8),0,.94)
    o=im[k]; al=o[...,3]/255; out=al+a*(1-al)
    rgb=np.where(out[...,None]>0,o[...,:3]*al[...,None]/np.maximum(out[...,None],1e-3),0)
    if k=='monitor':
        # Its tube is dark: the station lays a live picture over it, and as both
        # fade in, the painted one would shine through. `glass` of src/may/winter.ts,
        # a unit smaller, so that the painted rim stays.
        T0=np.linspace(0,1,24)[:,None]; q=lambda *p:sum(c*np.array(v,float) for c,v in zip([(1-T0)**2,2*(1-T0)*T0,T0**2],p)); c3=lambda *p:sum(c*np.array(v,float) for c,v in zip([(1-T0)**3,3*(1-T0)**2*T0,3*(1-T0)*T0**2,T0**3],p))
        tube=np.vstack([q((277,145),(277,132),(291,129)),c3((291,129),(353,117),(446,112),(501,117)),q((501,117),(511,118),(512,137)),q((512,137),(525,220),(520,286)),c3((520,286),(519,296),(518,299),(504,303)),q((504,303),(410,327),(299,330)),q((299,330),(288,330),(287,315)),q((287,315),(276,245),(277,145))])
        t=np.zeros((H,W),np.uint8); cv2.fillPoly(t,[np.round(tube*u*16).astype(np.int32)],255,cv2.LINE_AA,4)
        t=cv2.GaussianBlur(cv2.erode(t,np.ones((5,5))),(0,0),.8).astype(np.float32)[...,None]/255; rgb=rgb*(1-t)+np.array([11,16,23])*t
    x,y,w1,h1=boxes[k]; X,Y,X2,Y2=[int(round(v*u)) for v in (x,y,x+w1,y+h1)]
    Image.fromarray(np.dstack([np.clip(rgb,0,255),out*255]).astype(np.uint8)[Y:Y2,X:X2]).save(T+k+'-s.png')
    webp(k+'-s.png',k+'.webp',88)
