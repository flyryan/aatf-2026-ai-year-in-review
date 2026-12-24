"""The forearm with the red pencil, cut from the tapping painting, and what is
behind it. Both in the film's own room units: x 440..740, y 350..570.
   python art/ending/landing/arm.py     (needs numpy, opencv)"""
import cv2,numpy as np
L='working/ending/build/landing/masters/';P='public/ending/landing/'
k=4;x0,y0,x1,y1=440,350,740,570;W,H=(x1-x0)*k,(y1-y0)*k
def warp(im,r):
    h,w=im.shape[:2];return cv2.warpAffine(im,np.float32([[r[2]/w*k,0,(r[0]-x0)*k],[0,r[3]/h*k,(r[1]-y0)*k]]),(W,H),flags=cv2.INTER_CUBIC)
T=warp(cv2.imread(L+'tapping-1.png'),(.15,-257.83,999.96,993.83))
B=warp(cv2.imread(L+'plate-room-1.png'),(-.09,-259.06,1000.8,1271.13))
R=warp(cv2.imread('public/may/typing-room.webp'),(0,-257.8,1000,1269.5))
u=lambda pts:np.round([((380+x/2.0833-x0)*k,(200+y/2.0833-y0)*k) for x,y in pts]).astype(np.int32)
arm=u([(188,718),(203,650),(222,625),(204,590),(210,555),(240,530),(276,517),(338,352),(362,345),(378,358),(372,395),(318,520),(372,550),(395,567),(480,568),(572,552),(640,480),(720,470),(760,560),(735,640),(700,690),(655,708),(640,726),(600,724),(520,702),(440,682),(385,660),(345,670),(300,664),(262,652),(245,628),(243,662),(215,700)])
sure=np.zeros((H,W),np.uint8);cv2.fillPoly(sure,[arm],255)
g=np.where(cv2.dilate(sure,np.ones((13,13)))>0,cv2.GC_PR_BGD,cv2.GC_BGD).astype(np.uint8)
g[sure>0]=cv2.GC_PR_FGD;g[cv2.erode(sure,np.ones((25,25)))>0]=cv2.GC_FGD
far=cv2.absdiff(T,B).max(2);g[(sure==0)&(far<16)]=cv2.GC_BGD
cv2.grabCut(T,g,None,np.zeros((1,65)),np.zeros((1,65)),7,cv2.GC_INIT_WITH_MASK)
m=((g==1)|(g==3)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(m);m=(lab==1+np.argmax(st[1:,4])).astype(np.uint8)*255
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5)))
# The ink line around it belongs to it.
ink=((T.max(2)<74)&(far>22)).astype(np.uint8)*255
ink=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((3,3)))
m=np.maximum(m,cv2.bitwise_and(ink,cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))))
m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))),cv2.MORPH_OPEN,np.ones((5,5)))
a=cv2.GaussianBlur(m,(0,0),1.1).astype(np.float32)/255
# It joins the painted upper arm without an edge.
yy,xx=np.mgrid[0:H,0:W];X=x0+xx/k;Y=y0+yy/k
join=np.clip(1-((X-650)+(Y-520)*-.45)/34,0,1);a*=join
rgb=T.astype(np.float32)
# This pencil's lead is red.
hsv=cv2.cvtColor(T,cv2.COLOR_BGR2HSV);tip=(X<484)&(Y>527);lum=rgb.mean(2,keepdims=True)
lead=(tip&(hsv[...,2]<140))[...,None]*np.clip((Y-531)/4,0,1)[...,None]
rgb=rgb*(1-lead)+lead*(np.array([34,30,150])+lum*np.array([.35,.35,.75]))
cv2.imwrite(P+'tap-arm.webp',np.dstack([np.clip(rgb,0,255),a*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,93])
# Behind it: the tapping painting, with the empty desk where the arm was.
hole=cv2.GaussianBlur(cv2.dilate(m,np.ones((13,13))),(0,0),2).astype(np.float32)/255*np.clip(1-((X-636)+(Y-520)*-.45)/22,0,1)
wood=(B[...,2].astype(int)-B[...,0]>40)&(Y>520)
dark=1-.42*cv2.GaussianBlur(wood.astype(np.float32),(0,0),5)*np.clip((X-478)/14,0,1)
back=T*(1-hole[...,None])+B*dark[...,None]*hole[...,None]
d=cv2.absdiff(T,R).max(2);patch=np.maximum((cv2.GaussianBlur(d,(0,0),1.5)>14).astype(np.uint8)*255,m);patch[(X>655)|(Y<368)]=0
patch=cv2.dilate(cv2.morphologyEx(patch,cv2.MORPH_OPEN,np.ones((5,5))),np.ones((31,31)))
edge=np.minimum.reduce([X-x0,Y-y0,x1-X,y1-Y]);pa=cv2.GaussianBlur(patch,(0,0),5).astype(np.float32)/255*np.clip(edge/6,0,1)
cv2.imwrite(P+'tap-back.webp',np.dstack([np.clip(back,0,255),pa*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92])
