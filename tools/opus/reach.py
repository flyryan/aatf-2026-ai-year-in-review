# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "opencv-python-headless", "pillow"]
# ///
"""Skunky offers his pencil: from the paintings to what the film draws.

  offer.webp      him without the forearm, the upper arm leaning out to the elbow
  offer-arm.webp  the forearm from the elbow on, and the paw with the pencil, side by side

The boxes it prints are the ones at the top of src/opus/reach.ts. Run offer.mjs first.

  uv run tools/opus/reach.py
"""
import cv2,numpy as np
from PIL import Image
P,OUT,N='working/masters/','public/opus/',1600
def read(f):
    m=np.asarray(Image.open(P+f).convert('RGBA').resize((N,N),Image.LANCZOS)).astype(np.float32);m=m.copy();m[...,:3]*=m[...,3:]/255;return m   # colors times alpha
def picture(m):
    a=m[...,3:];o=m.copy();o[...,:3]=np.where(a>.5,m[...,:3]*255/np.maximum(a,.5),0);return Image.fromarray(np.clip(o,0,255).round().astype(np.uint8),'RGBA')
def shape(points,soft=.6,k=4):
    m=np.zeros((N*k,N*k),np.uint8);cv2.fillPoly(m,[np.round(np.array(points)*N*k).astype(np.int32)],255,cv2.LINE_AA)
    return cv2.GaussianBlur(cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255,(0,0),soft)
def curve(p,n=12):
    """A smooth line through traced points."""
    p=np.array(p);o=[]
    for i in range(len(p)-1):
        a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
        for u in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return [tuple(q) for q in o]+[tuple(p[-1])]
now,lean,arm=read('opus-offer.png'),read('opus-offer-lean.png'),read('opus-offer-level.png')

# Him: the drawing of the film, with the new shoulder, chest and tail foot where they differ.
low=np.zeros((N,N),np.float32);low[int(N*.565):,int(N*.44):]=1;low[int(N*.812):int(N*.915),:int(N*.492)]=0
d=np.abs(now-lean).sum(2)*low;m=(cv2.medianBlur((d>52).astype(np.uint8)*255,5)>0).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27)))
n,l,s,_=cv2.connectedComponentsWithStats(m);m=np.isin(l,[i for i in range(1,n) if s[i,4]>260]).astype(np.uint8)
c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(m,c,-1,1,-1)
m=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9),np.uint8)).astype(np.float32),(0,0),1.4)[...,None]
him=now*(1-m)+lean*m;picture(him).resize((1500,1500),Image.LANCZOS).save(OUT+'offer.webp',quality=91,method=6,alpha_quality=100)

# The paw with the pencil, along the outside of its ink.
thumb=curve([(.5345,.7213),(.534,.716),(.5355,.708),(.540,.701),(.546,.698),(.558,.6935),(.5645,.690),(.570,.686),(.578,.6818),(.587,.6803),(.596,.6818),(.604,.685),(.610,.6895),(.615,.6955),(.620,.7005),(.626,.706),(.632,.7097)])
end=curve([(.650,.7075),(.654,.7063),(.660,.7052),(.669,.7050),(.685,.7020),(.690,.7015),(.695,.7018),(.710,.7005),(.716,.703),(.720,.709),(.7225,.717),(.7232,.725),(.7225,.735),(.720,.741),(.715,.7445),(.706,.7458),(.698,.7462),(.694,.7488),(.690,.7493),(.675,.7512),(.6625,.7527)])
heel=curve([(.6625,.7527),(.665,.764),(.666,.773),(.6667,.783),(.6665,.791),(.6655,.800),(.6635,.808),(.6595,.817),(.653,.825),(.645,.830),(.638,.8315),(.630,.8315),(.623,.830),(.6165,.8297),(.612,.8335),(.604,.8408),(.600,.8432)])
middle=curve([(.600,.8432),(.593,.846),(.584,.847),(.574,.8455),(.565,.8415),(.5562,.8354)])
first=curve([(.5562,.8354),(.549,.839),(.538,.841),(.530,.8403),(.521,.8365),(.514,.8305),(.507,.823),(.502,.814),(.500,.807),(.4997,.799),(.5005,.790),(.5025,.779),(.5055,.770)])
paw=shape(curve([(.4040,.7615),(.4018,.7592),(.4035,.7573),(.408,.7548)],6)+[(.4285,.7448),(.4530,.7325),(.4590,.7305),(.4700,.7293),(.500,.7255)]+thumb+end+heel+middle+first+[(.490,.7713),(.480,.7725),(.462,.7748),(.459,.7748),(.450,.7728),(.430,.768),(.410,.7632)])

# The forearm of the same painting: under the paw, over the tufts of the elbow. Paw and
# pencil move over it, so nothing of them may be left on it: fur runs on under the paw,
# and its upper edge is a line of its own, which gets lost in his sleeve.
tufts=[(.7480,.7330),(.7610,.7500),(.7722,.7690),(.7778,.7830),(.7755,.7850),(.7700,.7830),(.7722,.7890),(.7742,.797),(.7742,.806),(.7715,.811),(.7692,.8105),(.7680,.8215),(.7655,.8260),(.7620,.8350),(.7572,.8405),(.7545,.8390),(.7532,.8335)]
line=np.array(curve([(.640,.7650),(.652,.7585),(.660,.7547),(.670,.7527),(.680,.7512),(.690,.7497),(.700,.7482),(.708,.7480),(.715,.7497),(.721,.7532),(.7275,.7578)]))
wide=np.interp(line[:,0],[.640,.705,.7275],[.0017,.0017,.0002])[:,None];across=np.gradient(line,axis=0);across=np.stack([across[:,1],-across[:,0]],1)/np.hypot(*across.T)[:,None]
over,below=line+across*wide,line-across*wide
if over[30,1]>below[30,1]:over,below=below,over
fore=shape([(.602,.800)]+[tuple(p) for p in over]+[(.7295,.7560),(.7365,.7420)]+tufts+[(.752,.865),(.72,.872),(.68,.872),(.602,.862)])
y,x=np.mgrid[0:N,0:N]/N;t=np.clip(((x-.7255)*.72+(y-.7575)*.69)/.013,0,1);lost=np.maximum(t*t*(3-2*t),np.clip((y-.7575)/.0065,0,1));r=np.clip((x-.7200)/.0085,0,1);r=r*r*(3-2*r);fore=fore*np.where((x>.7200)&(y<.7640),1-r+r*lost,1)
hidden=cv2.dilate((paw>.02).astype(np.uint8),np.ones((5,5),np.uint8))>0
known=((shape([(.602,.76)]+[tuple(p) for p in below]+tufts+[(.752,.865),(.602,.862)])>.98)&~hidden&(arm[...,3]>250)).astype(np.float32);fur=arm.copy();left=hidden&(x>.59)&(y>.74)
for q in (3,6,12,24,48):
    b=cv2.GaussianBlur(arm*known[...,None],(0,0),q);w=cv2.GaussianBlur(known,(0,0),q);new=left&(w>.02);fur[new]=(b/np.maximum(w,.02)[...,None])[new];left=left&~new
ink=shape([tuple(p) for p in over]+[tuple(p) for p in below[::-1]])[...,None];fur=fur*(1-ink)+np.float32([13,11,17,255])*ink
cut=lambda m,s:m*s[...,None]
layers={'fore':(cut(fur,fore),(.595,.725,.785,.875)),'paw':(cut(arm,paw),(.390,.672,.730,.856))}
# Side by side, with the ink running on outside the edge so that no light seam shows.
def bleed(m):
    a=m[...,3];c=np.where(a[...,None]>8,m[...,:3]*255/np.maximum(a[...,None],8),0);known=(a>8).astype(np.float32)
    o=c.copy();k=known.copy()
    for s in (2,4,8,16):
        b=cv2.GaussianBlur(c*known[...,None],(0,0),s);w=cv2.GaussianBlur(known,(0,0),s);new=(k<.5)&(w>.01);o[new]=(b/np.maximum(w,.01)[...,None])[new];k[new]=1
    return np.dstack([np.clip(o,0,255),a])
sheet=np.zeros((320,880,4),np.float32);X=8;info={}
for k,(m,(u0,v0,u1,v1)) in layers.items():
    a,b,c,e=[int(round(v*N)) for v in (u0,v0,u1,v1)];piece=bleed(m[b:e,a:c]);h,w=piece.shape[:2];sheet[8:8+h,X:X+w]=piece
    info[k]={'at':[a/N,b/N,w/N,h/N],'sheet':[X/880,8/320,w/880,h/320]};X+=w+16
Image.fromarray(np.clip(sheet,0,255).round().astype(np.uint8),'RGBA').save(OUT+'offer-arm.webp',quality=92,method=6,exact=True,alpha_quality=100)
print(info)
# A look at it: put together again, and the difference to the painting.
again=him.copy()
for k in ('fore','paw'):m=layers[k][0];again=again*(1-m[...,3:]/255)+m
d=np.abs(again-arm).sum(2);print('differs from the painting in',round(float((d[int(.72*N):,int(.4*N):]>60).mean()*100),3),'percent')
