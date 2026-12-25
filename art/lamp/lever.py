"""The lamp's lever in the film's other paintings of it, leaning a little to the left: the lamp is on.
  python3 art/lamp/lever.py          (opencv-python, numpy)

The lamp was painted with a button; the film's closing gave it a lever to pull. Here the button goes, the brass and the
line behind it are closed, and the closing's lever stands in the same place, in the tones the button had. Reads the
paintings as they are before their last step into the film's format (working/lamp) and the lever's layers
(working/ending/build/landing/keys/lever). Writes one patch for each painting beside this file, the changed pixels and
nothing else, and places.json: tools/lamp.mjs and art/ending/snow/sheets.py lay them in."""
import cv2,json
from pathlib import Path
import numpy as np
R=Path(__file__).resolve().parents[2]
B=str(R/'working/lamp')+'/';K=str(R/'working/ending/build/landing/keys/lever')+'/';O=str(R/'art/lamp')+'/'
L=np.float32([.114,.587,.299])
# base: middle of the button's foot. size: painting to room. gone: the button with its shade. rim: the foot's rear line through the gap (x, y, width).
G=[(-34,-1),(-25.4,-10),(-18.4,-13),(-16,-23),(-12,-30.5),(14.6,-26.5),(18.6,-22),(19.6,-11),(25.6,-6),(26.6,4),(18.6,12),(0,15),(-19,14),(-32,8)]   # the button with its shade, around its middle, in the opening's painting
def around(base,size,**k):
    g=[(base[0]+x*size/1.236,base[1]+y*size/1.236) for x,y in G]
    for i,q in k.pop('move',{}).items():g[i]=(g[i][0]+q[0],g[i][1]+q[1])
    return dict(base=base,size=size,gone=g,**k)
P={
'may-typing-room':around((325.4,1400),1.236,rim=[(306,1367.9,4.6),(322,1370.1,4.5),(341,1374.1,4.4)]),
'june-listening':around((325.8,1402),1.236,rim=[(306,1369.5,4.6),(322,1371.6,4.5),(341,1376,4.4)],move={2:(-2,0),3:(-3,0),4:(-2.5,0)}),
'ending-snow-plate':around((397.9,1050),.93,rim=[(382,1025,4),(397,1027,4),(412,1030.5,4)]),
'may-study':around((824,790),.98,rim=[(806,768.7,4),(824,770,4),(842,775.3,4)],move={4:(0,-1.5),5:(-1.5,-3.5),6:(-2,0)},behind=1,more=[[(824,771,3),(832,769.4,3.6),(840,767.8,3.8),(845,766.8,3.8)]]),
'may-nightdesk':around((961.5,909.7),.98,rim=[(944,890,4),(961,891,4),(980,894.8,4)],move={4:(0,.2),5:(-1,-1.6)},board=885.8),
'september-folio':around((565.6,791.5),1.05,rim=[(545,747,4),(565,752,4),(585,760,4)],move={3:(-1,-1),4:(-1,-3),5:(1,-3),6:(1,-1)}),
}
def soft(shape,pts,w=None,blur=.75,q=8):
    """A filled outline or a line of changing width, drawn eight times larger."""
    h,W=shape;m=np.zeros((h*q,W*q),np.uint8);f=lambda v:np.round((np.float32(v)+.5)*q).astype(np.int32)
    if w is None:cv2.fillPoly(m,[f(pts)],255)
    else:
        t=np.linspace(0,1,400);x=np.interp(t,np.linspace(0,1,len(pts)),[p[0] for p in pts]);c=np.polynomial.polynomial.Polynomial.fit([p[0] for p in pts],[p[1] for p in pts],min(3,len(pts)-1));ww=np.interp(x,[p[0] for p in pts],[p[2] for p in pts])
        for a,b,r in zip(x,c(x),ww):cv2.circle(m,tuple(int(v) for v in f((a,b))),int(r*q/2),255,-1)
    return cv2.GaussianBlur(cv2.resize(m,(W,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255,(0,0),blur)
def fill(a,todo,known):
    """What lies between, as calm as its rim."""
    x=a.copy();w=cv2.GaussianBlur(known.astype(np.float32),(0,0),9)[...,None]+1e-6;x=np.where(known[...,None],a,cv2.GaussianBlur(a*known[...,None],(0,0),9)/w)
    ok=known|todo;n=np.zeros(ok.shape,np.float32);sh=lambda v,d:np.roll(v,d,(0,1))
    D=((1,0),(-1,0),(0,1),(0,-1))
    for d in D:n+=sh(ok.astype(np.float32),d)
    n=np.maximum(n,1)[...,None]
    for _ in range(3000):
        y=sum(sh(x*ok[...,None],d) for d in D)/n;x=np.where(todo[...,None],y,x)
    return x
def lay(b,n,k=1.):a=n[...,3:]*k;return b*(1-a)+n[...,:3]*k
def frame():
    """The closing's drawing in its own frame (4 px to a pixel of the room): the collar's shade, the lever's, the collar, the lever. Their line is a little finer here."""
    read=lambda n:cv2.imread(K+n+'.png',-1).astype(np.float32)/[1,1,1,255]
    ring=lambda cy,dx=0:soft((512,512),[(292+dx+68*np.cos(t),cy+22.4*np.sin(t)) for t in np.linspace(0,2*np.pi,90)],blur=.01,q=2)
    thin=lambda m,r:cv2.GaussianBlur(cv2.erode(m.astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))),(0,0),.8)
    collar=np.clip(sum(ring(377.6+d) for d in np.arange(0,19.2,.8)),0,1);own=cv2.GaussianBlur(np.clip(sum(ring(401.6+1.28*d,-4*d) for d in np.arange(0,6,.3)),0,1),(0,0),3.6)
    lever=read('lever-on');lever[...,3]=thin(lever[...,3],THIN);c=np.dstack([read('foot')[...,:3],thin(collar,THIN)])
    sh=read('shadow-on')[...,3];return [('shade',np.dstack([np.zeros((512,512,3))+DARK,np.maximum(own*.42,sh*.9)])),('brass',c),('brass',lever)]
THIN=3;DARK=[14,30,52]
def layer(a,M,size):
    a=np.float32(a);a[...,:3]*=a[...,3:];s=np.hypot(M[0,0],M[1,0])
    if s<.7:a=cv2.GaussianBlur(a,(0,0),max(.01,.42/s-.4))
    return cv2.warpAffine(a,np.float32(M),size,flags=cv2.INTER_LINEAR)
def tone(n,ref,at=(5,30,55,80,97)):
    """Line, body and light of the lever become those of the old button, and every colour is one the button had."""
    a=n[...,3];c=n[...,:3]/np.maximum(a,1e-4)[...,None];l=c@L;r=ref@L;p,q=np.percentile(l[a>.95],at),np.percentile(r,at);p=np.maximum.accumulate(p+np.arange(len(at))*.5)
    t=np.interp(l,[0,*p,255],[q[0]*.92,*q,q[-1]*1.03]);g=np.linspace(q[0],q[-1],24);w=np.exp(-((r[:,None]-g[None])/9)**2);pal=(ref[:,:,None]*w[:,None,:]).sum(0)/w.sum(0)
    out=np.stack([np.interp(t,g,pal[i]) for i in range(3)],-1)*(t/np.clip(t,g[0],g[-1]))[...,None];return np.dstack([out*a[...,None],a])
def edge(a,gone,r,down=1,reach=15,n=3):
    """Where the foot's rear line ends, measured left and right of the gap and carried through it: down=1 its edge to the brass, -1 to what lies behind."""
    l=cv2.GaussianBlur(a@L,(3,1),0);pts=[]
    for x in range(int(r[0][0])-reach,int(r[-1][0])+reach):
        if not 0<=x<a.shape[1]:continue
        y=np.interp(x,[v[0] for v in r],[v[1] for v in r]);i=np.arange(int(y-3),int(y+4));m=i[np.argmin(l[i,x])]
        if gone[int(m)-3:int(m)+7,x].any():continue
        far=l[m+down*4:m+down*7,x].mean() if down>0 else l[m-6:m-3,x].mean();half=(l[m,x]+far)/2;j=m
        while abs(j-m)<9 and l[j,x]<half:j+=down
        q=l[j,x];o=l[j-down,x];pts.append((x,j-down*(q-half)/max(q-o,1e-3)))
    pts=np.array(pts);c=np.polynomial.polynomial.Polynomial.fit(pts[:,0],pts[:,1],n);off=np.abs(c(pts[:,0])-pts[:,1]);k=off<max(.5,2*np.median(off));c=np.polynomial.polynomial.Polynomial.fit(pts[k,0],pts[k,1],n)
    return c
def make(n,p):
    im=cv2.imread(B+n+'.png');im=im[...,:3];bx,by=p['base'];s=p['size'];x0,y0=int(bx-60*s),int(by-85*s);x1,y1=int(bx+75*s),int(by+32*s);y1=min(y1,im.shape[0])
    a=im[y0:y1,x0:x1].astype(np.float32);h,w=a.shape[:2];off=np.float32([x0,y0]);rel=lambda q:[(v[0]-x0,v[1]-y0,*v[2:]) for v in q]
    gone=soft((h,w),rel(p['gone']),blur=.01)>.02;lum=a@L;ink=cv2.dilate((lum<p.get('ink',62)).astype(np.uint8),np.ones((3,3)))>0
    ys,xs=np.mgrid[:h,:w].astype(np.float32);r=rel(p['rim']);low=edge(a,gone,r,1)(xs);high=edge(a,gone,r,-1,8,2)(xs) if p.get('behind') else np.full((h,w),-99.)
    b=a.copy();g=a-cv2.GaussianBlur(a,(0,0),1.6);dx=p.get('grain',(-34,0));tex=np.roll(g,(-dx[1],-dx[0]),(0,1));tex[np.roll(cv2.dilate(ink.astype(np.uint8),np.ones((7,7)))>0,(-dx[1],-dx[0]),(0,1))]=0;tex[np.roll(cv2.dilate(gone.astype(np.uint8),np.ones((3,3)))>0,(-dx[1],-dx[0]),(0,1))]=0;tex=tex.clip(-7,7)
    # brass below the line, the line, and in one painting the wall behind it
    f={k:fill(a,gone&part,part&~gone&~ink) if (gone&part).any() else a for k,part in(('brass',ys>low-1.5),('wall',ys<high+1.5))}
    near=(ys>low-3.2)&(ys<low-1.6)&~gone;ri=lambda q:np.median(a[near&q],0);x0g,x1g=xs[gone].min(),xs[gone].max();cl,cr=ri((xs<x0g)&(xs>x0g-14)),ri((xs>r[1][0]+8)&(xs<x1g+16));t=np.clip((xs-x0g)/(x1g-x0g),0,1)[...,None];col=cl*(1-t)+cr*t
    A=np.clip((low-ys)/1.7+.5,0,1)[...,None];Z=np.clip((high-ys)/1.7+.5,0,1)[...,None]
    new=(f['brass']+tex)*(1-A)+col*A;new=new*(1-Z)+(f['wall']+tex)*Z
    for q in p.get('more',[]):m=soft((h,w),rel(q),1,.6)[...,None];new=new*(1-m)+cr*m
    if p.get('board'):   # the dark edge of the table behind runs level: it goes on from the left
        m=(np.clip((p['board']-y0-ys)/1.5+.5,0,1)*gone)[...,None];new=new*(1-m)+np.roll(a,40,1)*m
    b=np.where(gone[...,None],new,a)
    clean=b.copy()
    # the closing's drawing: 4 px to a room px, turning point (292, 374.8); 8.5 room px right of the button's middle
    k=s/4;M=np.float32([[k,0,bx+8.5*s-292*k-x0],[0,k,by-374.8*k-y0]]);but=soft((h,w),rel(p['gone']),blur=.01)>.9
    core=cv2.erode(but.astype(np.uint8),np.ones((3,3)))>0;d=np.abs(a-clean).sum(2)>20;ref=a[core&d]
    for kind,f in frame():t=layer(f,M,(w,h));b=lay(b,tone(t,ref) if kind=='brass' else t)
    return im,(x0,y0),b
def patch(n):
    """The changed pixels and nothing else: colour of the new picture, opaque where it differs from the old."""
    im,(x0,y0),b=make(n,P[n]);b=b.clip(0,255).round().astype(np.uint8);d=(b!=im[y0:y0+b.shape[0],x0:x0+b.shape[1]]).any(2);ys,xs=np.nonzero(d);u,v,w,z=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    r=np.dstack([b,d.astype(np.uint8)*255])[v:z,u:w];r[r[...,3]==0]=0;return r,[int(x0+u),int(y0+v)],im.shape[:2]
if __name__=='__main__':
    at={}
    for n in P:
        r,q,size=patch(n);cv2.imwrite(O+n+'.png',r,[cv2.IMWRITE_PNG_COMPRESSION,9]);at[n]=dict(at=q,size=[r.shape[1],r.shape[0]],painting=[size[1],size[0]])
    Path(O+'places.json').write_text(json.dumps(at,indent=1)+'\n')
