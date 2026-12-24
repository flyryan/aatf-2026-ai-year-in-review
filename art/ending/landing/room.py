"""The room, wider than the film's own painting of it.
   python art/ending/landing/room.py     (needs numpy, opencv)
In the middle stands the film's painting itself, so nothing the film's code
draws on top of it can show an edge."""
import cv2,numpy as np
W,H=3840,2160
wide=cv2.resize(cv2.imread('working/ending/build/landing/masters/room-wide-1.png'),(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
own=cv2.imread('public/may/typing-room.webp').astype(np.float32)
# His far ear, behind the hair, is wall here. In a dark room it would be read as
# something at the back of his head. Points are thirds of a pixel from `corner`.
K=own.shape[1]/1000;corner=np.float32([int(780*K),int((40+257.8)*K)])
at=lambda points:np.round((corner+np.float32(points)/3)*16).astype(np.int32)
hair=[(204,458),(218,451),(279,494),(340,555),(391,627),(431,693),(472,748)]
def shape(points,soft):
    m=np.zeros(own.shape[:2],np.float32);cv2.fillPoly(m,[at(points)],1.,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),soft)
hole=shape(hair+[(520,752),(545,600),(500,450),(410,370),(310,350),(220,365),(180,430)],.7)[...,None]
ys,xs=np.mgrid[:own.shape[0],:own.shape[1]].astype(np.float32);x0,y0=corner
wall=((xs>x0+176)&(xs<x0+250)&(ys>y0+90)&(ys<y0+250))|((xs>x0+90)&(xs<x0+250)&(ys>y0+30)&(ys<y0+112))
form=np.stack([np.ones_like(xs),(xs-x0)/100,(ys-y0)/100,((xs-x0)/100)**2,((ys-y0)/100)**2,(xs-x0)*(ys-y0)/1e4],-1)
fit=np.linalg.lstsq(form[wall],own[wall],rcond=None)[0]
grain=np.roll(own-cv2.GaussianBlur(own,(0,0),5),(-20,-100),(0,1))
own=own*(1-hole)+(form@fit+grain)*hole
line=np.zeros(own.shape[:2],np.float32);cv2.polylines(line,[at([(200,452)]+[(x-5,y+5) for x,y in hair[1:]])],False,1.,4,cv2.LINE_AA,4)
line=cv2.GaussianBlur(line,(0,0),.5)[...,None]
own=own*(1-line)+np.float32([22,16,15])*line
# Towards its edges it goes over into the long room around it (long.py).
n,m=own.shape[:2];e=np.minimum(np.minimum(np.arange(m)-2,m-3-np.arange(m))[None]/(34*m/1000),np.minimum(np.maximum((n-3-np.arange(n))/(90*n/1269.5),0),np.maximum(np.arange(n)-2,0)/(60*n/1269.5))[:,None]).clip(0,1);e=e*e*(3-2*e)
cv2.imwrite('public/ending/landing/near.webp',np.dstack([own.clip(0,255),e*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
# Units of the room: the wide one covers -303.8..1380.2, the film's 0..1000.
k,l=W/1684,H/902.7
move=np.float32([[1000*k/own.shape[1],0,303.8*k],[0,1269.5*l/own.shape[0],(-257.8+116.1)*l]])
own=cv2.warpAffine(own,move,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
x=np.arange(W)/k-303.8
m=np.clip(np.minimum(x-2,998-x)/34,0,1);m=(m*m*(3-2*m))[None,:,None]
cv2.imwrite('working/ending/build/landing/masters/room-around.webp',(wide*(1-m)+own*m).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
