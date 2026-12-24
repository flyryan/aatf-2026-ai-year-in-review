"""The solids drawn over the painting: do they stand where the paint says?
   python art/ending/dawn/overlay.py PAINTING.png X Y W OUT.jpg [SHARE [upright]]   (X Y W: its box in units)
With SHARE, over a frame of the film: where the light of that sun, straight through the two windows,
must end on the desk and on the wall at the right. This is plain geometry and knows nothing of the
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
    upright=len(sys.argv)>7;fly=towards(*sun(float(sys.argv[6])));P=parts(upright);w=room['windows'];r=w['frame'];m=w['deep']/2
    aside,down=-fly[0]/fly[1],fly[2]/fly[1]  # how far the light goes on its way through the depth of the wall
    px=lambda p:((seen(p)-[X,Y])*S*16).round().astype(int)
    desk=[p for p in P['desk'][0][:len(back)+len(front)]];side=[corner,corner+up*3,corner+up*3-[0,1.1,0],corner-[0,1.1,0]]
    for ground,far,axis,one in((desk,0.,2,None),(side,corner[0],0,0)):
        clip=np.zeros(i.shape[:2],np.uint8);cv2.fillPoly(clip,[px(np.array(ground))],255,cv2.LINE_8,4);layer=i.copy()
        for n,(v,q) in window(upright).items():
            if 'bar' not in n or one is not None and not n.startswith('window %d'%one):continue
            hit=v+fly*((far-v[:,axis])/fly[axis])[:,None];cv2.polylines(layer,[cv2.convexHull(px(hit))],True,(0,0,255),2,cv2.LINE_AA,4)
        for k,a in enumerate(w['each']):
            if one not in(None,k):continue
            # The light ends at the frame, or at an edge of the wall outside or inside of it.
            lo,hi=a['from']+max(r,m*aside),a['to']-max(r,m*aside);z0,z1=w['sill']+max(r,m*down),w['top']-max(r,m*down)
            v=np.array([(lo,m,z0),(hi,m,z0),(hi,m,z1),(lo,m,z1)])
            hit=v+fly*((far-v[:,axis])/fly[axis])[:,None];cv2.polylines(layer,[px(hit)],True,(0,220,255),2,cv2.LINE_AA,4)
        i[clip>0]=layer[clip>0]
cv2.imwrite(sys.argv[5],i,[1,88])
