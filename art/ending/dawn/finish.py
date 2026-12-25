"""The empty room, ready for all lanes: python art/ending/dawn/finish.py PAINTING OUT      (numpy, opencv)
The painter's line between floor and wall goes away, and the one of the model comes in, where the desk's
legs stand: at the right wall, and quietly under the desk along the back wall. The back wall gets one
even tone: only its grain is the painter's."""
import sys,cv2,numpy as np
from model import *
i=cv2.imread(sys.argv[1])[...,:3].astype(np.float32);h,w=i.shape[:2];X,Y,Wu=-760,-350,2320;S=w/Wu
px=lambda p:(((np.asarray(p,float)-[X,Y])*S)*16).round().astype(np.int32)
def area(p):
    m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[px(p)],1,cv2.LINE_8,4);return m
# Below the desk's board and beside its legs: only there is wall and floor to be seen.
low=area([(212,1200),(212,700),(300,668),(676,540),(996.5,424),(996.5,745),(1059,745),(1059,420),(1240,470),(1700,560),(1700,1200)])
g=cv2.GaussianBlur(cv2.cvtColor((i/255).astype(np.float32),cv2.COLOR_BGR2GRAY),(0,0),1.2)
near=area([(660,500),(700,500),(1010,585),(1700,800),(1700,940),(1010,660),(660,560)])
line=((cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((25,25)))-g>.030)&(low*near>0)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(cv2.dilate(line,np.ones((9,9))));line=np.isin(lab,[k for k in range(1,n) if st[k,2]>60]).astype(np.uint8)
print('line pixels',int(line.sum()));i=cv2.inpaint(i.clip(0,255).round().astype(np.uint8),line,7,cv2.INPAINT_TELEA).astype(np.float32)
z=-room['floor'];x0=corner[0];right=[seen([x0,-t,z]) for t in np.linspace(0,1.32,80)]
b=room['back'];corner_x=b[-1][0];left=[seen(np.array([*(on_wall(x)[:2] if x<b[-1][0]-.01 else corner[:2]),z])) for x in np.linspace(180,b[-1][0]-.02,60)]
print('corner on the floor',right[0].round(1),'at x 1000',next(p.round(1) for p in right if p[0]>1000),'left',left[0].round(1))
v=np.zeros((h,w),np.float32)
for p,k in((right,1.),(left,.75)):
    m=np.zeros((h,w),np.uint8);cv2.polylines(m,[px(p)],False,255,max(2,round(1.5*S)),cv2.LINE_AA,4);v=np.maximum(v,m.astype(np.float32)/255*k)
# The floor is a touch deeper than the wall, close to the line.
f=area(left+right+[(1700,1300),(180,1300)])
d=cv2.distanceTransform(f,cv2.DIST_L2,5)/S;i*=1-(.07*np.exp(-d/60)*f*low)[...,None]
v=cv2.GaussianBlur(v,(0,0),.8)*low;i=i*(1-.72*v[...,None])+np.float32([62,40,30])*.72*v[...,None]
u=np.arange(w)/S+X;y=np.arange(h)/S+Y;edge=np.interp(u,*zip(*room['back']));wall=(y[:,None]<edge[None]-8)&(u[None]<corner_x-6);free=(wall&((u[None]<48)|(y[:,None]<-78))).astype(np.float32)
small=lambda m:cv2.resize(m,(w//8,h//8),interpolation=cv2.INTER_AREA);a,k=small(i),small(free);U,V=np.meshgrid(np.arange(w//8)/(w//8)*2-1,np.arange(h//8)/(h//8)*2-1);T=np.stack([U*0+1,U,V,U*U,U*V,V*V],-1);on=k>.99
fit=T@np.linalg.lstsq(T[on],a[on],rcond=None)[0];soft=lambda m:cv2.GaussianBlur(m,(0,0),5*S/8);mean=(soft(a*k[...,None])+1e-3)/(soft(k)[...,None]+1e-3)
g=cv2.GaussianBlur(np.maximum(0,cv2.GaussianBlur(k,(0,0),42*S/8)*2-1),(0,0),3)[...,None]*k[...,None];much=cv2.resize(1+(fit/np.maximum(mean,1)-1).clip(-.3,.4)*g,(w,h),interpolation=cv2.INTER_LINEAR);i*=much
cv2.imwrite(sys.argv[2],i.clip(0,255).round().astype(np.uint8))
