"""The solids drawn over the painting: do they stand where the paint says?
   python art/ending/dawn/overlay.py PAINTING.png X Y W OUT.jpg [SHARE [upright]]   (X Y W: its box in units)
With SHARE, over a frame of the film: where the light of that sun, straight through the window, must
end on the desk, and where the shadows of its bars lie. This is plain geometry and knows nothing of the
light that Blender made, so the two check each other."""
import sys,cv2,numpy as np
from model import *
i=cv2.imread(sys.argv[1])[...,:3];X,Y,W=map(float,sys.argv[2:5]);S=2000/W;i=cv2.resize(i,None,fx=2000/i.shape[1],fy=2000/i.shape[1],interpolation=cv2.INTER_AREA)
i=(i*.55+90).clip(0,255).astype(np.uint8)
ink={'wall':(200,60,0),'side':(200,60,0),'desk':(0,90,220),'lamp':(0,150,255),'moni':(255,60,60),'glas':(255,255,0),'keys':(40,160,40),'him ':(180,0,200),'floo':(90,90,90)}
for n,(v,q,smooth) in parts().items():
    d=(v-eye)@ahead;p=(seen(v)-[X,Y])*S;c=ink[n[:4]]
    if n.startswith('him'):  # outline only
        cv2.polylines(i,[((np.array(room['him'][n[4:]]['line'])-[X,Y])*S*16).astype(int)],True,c,2,cv2.LINE_AA,4);continue
    normal={}
    for k in q:
        a=[p[j] for j in k];s=sum(a[j][0]*a[(j+1)%len(k)][1]-a[(j+1)%len(k)][0]*a[j][1] for j in range(len(k)))
        for j in range(len(k)):normal.setdefault(tuple(sorted((k[j],k[(j+1)%len(k)]))),[]).append(s>0)
    for (a,b),s in normal.items():
        if smooth and len(s)==2 and s[0]==s[1]:continue
        if min(d[a],d[b])>.05:cv2.line(i,*[tuple((np.clip(p[j],-9e3,9e3)*16).astype(int)) for j in(a,b)],c,2,cv2.LINE_AA,4)
if len(sys.argv)>6:
    upright=len(sys.argv)>7;fly=towards(*sun(float(sys.argv[6]),upright));P=parts(upright);w=room['window'];r=w['frame'];m=corner[0]+w['deep']/2
    aside,down=fly[1]/fly[0],fly[2]/fly[0]  # how far the light goes to the front and down, on a metre away from the wall
    px=lambda p:((seen(p)-[X,Y])*S*16).round().astype(int)
    clip=np.zeros(i.shape[:2],np.uint8);cv2.fillPoly(clip,[px(np.array(P['desk'][0][:len(back)+len(front)]))],255,cv2.LINE_8,4);layer=i.copy()
    land=lambda v:v+fly*(-v[:,2]/fly[2])[:,None]
    for n,(v,q) in window(upright).items():
        if n.startswith(('window up','window across')):cv2.polylines(layer,[cv2.convexHull(px(land(v)))],True,(0,0,255),2,cv2.LINE_AA,4)
    # The light ends at the frame, or at an edge of the wall outside or inside of it.
    d=w['deep']/2;lo,hi=w['to']+max(r,d*aside),w['from']-max(r,d*aside);z0,z1=w['sill']+max(r,d*down),w['top']-max(r,d*down)
    cv2.polylines(layer,[px(land(np.array([(m,lo,z0),(m,hi,z0),(m,hi,z1),(m,lo,z1)])))],True,(0,220,255),2,cv2.LINE_AA,4);i[clip>0]=layer[clip>0]
cv2.imwrite(sys.argv[5],i,[1,88])
