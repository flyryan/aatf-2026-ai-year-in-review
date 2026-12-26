import cv2,numpy as np
# The clips were painted on plain grey, with a piece of the lamp's foot left under the lever. It goes; the paint of
# paw, lever and ring stays as it is. (x,y): the ring; k: how large it is beside the close clip.
blob=np.array([(-74,-6),(-60,-30),(-58,-62),(-10,-66),(26,-62),(30,-40),(26,-16),(42,-6),(44,10),(30,24),(-10,30),(-50,26),(-70,12)],np.float32)
def lean(im,x,y,k):
    # Where the knob is, seen from the ring: the brightest brass above it.
    x0,x1,y0,y1=[int(round(v)) for v in (x-110*k,x+110*k,y-125*k,y-26*k)]
    a=im[y0:y1,x0:x1].astype(np.float32);b,g,r=a[...,0],a[...,1],a[...,2];lum=.114*b+.587*g+.299*r
    m=((r-b>34)&(lum>104)).astype(np.uint8);m=cv2.erode(m,np.ones((2,2),np.uint8)) if k>.8 else m
    n,lab,st,c=cv2.connectedComponentsWithStats(m,connectivity=4);best=None
    for i in range(1,n):
        cx,cy=(c[i][0]+x0-x)/k,(c[i][1]+y0-y)/k
        # The highest piece that is large enough and as far from the ring as a lever is.
        if st[i,4]>60*k*k and 45<np.hypot(cx,cy)<112 and (best is None or st[i,1]<best[0]):best=(st[i,1],np.arctan2(cx,-cy))
    return best and best[1]
ref=None
def foot(im,k):
    # Where the ring stands. The camera of the clip still moves a little at the start.
    global ref
    if ref is None:
        from clips import frames
        ref=cv2.imread(frames('push',[700])(700))[398-15:398+14,166-34:166+35]
    x,y=(166,398) if k>.8 else (483,729);t=ref if k>.8 else cv2.resize(ref,None,fx=k*2,fy=k*2,interpolation=cv2.INTER_CUBIC);q=1 if k>.8 else 2
    p=im[y-20:y+20,x-45:x+55] if k>.8 else cv2.resize(im[y-30:y+16,x-40:x+45],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    m=cv2.matchTemplate(p,t,cv2.TM_CCOEFF_NORMED);_,v,_,at=cv2.minMaxLoc(m)
    return ((at[0]+34*k*q)/q+x-(45 if k>.8 else 40),(at[1]+15*k*q)/q+y-(20 if k>.8 else 30),v)
def clean(im,x,y,k,angle):
    f=4 if k<.8 else 2
    x0,x1,y0,y1=[int(round(v)) for v in (x-112*k,x+92*k,y-112*k,y+40*k)]
    a=cv2.resize(im[y0:y1,x0:x1],None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC).astype(np.float32)
    grey=np.median(im[:60,:60].reshape(-1,3),0).astype(np.float32)
    b,g,r=a[...,0],a[...,1],a[...,2];lum=.114*b+.587*g+.299*r;h,w=lum.shape
    yy,xx=np.mgrid[0:h,0:w];X=((xx+.5)/f+x0-x)/k;Y=((yy+.5)/f+y0-y)/k
    P=np.zeros((h,w),np.uint8);cv2.fillPoly(P,[np.round(np.stack([(blob[:,0]*k+x-x0)*f,(blob[:,1]*k+y-y0)*f],1)).astype(np.int32)],1);P=P>0
    # How far a point lies outside the lever, and outside its ring, in units of the close clip.
    s,c=np.sin(angle),np.cos(angle);up=X*s-Y*c;off=np.abs(X*c+Y*s);cap=np.clip(up,4,86)
    lever=np.hypot(off,up-cap)-(9.5+10.5*cap/86)
    ring=(np.sqrt((X/33)**2+((Y-0)/15.5)**2)-1)*15
    out1=np.minimum(lever,ring)
    # A paw in front of it: dark brown or blue, and tied to what lies outside.
    dark=(lum<92)&(abs(r-b)<46)&(r-b>-40)
    n,lab,st,_=cv2.connectedComponentsWithStats((dark&(out1>1.5)).astype(np.uint8),connectivity=4);paw=np.zeros((h,w),bool)
    for i in range(1,n):
        q=lab==i
        if (q&(out1>16)).sum()>60*f*f*k*k and st[i,1]<(-70*k+y-y0)*f:paw|=q
    paw&=~((X*c+Y*s<0)&(Y>-60));paw=cv2.dilate(paw.astype(np.uint8),np.ones((3,3),np.uint8))>0
    ink=np.clip((70-lum)/54,0,1);ink=np.where(out1>1.2,0,ink)
    m=P&(out1>-1.5)&~paw&~((out1<1)&(lum<60))
    shade=(np.abs(a-grey).max(2)>3)&(abs(r-b)<34)&(lum<112)&(Y>-14)&(Y<36)&(out1>3)&~cv2.dilate(paw.astype(np.uint8),np.ones((2*f+1,2*f+1),np.uint8)).astype(bool)&~(P&(lum<50)&(out1<5))
    m|=shade;t=ink[...,None]
    out=a.copy();out[m]=(grey*(1-t)+np.array([14,10,10],np.float32)*t)[m]
    # What stands there throws a soft shadow.
    s=np.exp(-(((X-3)/36)**2+((Y-14)/8)**2)**1.5);plain=(np.abs(out-grey).max(2)<12)&~paw;out*=1-.42*(s*plain)[...,None]
    res=im.copy();res[y0:y1,x0:x1]=np.clip(cv2.resize(out,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA),0,255).astype(np.uint8)
    return res
