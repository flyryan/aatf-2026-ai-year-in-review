"""Put the close view at the window together: the approved head of the older
close view, turned round, on the body that leans on the sill at his right.
Then cut it into what the scene moves and lights, and do the same for the
window behind him.
   python art/ending/landing/close.py join        him, for the light passes
   python art/ending/landing/close.py OUT         all layers into the folder OUT
(needs numpy, opencv, scipy, Pillow)"""
import sys
import cv2,numpy as np
from scipy import ndimage as nd
from PIL import Image
from fur import brown
L='working/ending/build/landing/masters/'
N=2048
# Where the older square lies in the new one: size, left, top.
K=960/1150;X0=(930-.888*960)/1150;Y0=75/1150
A=np.float32([[K,0,X0*N+.5*K-.5],[0,K,Y0*N+.5*K-.5]])
def shape(points,soft):
    m=np.zeros((N*4,N*4),np.uint8);cv2.fillPoly(m,[np.round(np.array(points)*4).astype(np.int32)],255)
    m=cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),soft) if soft else m
def old(name):
    im=cv2.imread(L+name+'.png',cv2.IMREAD_UNCHANGED)[:,::-1].astype(np.float32)/255
    im=np.dstack([im[...,:3]*im[...,3:],im[...,3]])
    # Area first, so that the smaller drawing stays sharp and calm.
    return np.clip(cv2.warpAffine(cv2.GaussianBlur(im,(0,0),.35),A,(N,N),flags=cv2.INTER_CUBIC),0,1)
def plain(im):
    a=im[...,3:];return np.dstack([im[...,:3]/np.maximum(a,1e-4)*(a>1e-3),a])
def join():
    im=cv2.imread(L+'close-him-2.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255;im=np.dstack([im[...,:3]*im[...,3:],im[...,3]])
    # The point of his bandana hung down under the arm.
    tip=[(1131.5,1625),(1150,1634),(1190,1652),(1230,1672),(1251.5,1684),(1254,1700),(1235,1745),(1192,1780),(1168,1765),(1158,1700),(1158,1690),(1152,1672),(1141,1649)]
    im*=1-shape(tip,.7)[...,None]
    head=old('sill-ear-4')
    # Head and hair, down to the first folds of the bandana.
    p=[(.36,.0),(1,.0),(1,.45),(.80,.555),(.72,.60),(.66,.615),(.60,.60),(.555,.565),(.50,.535),(.44,.50),(.40,.47),(.385,.40),(.33,.33),(.33,.15)]
    m=shape([((x*K+X0)*N,(y*K+Y0)*N) for x,y in p],5)[...,None]
    im=im*(1-m)+head*m
    cv2.imwrite(L+'close-him.png',np.round(np.clip(plain(im),0,1)*255).astype(np.uint8))
Y,X=np.mgrid[0:N,0:N].astype(np.float32)/N
# The same spot in the older square, whose joints are proven.
Xo=1-(X-X0)/K;Yo=(Y-Y0)/K
blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
lum=lambda x:x[...,0]*.114+x[...,1]*.587+x[...,2]*.299
step=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
EYE=(1120,528,1480,896)
def biggest(m):
    lab,n=nd.label(m);return lab==1+np.argmax(nd.sum(m,lab,range(1,n+1)))
def eye():
    """Iris, lid and opening, each where the older drawings differ."""
    him,empty,shut=[plain(old(n)) for n in('sill-ear-4','sill-eyes-1','sill-blink-1')]
    near=(Xo>.22)&(Xo<.42)&(Yo>.24)&(Yo<.45)
    iris=biggest(nd.binary_closing((blur(np.abs(him[...,:3]-empty[...,:3]).mean(2),1.3)>.06)&near,iterations=5));iris=nd.binary_fill_holes(iris)
    ys,xs=np.nonzero(iris);(cx,cy),(w,h),a=cv2.fitEllipse(cv2.convexHull(np.stack([xs,ys],1).astype(np.int32)))
    disc=np.zeros((N,N),np.float32);cv2.ellipse(disc,((cx,cy),(w+4,h+4),a),1,-1)
    warm=empty[...,2]-empty[...,0]
    white=nd.binary_erosion(nd.binary_closing(((lum(empty)>.45)&(warm<.035)|(lum(empty)>.80)&(warm<.075)&(np.ptp(empty[...,:3],2)<.10))&near,iterations=3),iterations=2)
    lab,n=nd.label(white);hole=nd.binary_fill_holes(nd.binary_dilation(lab==np.bincount(lab[iris&(lab>0)]).argmax(),iterations=4)).astype(np.float32)
    lid=(blur(np.abs(him[...,:3]-shut[...,:3]).mean(2),1.7)>.02)&near
    lid=biggest(nd.binary_dilation(nd.binary_opening(lid,iterations=2),iterations=8)).astype(np.float32)
    return (cx/N,cy/N,w/N,h/N,a),disc,hole,lid,empty,shut
def reflection(disc,hole):
    """The window in his eye, bent by the ball: the panes, and a burst behind
    the bars. Both lie towards the window, at the upper right of the iris."""
    x=(X*N-1336)/34;y=(Y*N-693)/46;x=x-.16*y
    r=np.hypot(x,y);bend=1+.22*r*r;u=x*bend;v=y*bend+.10*u*u
    inside=(1-step(.70,1.05,np.abs(u)))*(1-step(.74,1.05,np.abs(v)))
    bars=np.maximum.reduce([1-step(.03,.13,np.abs(u-c)) for c in(-.33,.35)]+[1-step(.03,.10,np.abs(v-c)) for c in(-.30,.36)])
    panes=inside*(1-.62*bars)
    a=np.arctan2(v+.30,u-.08);d=np.hypot(u-.08,v+.30)
    rays=(.5+.5*np.cos(a*11))**3
    burst=np.exp(-(d/.13)**2)+rays*np.exp(-((d-.40)/.26)**2)*.95
    on=blur(disc,1.5)*blur(hole,1)
    return panes*on,np.clip(burst,0,1)*panes*on
def ready():
    """The finished drawing, with the light in his eye coming from the window."""
    him=cv2.imread(L+'close-him.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    where,disc,hole,lid,empty,shut=eye()
    spots=np.zeros((N,N),np.uint8);cv2.circle(spots,(1300,683),17,255,-1);cv2.circle(spots,(1300,703),7,255,-1);cv2.ellipse(spots,((1301,690),(36,56),0),255,-1)
    rgb=cv2.inpaint((him[...,:3]*255).round().astype(np.uint8),spots,7,cv2.INPAINT_TELEA).astype(np.float32)/255
    s=blur(spots/255.,2.5)[...,None];rgb=him[...,:3]*(1-s)+rgb*s
    # Amber deep enough to stay amber by night.
    amber=(blur(disc,2)*step(.08,.30,rgb[...,2]-rgb[...,0]))[...,None];rgb=np.clip(rgb*(1+.45*amber),0,1)
    panes,burst=reflection(disc,hole)
    # By itself the window is a small highlight, brightest at its upper edge.
    shine=(np.clip(panes*1.15,0,1)*np.exp(-((X*N-1338)/17)**2-((Y*N-676)/19)**2)**.8*.95)[...,None]
    him[...,:3]=rgb*(1-shine)+np.float32([1,.985,.95])*shine
    return him,where,disc,hole,lid,empty,shut,panes,burst
def spread(rgb,a):
    """Colour under the clear edge, so that no dark rim appears when it is scaled."""
    i=nd.distance_transform_edt(a<=.6,return_distances=False,return_indices=True);return np.where((a>.6)[...,None],rgb,rgb[i[0],i[1]])
FACE=[(1120,560),(1190,500),(1290,520),(1370,470),(1440,540),(1500,690),(1700,700),(1700,960),(1400,1120),(1190,1110),(1080,1010),(1030,880),(1110,800)]
def one_brown(rgb,a):
    """His dark fur without its green and violet patches (fur.py). The face stays as painted, and the light below is not made from this."""
    im=(np.clip(np.dstack([rgb,a]),0,1)*255+.5).astype(np.uint8);im=np.array(brown(Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)),[FACE]))
    return cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA)/255.
def figure(out):
    def save(name,im,q):
        path=out+'/'+name+'.webp';cv2.imwrite(path,(np.clip(im,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
    him,where,disc,hole,lid,empty,shut,panes,burst=ready();A=him[...,3]
    lit,edge=[cv2.imread(L+n+'.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255 for n in('close-lit-2','close-rim-1')]
    x0,y0,x1,y1=EYE;print('iris',[round(float(v),4) for v in where],'eye',[v/N for v in EYE])
    for n,m in(('open',hole),('lid',lid)):
        ys,xs=np.nonzero(m>.5);print(n,[round(float(v)/N,4) for v in(xs.min(),ys.min(),xs.max(),ys.max())])
    cutout=np.s_[y0:y1,x0:x1]
    save('close-eye-map',np.dstack([blur(lid,3),blur(disc,1.2),blur(hole,1)])[cutout],101)
    save('close-glint',np.dstack([0*panes,panes,burst])[cutout],95)
    save('close-eyes',empty[...,:3][cutout],93);save('close-lids',shut[...,:3][cutout],93)
    # How much of the light from outside falls on every spot, and its bright edge.
    flat=cv2.imread(L+'close-him.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    ratio=(lum(lit)+.03)/(lum(flat)+.03);W=(nd.binary_erosion(A>.98,iterations=7)&(lum(flat)>.10)&~nd.binary_dilation(lid>.5,iterations=6)).astype(np.float32)
    key=sum(k*blur(ratio*W,s) for k,s in((1,4),(.02,24),(.0004,80)))/(sum(k*blur(W,s) for k,s in((1,4),(.02,24),(.0004,80)))+1e-7)
    lo,hi=np.percentile(key[A>.9],[3,97]);key=np.clip((key-lo)/(hi-lo),0,1)
    dark=np.median((lum(edge)/np.maximum(lum(flat),.02))[(A>.9)&(lum(flat)>.6)]);print('key',lo,hi,'dark',dark)
    rim=np.clip((lum(edge)-(dark+.10)*lum(flat)-.05)/.50,0,1)*A*(1-np.clip(blur(hole,5),0,1))
    # What moves with what. Soft everywhere, so that no line ever breaks.
    p=[(-50,230),(305,270),(319,430),(300,520),(225,620),(188,690),(165,740),(150,820),(-50,820)]
    tail=blur(shape([(x*N/900,y*N/900) for x,y in p],0),34)*step(.86,.45,Y)
    rim*=1-.45*tail
    head=step(.045,-.075,Yo-(.565-.10*(Xo-.2)))*(1-np.clip(blur(tail,20)*1.4,0,1))
    spot=lambda x,y,rx,ry:1-step(.45,1,np.hypot((Xo-x)/rx,(Yo-y)/ry))
    ear=spot(.575,.285,.085,.105)*step(.500,.545,Xo+.10*(Yo-.29));ends=spot(.62,.585,.095,.115)*step(.535,.60,Xo)
    small=lambda m:cv2.resize(m.astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)
    save('close-parts',np.dstack([small(tail),small(ear),small(head)]),101)
    save('close-key',np.dstack([blur(ends.astype(np.float32),2),rim,key]),90)
    save('close-him',one_brown(spread(him[...,:3],A),A),92)
    # What his body and arm take from the sill: close under them dark, then
    # soft, away from the window.
    move=lambda m,dx,dy:cv2.warpAffine(m,np.float32([[1,0,dx],[0,1,dy]]),(N,N))
    arm=A*step(.60,.70,Y)
    shade=np.maximum(.80*blur(move(arm,-4,12),9),.62*blur(move(arm,-26,58),30))
    save('close-shade',np.dstack([small(shade)]*3),92)
PANES=[[(168,400),(249,263),(250,440),(168,540)],[(168,568),(250,455),(252,800),(169,870)],[(170,892),(252,820),(254,1175),(171,1190)],[(173,1215),(254,1185),(256,1480),(174,1480)],
 [(281,232),(437,-4),(463,-4),(464,170),(280,395)],[(281,424),(465,195),(475,610),(282,775)],[(283,798),(477,645),(489,1085),(284,1155)],[(287,1175),(490,1105),(498,1495),(289,1480)],
 [(500,-4),(566,-4),(502,92)],[(506,132),(614,-4),(838,-4),(849,300),(511,570)],[(521,608),(855,348),(893,920),(528,1060)],[(537,1092),(898,968),(934,1500),(540,1500)]]
SNOW=[(170,1450),(180,1466),(215,1474),(256,1452),(286,1436),(300,1458),(330,1474),(400,1480),(470,1476),(498,1456),(537,1434),(556,1464),(600,1484),(700,1490),(800,1490),(870,1474),(905,1448),(935,1410),(935,1530),(170,1530)]
def window(out,size=2560):
    im=cv2.imread(L+'close-room-1.png').astype(np.float32);H=im.shape[0];k=3500/1598
    at=lambda p:[(1100+x*k,y*k) for x,y in p]
    def area(ps):
        m=np.zeros((H,H),np.uint8)
        for p in ps:cv2.fillPoly(m,[np.round(np.array(at(p))*8).astype(np.int32)],255,cv2.LINE_AA,3)
        return m.astype(np.float32)/255
    glass=area(PANES);snow=area([SNOW]);y,x=np.mgrid[0:H,0:H].astype(np.float32)/H
    soft=cv2.GaussianBlur(im,(0,0),2.5);f=lambda x,y:np.stack([np.ones_like(x),y,y*y,y**3,y**4,x,x*y],-1)
    pick=np.random.default_rng(1).choice(np.flatnonzero((glass>.99)&(y<.70)),80000,replace=False);px,py=x.flat[pick],y.flat[pick];q=soft.reshape(-1,3)[pick];w=np.ones(len(pick),np.float32)
    for _ in range(14):
        c=np.linalg.lstsq(f(px,py)*w[:,None],q*w[:,None],rcond=None)[0];w=1/np.maximum(np.abs(f(px,py)@c-q).max(1),1.5)
    plain=np.zeros_like(im)
    for i in range(0,H,256):plain[i:i+256]=f(x[i:i+256],y[i:i+256])@c
    off=np.abs(soft-plain).max(2)
    clear=((off<13)&(glass>.5)&(y<.747)).astype(np.uint8);clear=cv2.morphologyEx(cv2.morphologyEx(clear,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),cv2.MORPH_OPEN,np.ones((13,13),np.uint8));lab,n=nd.label(clear);count=np.bincount(lab.ravel());count[0]=0;clear=(count[lab]>9000).astype(np.float32)
    sky=np.minimum(cv2.GaussianBlur(clear,(0,0),1.6),glass)
    grain=np.where(off[...,None]<13,im-cv2.GaussianBlur(im,(0,0),9),0).clip(-5,5)
    a=sky[...,None];res=im*(1-a)+(plain+grain)*a
    down=lambda m:cv2.resize(m,(size,size),interpolation=cv2.INTER_AREA)
    cv2.imwrite(out+'/close-room.webp',down(res).round().clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
    all_=np.maximum(sky,area(PANES[3::4])*(1-snow));m=np.dstack([0*sky,all_,sky]);m=cv2.resize(m,(1280,1280),interpolation=cv2.INTER_AREA)
    cv2.imwrite(out+'/close-panes.webp',(m*255+.5).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
if __name__=='__main__':
    if sys.argv[1]=='join':join()
    else:figure(sys.argv[1]);window(sys.argv[1])
