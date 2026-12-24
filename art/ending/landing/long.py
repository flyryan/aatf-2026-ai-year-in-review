"""The long room with its window, by lamplight and at night, and Skunky on his
stool in it.  python art/ending/landing/long.py     (needs numpy, opencv)
Units are those of May's painting. The room covers x -760..1400, y -260..955.
Where May's painting shows the room without him, it is May's painting."""
import cv2,numpy as np,json
M='working/ending/build/landing/masters/';P='public/ending/landing/'
X0,Y0,WX,WY=-760,-260,2160,1215
q=1.6;W,H=int(WX*q),int(WY*q);small=1.4
rgb=lambda n:cv2.imread(M+n+'.png',cv2.IMREAD_UNCHANGED).astype(np.float32)
def put(im,r,box=(X0,Y0),k=q,size=(W,H)):
    h,w=im.shape[:2];s=r[2]/w*k
    if s<.6:im=cv2.GaussianBlur(im,(0,0),.42/s)
    return cv2.warpAffine(im,np.float32([[s,0,(r[0]-box[0])*k+.5*s-.5],[0,r[3]/h*k,(r[1]-box[1])*k+.5*r[3]/h*k-.5]]),size,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def save(n,im,quality=90):cv2.imwrite(P+n+'.webp',im.clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,quality])
xx=np.arange(W)/q+X0;yy=np.arange(H)/q+Y0;XX,YY=np.meshgrid(xx,yy)
whole=(X0,Y0,WX,WY)
lit=put(rgb('long-2')[...,:3],whole)
# May's own painting where he is not in the way.
own=put(cv2.imread('public/ending/landing/near.webp').astype(np.float32),(0,-257.8,1000,1269.5))
d=cv2.GaussianBlur(np.abs(own-lit).max(2),(0,0),2)
near=((d>15)&(XX>430)&(YY>40)).astype(np.uint8);near[(XX<585)&(YY<430)]=0
near=cv2.morphologyEx(near,cv2.MORPH_CLOSE,np.ones((41,41)));n,lab,st,_=cv2.connectedComponentsWithStats(near)
near=(lab==1+np.argmax(st[1:,4])).astype(np.uint8);near=cv2.dilate(near,np.ones((25,25)));near[(XX>=585)&(XX<1000)&(YY>560)]=1
sure=cv2.erode(1-near,np.ones((15,15))).astype(np.float32)*((XX>12)&(XX<990)&(YY<950))
# The light of the one on the drawing of the other, also where he sat.
soft=lambda v,s:cv2.resize(cv2.GaussianBlur(cv2.resize(v,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),s/4),(W,H))
tone=0;left=1
for s in (24,60,160,420):
    w=soft(sure,s);v=soft((own-lit)*sure[...,None],s)/np.maximum(w,1e-4)[...,None];part=np.clip(w*2.2,0,1)[...,None]
    tone=tone+left*part*v;left=left*(1-part)
lit=lit+tone
night=(put(rgb('night-1')[...,:3],whole)*.45+put(rgb('night-2')[...,:3],whole)*.55)
less=lambda im:cv2.resize(im,(int(WX*small),int(WY*small)),interpolation=cv2.INTER_AREA)
# The first rows of the paintings are smeared. Above them the bars only go on.
def top(im):im[:14]=im[14];return im
save('long',top(less(lit)),88);save('night',top(less(night)),88)
# May's painting stops in the middle of his tail. The rest of it, as a piece of its own.
old=cv2.imread('working/ending/build/landing/masters/room-around.webp').astype(np.float32)
hx,hy,hw,hh=940,200,240,560;hq=2.4;size=(int(hw*hq),int(hh*hq))
wide=put(old,(-303.8,-116.1,1684,902.7),(hx,hy),hq,size)
bx,by=np.meshgrid(np.arange(size[0])/hq+hx,np.arange(size[1])/hq+hy)
base=cv2.warpAffine(lit,np.float32([[hq/q,0,(X0-hx)*hq],[0,hq/q,(Y0-hy)*hq]]),size,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
diff=cv2.GaussianBlur(np.abs(wide-base).max(2),(0,0),4);m=((diff>13)&(bx<1160)).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((61,61)));n,lab,st,_=cv2.connectedComponentsWithStats(m);m=(lab==1+np.argmax(st[1:,4])).astype(np.uint8)
a=cv2.GaussianBlur(cv2.dilate(m,np.ones((31,31))).astype(np.float32),(0,0),9)*np.clip((hy+hh-by)/40,0,1)*np.clip((by-hy)/20,0,1)*np.clip((hx+hw-bx)/20,0,1)*np.clip((bx-965)/25,0,1)
# The leg of the desk behind it belongs to the room.
a*=1-np.clip((by-628)/6,0,1)*np.clip((bx-1003)/6,0,1)
save('tail',np.dstack([wide,a*255]),90)
# He, drawing by drawing. `there`: units a drawing covers, x y width height.
pose=(-185,-260,1215,1215)
# The hop is drawn on its own. Seat and size come from the drawing at the page.
def solid(n):
    im=rgb(n);a=im[...,3:]/255;im=np.dstack([im[...,:3]*a,im[...,3]]);return im
def crop(im,r,k,pad=6):
    """Only the part that is drawn on, k pixels a unit, not premultiplied."""
    h,w=im.shape[:2];u=r[2]/w;a=im[...,3]>4;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0]
    x0,y0,x1,y1=r[0]+xs[0]*u-pad,r[1]+ys[0]*u-pad,r[0]+xs[-1]*u+pad,min(r[1]+ys[-1]*u+pad,r[1]+r[3])
    size=(int(round((x1-x0)*k)),int(round((y1-y0)*k)));s=u*k;b=cv2.GaussianBlur(im,(0,0),.42/s) if s<.6 else im
    o=cv2.warpAffine(b,np.float32([[s,0,(r[0]-x0)*k+.5*s-.5],[0,s,(r[1]-y0)*k+.5*s-.5]]),size,flags=cv2.INTER_CUBIC,borderValue=0)
    al=o[...,3:].clip(0,255);o=np.dstack([np.where(al>1,o[...,:3]*255/np.maximum(al,1),0),al]);return o,[round(v,2) for v in (x0,y0,size[0]/k,size[1]/k)]
# The hop is drawn on its own. The width of the seat gives its size, the rim its place.
seat=dict(x=591.9,rim=947.,wide=367.)
def hop(mid,rim,wide):
    k=seat['wide']/wide;return (seat['x']-mid*k,seat['rim']-rim*k,3504*k,4672*k)
up,low=hop(1822,3155,1445),hop(1800,3290,1460)
def legs(im,r,stool,dark=None):
    """The drawings at the desk end with the picture's edge. The legs of the
    stool on its own go on below the rim of its seat."""
    box=(-185,-260);n=im.shape[1];k=n/1215;tall=int(1530*k)
    a=cv2.warpAffine(stool,np.float32([[up[2]/3504*k,0,(up[0]-box[0])*k],[0,up[3]/4672*k,(up[1]-box[1])*k]]),(n,tall),flags=cv2.INTER_AREA)
    if dark is not None:a[...,:3]*=dark
    y,x=np.mgrid[:tall,:n].astype(np.float32);x=x/k+box[0];y=y/k+box[1]
    # Its rim is a flat arc.
    rim=seat['rim']-3-46*np.clip(np.abs(x-seat['x'])/183,0,1)**2.2;under=np.clip((y-rim+7)*k,0,1)*np.clip((195-np.abs(x-seat['x']))*k,0,1)
    a*=under[...,None]
    o=np.zeros((tall,n,4),np.float32);o[:im.shape[0]]=im
    cutoff=np.clip((rim-y)*k+1,0,1);side=np.abs(x-seat['x'])<186;o*=np.where(side,np.maximum(cutoff,(y<900)),1)[...,None]
    return o+a*(1-o[...,3:]/255),(box[0],box[1],1215,1530)
def scene(n,cut):
    """Colours of a whole shot, outline of the cut-out."""
    a=solid(cut)[...,3:]/255;return np.dstack([rgb(n)[...,:3]*a,a*255])
stool=solid('stool-1');by=solid('hopback-1');dim=solid('hop-night-1')
wood=(by[2700:3150,2100:2400,:3].sum((0,1)),dim[2700:3150,2100:2400,:3].sum((0,1)));dark=wood[1]/wood[0];print('wood at night',dark)
# The stool of the hops was drawn in brighter wood than the one he sits on.
def oiled(im):
    c=im[...,:3]/np.maximum(im[...,3:]/255,.02);b,g,r=(cv2.GaussianBlur(c[...,i],(0,0),3) for i in range(3))
    low=np.clip((np.arange(im.shape[0])/im.shape[0]*4672-2960)/60,0,1)[:,None]
    is_wood=np.clip(((r-b)/np.maximum(r,1)-.38)/.14,0,1)*np.clip((g/np.maximum(r,1)-.42)/.10,0,1)*low
    im=im.copy();im[...,:3]*=1-is_wood[...,None]*(1-np.float32([.62,.60,.62]));return im
drawings={
 'write':(legs(solid('write-cut-1'),None,stool)),
 'press':(legs(solid('press-cut-1'),None,stool)),
 'press-night':(legs(scene('press-night-1','press-cut-1'),None,stool,dark)),
 'crouch':(oiled(solid('hop-1')),low),'hop':(oiled(solid('hop-2')),up),'back':(oiled(by),up),'back-night':(oiled(dim),up)}
places={}
for name,(im,r) in drawings.items():
    o,places[name]=crop(im,r,1.5)
    cv2.imwrite(P+'sit-'+name+'.webp',o.clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]);
json.dump(places,open('art/ending/landing/sit.json','w'),indent=1)
# His tail from close by, out of focus: it passes over the page when he leaves.
o,r_=crop(oiled(dim),up,1.);y,x=np.mgrid[:o.shape[0],:o.shape[1]].astype(np.float32);x+=r_[0]-seat['x'];y+=r_[1]-seat['rim']
o[...,3]*=(x>90+31*np.clip((y+450)/150,-.2,1.5))&(y<-112);x0,y0=int(75-r_[0]+seat['x']),int(-600-r_[1]+seat['rim'])
o=np.pad(o,((40,40),(40,40),(0,0)))[y0+40:y0+540,x0+40:x0+370];pre=np.dstack([o[...,:3]*o[...,3:]/255,o[...,3]]);pre=cv2.GaussianBlur(pre,(0,0),3.6)
save('sweep',np.dstack([pre[...,:3]*255/np.maximum(pre[...,3:],1),pre[...,3]]),84)
# The shadow that his arms throw on the desk: painted room with him against without.
# Black that lets the desk through, and nothing at all at its border.
desk=(XX>60)&(XX<760)&(YY>300)&(YY<800)
bright=lambda im:cv2.GaussianBlur(im.astype(np.float32).sum(2),(0,0),2.2*q)
for name,scene_,cut_,plate in (('write','write-2','write-cut-1',lit),('press','press-1','press-cut-1',lit)):
    sc=put(rgb(scene_)[...,:3],pose);al=put(rgb(cut_)[...,3:].repeat(3,2),pose)[...,0]/255
    ratio=np.clip(bright(sc)/np.maximum(bright(plate),1),0,1.02);free=1-cv2.dilate((al>.03).astype(np.uint8),np.ones((9,9)))
    # Under him nobody sees it, but its edge must not show: carry it on inwards.
    w=soft(free.astype(np.float32),10);inner=soft(np.where(free>0,ratio,0).astype(np.float32),10)/np.maximum(w,.02);r=np.maximum(np.where(free>0,ratio,inner)+.05,.52)
    far=cv2.distanceTransform(free.astype(np.uint8),cv2.DIST_L2,5)/q;keep=np.clip(1-far/70,0,1);r=1-(1-r)*keep*np.clip((r<.97)*1.,0,1)
    x0,y0,x1,y1=60,300,760,800;c=r[int((y0-Y0)*q):int((y1-Y0)*q),int((x0-X0)*q):int((x1-X0)*q)];c=cv2.GaussianBlur(c.astype(np.float32),(0,0),2)
    c=cv2.resize(c,(700,500),interpolation=cv2.INTER_AREA);e=(np.minimum(np.minimum(np.arange(700),np.arange(700)[::-1])[None],np.minimum(np.arange(500),np.arange(500)[::-1])[:,None])/30-.5).clip(0,1);e=e*e*(3-2*e);save('cast-'+name,np.dstack([np.zeros((500,700,3)),(1-c)*e*255]),86)
# His eye shut, the piece around it.
ex,ey,ew,eh=338,182,136,150;k=2.0
o=cv2.warpAffine(solid('press-blink-1'),np.float32([[1215/4096*k,0,(-185-ex)*k],[0,1215/4096*k,(-260-ey)*k]]),(int(ew*k),int(eh*k)),flags=cv2.INTER_AREA)
yy_,xx_=np.mgrid[:int(eh*k),:int(ew*k)];r=np.hypot((xx_/k-ew/2)/(ew/2),(yy_/k-eh/2)/(eh/2));o[...,3]*=np.clip((1-r)/.22,0,1);save('sit-lid',o)
# Seen from the room: where the glass is, and where sky is behind it, above the roofs.
G=np.zeros((H,W),np.float32);R=G.copy();Q=lambda pts:np.int32([[v*812.5/900*q*16 for v in p_] for p_ in pts])
for up_,low_ in (([(117,-9),(345,-9),(345,92),(117,59)],[(117,86),(345,106),(345,692),(300,700),(117,702)]),([(363,-9),(576,-9),(576,115),(363,90)],[(363,107),(576,133),(576,672),(363,688)]),([(592,-9),(710,-9),(710,133),(592,118)],[(592,135),(710,152),(710,650),(592,664)])):
    for z in (up_,low_):cv2.fillPoly(G,[Q(z)],1.,cv2.LINE_AA,4)
roofs=[(115,550),(172,550),(175,580),(243,575),(243,537),(293,537),(293,578),(370,580),(372,545),(392,545),(394,565),(470,565),(470,522),(515,520),(516,565),(540,550),(556,550),(560,570),(608,560),(612,540),(655,530),(656,465),(712,462)]
cv2.fillPoly(R,[Q([(100,-9)]+roofs+[(720,462),(720,-9)])],1.,cv2.LINE_AA,4);R*=G
x0,y0,x1,y1=-700,-260,15,455
cut=lambda m:cv2.resize(cv2.GaussianBlur(m,(0,0),.8)[int((y0-Y0)*q):int((y1-Y0)*q),int((x0-X0)*q):int((x1-X0)*q)],(1024,1024),interpolation=cv2.INTER_AREA)
save('glass',np.dstack([np.zeros((1024,1024)),cut(G)*255,cut(R)*255]),88)
