"""What the painter gets: the painting that is there, with the window of the model in the right wall.
   python art/ending/dawn/guide.py OUT_FOLDER [wide|tall ...]      (needs numpy, opencv)
All that is finished stays, pixel for pixel. New are flat places with exact edges: plain wall where
the old window was, the right wall from the desk's end, and in it frame, posts, bars and sill. The
upright one takes over from the finished wide one what that shows already, so it is one city."""
import os,sys,cv2,numpy as np
from model import *
G=sys.argv[1].rstrip('/')+'/';os.makedirs(G,exist_ok=True)
D='working/ending/build/dawn/masters/';N='working/ending/build/dawn3/masters/'
BGR=lambda r,g,b:(float(b),float(g),float(r))
smooth=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def guide(kind,src,X,Y,Wu,width):
    i=cv2.imread((D if os.path.exists(D+src) else N)+src)[...,:3].astype(np.float32)
    if kind=='wide':  # wider to the right and higher, for the whole window
        s=i.shape[1]/2160;i=cv2.copyMakeBorder(i,round(90*s),0,0,round(160*s),cv2.BORDER_REFLECT)
    if kind=='top':s=i.shape[1]/1000;i=cv2.copyMakeBorder(i[:round(1515.3*s)],round(262.5*s),0,0,0,cv2.BORDER_REFLECT)
    i=cv2.resize(i,(width,round(i.shape[0]*width/i.shape[1])),interpolation=cv2.INTER_AREA);h,w=i.shape[:2];S=w/Wu;old=i.copy();tall=kind!='wide'
    px=lambda p:(((np.asarray(p,float)-[X,Y])*S)*16).round().astype(np.int32)
    x,y=np.meshgrid(np.arange(w)/S+X,np.arange(h)/S+Y);edge=np.interp(x[0],*zip(*room['back']))[None]
    def area(p,soft=0):
        m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[px(p)],255,cv2.LINE_AA,4);m=m.astype(np.float32)/255;return cv2.GaussianBlur(m,(0,0),soft) if soft else m
    # Tone of a wall: a smooth one, from places where the old painting shows it.
    T=lambda a,b:np.stack([a*0+1,a/500,b/500,(b/500)**2],-1);free=(y<edge-14)&(x>580)&(x<660) if not tall else (y<edge-14)&(x>580)&(x<800)&(y<120)
    free|=(y<edge-14)&(y<-70)&(x>-30 if not tall else x>0)&(x<800);k=np.argwhere(free)[::211]
    c=np.linalg.lstsq(T(x[k[:,0],k[:,1]],y[k[:,0],k[:,1]]),i[k[:,0],k[:,1]],rcond=None)[0];wall=T(np.maximum(x,-150),np.maximum(y,-420))@c
    def lay(m,v):
        nonlocal i;m=m[...,None];i=i*(1-m)+v*m
    if kind=='top':free=(y>-470)&(y<-200)&(x<640);k=np.argwhere(free)[::211];c=np.linalg.lstsq(T(x[k[:,0],k[:,1]],y[k[:,0],k[:,1]]),i[k[:,0],k[:,1]],rcond=None)[0];wall=T(x,np.maximum(y,-560))@c;lay((y<-474)*1.,wall)
    if not tall:lay(cv2.GaussianBlur(((x<-30)&(y<edge-3)).astype(np.float32),(0,0),3),wall)
    # The right wall is the darker one: it is the one with the window.
    cx,cy=room['back'][-1];low=[(cx,cy+6),(1090,372),(1090,480),(1600,480),(1600,-742),(cx,-742)]
    lay((x>1064)*(y>366)*1.,i*(.87+.13*smooth(480,700,y))[...,None]);lay(area(low),wall*np.float32([.90,.87,.86])*(1-smooth(372,480,y)[...,None])+old*.87*smooth(372,480,y)[...,None])
    for a in (((cx,-742),(cx,cy+4)),):cv2.polylines(i,[px(a)],False,BGR(62,66,98),max(2,round(1.5*S)),cv2.LINE_AA,4)
    def quad(p,c,line=True):
        q=px([seen(np.array(a,float)) for a in p]);cv2.fillPoly(i,[q],c,cv2.LINE_AA,4)
        if line:cv2.polylines(i,[q],True,BGR(24,30,46),max(2,round(1.5*S)),cv2.LINE_AA,4)
    W=room['window'];x0=corner[0];lo,hi,z0,z1,r=W['to'],W['from'],W['sill'],W['top'],W['frame'];m=x0+W['deep']*.5;done=N+'room-shade.png'
    i=np.ascontiguousarray(i.astype(np.float32))
    quad([(x0,lo,z0),(x0,hi,z0),(x0,hi,z1),(x0,lo,z1)],BGR(196,190,210));quad([(x0,hi,z0),(m,hi,z0),(m,hi,z1),(x0,hi,z1)],BGR(170,166,196))
    for k in range(80):
        a,b=z0+(z1-z0)*k/80,z0+(z1-z0)*(k+1)/80;t=k/80;u=min(1,t*2.2);v=max(0,t*1.6-.6)
        quad([(m,lo,a),(m,hi,a),(m,hi,b),(m,lo,b)],BGR(*((np.array([236,196,168])*(1-u)+np.array([206,180,204])*u)*(1-v)+np.array([160,178,216])*v)),False)
    bar=lambda y0,y1,a,b:quad([(m,y0,a),(m,y1,a),(m,y1,b),(m,y0,b)],BGR(52,58,78))
    for a,t in W['across']:bar(lo,hi,a-t/2,a+t/2)
    for a,t in W['up']:bar(a-t/2,a+t/2,z0,z1)
    bar(hi-r,hi,z0,z1);bar(lo,lo+r,z0,z1);bar(lo,hi,z0,z0+r);bar(lo,hi,z1-r,z1)
    quad([(x0-W['board'],lo-.03,z0),(x0-W['board'],hi+.03,z0),(x0,hi+.03,z0),(m,hi,z0),(m,lo,z0),(x0,lo-.03,z0)],BGR(214,208,222));quad([(x0-W['board'],lo-.03,z0-.02),(x0-W['board'],hi+.03,z0-.02),(x0-W['board'],hi+.03,z0),(x0-W['board'],lo-.03,z0)],BGR(150,148,178))
    if kind=='tall' and os.path.exists(done):
        v=cv2.imread(done)[...,:3];s=v.shape[1]/2320;v=cv2.warpAffine(cv2.resize(v,None,fx=S/s,fy=S/s,interpolation=cv2.INTER_AREA).astype(np.float32),np.float32([[1,0,(-760-X)*S],[0,1,(-350-Y)*S]]),(w,h),borderMode=cv2.BORDER_REPLICATE)
        lay(smooth(-342,-334,y)*smooth(cx-26,cx-10,x)*((x>cx-30)&(y<edge+90)),v)
    # He, the desk and all that stands on it are in front of the new wall.
    front=np.zeros((h,w),np.float32)
    if kind=='tall':
        for n,p in room['him'].items():front=np.maximum(front,area(room['upright'].get(n,p['line'])))
        front=cv2.GaussianBlur(cv2.dilate(front,np.ones((9,9),np.uint8)),(0,0),1.5)
    front=np.maximum(front,area([(200,1300),(200,357),(645,291),(1101,365),(1103,392),(1064,400),(1064,1300)],.8));front=np.maximum(front,area(room['monitor']['face'],2)*(x<560))
    if kind=='top':front=smooth(-478,-474,y)+0*x
    lay(front,old)
    cv2.imwrite(G+kind+'.jpg',i.clip(0,255).astype(np.uint8),[1,94]);print(kind,i.shape)
for kind in sys.argv[2:] or ['wide','tall','top']:
    guide(kind,*(('room-shade-2.png',-760,-350,2320,2560) if kind=='wide' else ('tall-shade-1.png',0,-479.5,1000,1440) if kind=='tall' else ('window-tall-shade-1.png',0,-742,1000,1440)))
