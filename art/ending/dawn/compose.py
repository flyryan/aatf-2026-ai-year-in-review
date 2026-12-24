"""The morning's pictures for the film, from the paintings and the bakes:
   python art/ending/dawn/compose.py      (needs numpy, opencv; writes public/ending/dawn/)
The room comes from room-*/tall-*, he himself, untouched, from the approved dawn-*.
Of every shape: the drawing in full sun, a small map that turns it back into the
blue hour, the light (9 places of the sun, three in each picture), and what the
sunlit things and the blue windows give to the rest."""
import cv2,json,os,sys,numpy as np
sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
room=json.load(open(here+'/room.json'))
D='working/ending/build/dawn/masters/';L='working/ending/build/landing/masters/';B='working/ending/build/dawn/bake/';P='public/ending/dawn/';C='working/ending/build/dawn/check/'
for f in(P,C):os.makedirs(f,exist_ok=True)
blur=lambda i,s:cv2.GaussianBlur(i,(0,0),s)
disc=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def place(path,x,y,w,box,q,mirror=0):
    """A painting that begins at (x,y) and is w units wide, in the units of box, q pixels each."""
    i=cv2.imread(path,-1)[...,:3];s=i.shape[1]/w;X,Y,W,H=box
    if q<s:i=cv2.resize(i,None,fx=q/s,fy=q/s,interpolation=cv2.INTER_AREA);s=q
    i=i.astype(np.float32)/255
    if mirror:n=round(mirror*s);i=cv2.copyMakeBorder(i,n,0,0,0,cv2.BORDER_REFLECT_101);y-=n/s
    return cv2.warpAffine(i,np.float32([[q/s,0,(x-X)*q],[0,q/s,(y-Y)*q]]),(round(W*q),round(H*q)),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def cut(i,seed,sure,maybe,small):
    """What of the picture belongs to the seed: its edge is found in the paint."""
    g=np.full(seed.shape,cv2.GC_BGD,np.uint8);g[cv2.dilate(seed,disc(maybe))>0]=cv2.GC_PR_BGD;g[seed>0]=cv2.GC_PR_FGD;g[cv2.erode(seed,disc(sure))>0]=cv2.GC_FGD
    cv2.setRNGSeed(1);cv2.grabCut((i*255).astype(np.uint8),g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    r=((g==1)|(g==3)).astype(np.uint8)
    for a in(0,1):
        n,lab,st,_=cv2.connectedComponentsWithStats((r==1-a).astype(np.uint8));r[np.isin(lab,[k for k in range(1,n) if st[k,4]<small])]=a
    return r
def fill(polys,box,q):
    m=np.zeros((round(box[3]*q),round(box[2]*q)),np.uint8)
    for p in polys:cv2.fillPoly(m,[((np.array(p,float)-box[:2])*q*16).round().astype(np.int32)],1,cv2.LINE_8,4)
    return m
def bake(name,size=None):
    i=cv2.imread(B+name+'.png',-1).astype(np.float32)/65535
    return i[...,0],i[...,3]
def grown(v,a):
    """Values of the things, carried on beyond their edge."""
    far,lab=cv2.distanceTransformWithLabels((a<.99).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    k=np.zeros(lab.max()+1,np.float32);on=a>=.99;k[lab[on]]=v[on];return k[lab]
def join(name,mask):
    b,_=bake(name%'behind');v,a=bake(name%'things');m=cv2.resize(mask,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA)
    return b*(1-m)+grown(v,a)*m
def save(name,i,q):
    cv2.imwrite(P+name+'.webp',(i*255).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,i.shape[:2][::-1],os.path.getsize(P+name+'.webp')//1024,'KB')

# Where one looks out of the window, and the reveal and the sill that the sun meets first.
panes=[[(-500,-191),(-500,-300),(-243,-300),(-243,-155)],[(-225,-300),(-120,-300),(-120,-139),(-225,-153)],[(-500,-171),(-250,-138),(-243,-138),(-243,352),(-500,373)],[(-225,-133),(-120,-121),(-120,345),(-225,352)]]
reveal=[[(-97,-300),(-66,-300),(-66,365),(-96,360)]];sill=[[(-500,406),(-500,391),(-95,362),(-66,366),(-46,371),(-500,418)]]
head=[[(190,-46),(200,-48),(205,-43),(220,-44),(231,-38),(248,-12),(265,-9),(285,1),(300,13),(311,25),(310,36),(295,51),(270,67),(240,81),(210,88),(197,87),(191,78),(187,60),(187,45),(191,30),(195,17),(189,5),(183,-12),(182,-25),(187,-35)]]
gap=[[(140,165),(156,171),(204,141),(216,108),(222,99),(248,89),(200,80),(140,100)]]
kinds={
 'wide':dict(box=(-420,-219.7,1600,900),light=(-420,-219.7,1600,900),q=1.8,room=('room-shade-2','room-sun-2',-760,-260,2160,0),him=('dawn-wide-shade-1','dawn-wide-sun-2',-260,-129.7,1440,0),
   more=[[(640,690),(650,650),(700,664),(760,664),(800,672),(850,670),(900,662),(925,690)],[(576,690),(568,672),(574,660),(590,650),(615,652),(640,670),(650,690)]],never=[[(1049.5,549),(1056,690),(994,690),(996,619),(1010,614),(1022,604.5),(1035,593),(1042,580),(1019,585.5),(1029,578),(1041,562)]]),
 'tall':dict(box=(0,-742,1000,2040),light=(0,-120,1000,900),q=1.5,room=('tall-shade-1','tall-sun-2',0,-479.5,1000,262.5),him=('dawn-phone-shade-1','dawn-phone-sun-2',0,-479.5,1000,262.5),more=[],never=[])}
for kind,K in kinds.items():
    box,q=K['box'],K['q'];X,Y,W,H=box
    a,b=[place(D+K['room'][i]+'.png',*K['room'][2:5],box,q,K['room'][5]) for i in(0,1)]
    c,d=[place(L+K['him'][i]+'.png',*K['him'][2:5],box,q,K['him'][5]) for i in(0,1)]
    lines=[room['upright'].get(n,p['line']) if kind=='tall' else p['line'] for n,p in room['him'].items()]
    r=q/1.8;him=cut(c,fill(lines+K['more'],box,q),round(10*r),round(12*r),900);him[fill(K['never'],box,q)>0]=0
    soft=blur(him.astype(np.float32),.8)
    # The things on the desk: the model says about where, the paint says exactly.
    _,m=bake(kind+'/bounce-things');m=cv2.resize(m,(a.shape[1],a.shape[0]));m=((m>.5)&(cv2.dilate(him,disc(3))==0)).astype(np.uint8)
    m[fill(gap,box,q)>0]=0;things=cut(a,m,round(5*r),round(7*r),500);u=np.arange(a.shape[1])/q+X;v=np.arange(a.shape[0])/q+Y
    # Through the lamp's arms one sees the wall. And its head is where the paint has it.
    things[(a[...,0]-a[...,2]>.07)&(a.mean(2)>.36)&(u[None]<215)&(v[:,None]<380)]=0;things[fill(head,box,q)>0]=1;things[fill(gap,box,q)>0]=0;things[cv2.dilate(him,disc(1))>0]=0;both=np.maximum(things.astype(np.float32),soft)
    # No old shadow stays on the back wall: its tone is a smooth one, and only the grain is the paint's.
    edge=np.interp(u,*zip(*room['back']));wall=((v[:,None]<edge[None]-7)&(u[None]>-55)).astype(np.float32)
    free=wall*(1-cv2.dilate((both>.02).astype(np.float32),disc(6)));flat=free*(u[None]<812);x,y=np.meshgrid(u/500,v/500);T=np.stack([x*0+1,x,y,x*x,x*y,y*y],-1)
    pick=np.argwhere(flat>0)[::97];pick=pick[~((u[pick[:,1]]>60)&(u[pick[:,1]]<240)&(v[pick[:,0]]>90))]
    fit=T@np.linalg.lstsq(T[pick[:,0],pick[:,1]],a[pick[:,0],pick[:,1]],rcond=None)[0];mean=(blur(a*flat[...,None],7)+1e-4)/(blur(flat,7)[...,None]+1e-4)
    g=blur(flat,1.5)[...,None]*flat[...,None];a=a*(1-g)+(a*(fit/np.maximum(mean,.05)).clip(.6,1.6)).clip(0,1)*g
    # The sunny wall of the painting has a grain of its own. It gets the quiet one of the other.
    window=blur(fill(panes,box,q).astype(np.float32),.6)
    even=(blur(b*free[...,None],9)+1e-4)/(blur(a*free[...,None],9)+1e-4);g=blur(free,2)[...,None];b=b*(1-g)+a*even.clip(.5,4)*g
    A=a*(1-soft[...,None])+c*soft[...,None];S=b*(1-soft[...,None])+d*soft[...,None]
    # Same drawing, but a hair's breadth of difference: compare soft copies.
    s=3.2*q/1.8;ratio=(blur(A,s)+.02)/(blur(S,s)+.02);n=960/max(A.shape[:2]);small=cv2.resize(ratio,(round(A.shape[1]*n),round(A.shape[0]*n)),interpolation=cv2.INTER_AREA)
    print(kind,'ratio',np.percentile(small,[0,50,99.9]).round(2));save(kind,S,86);save(kind+'-blue',small/2,90)
    # The light. Red, green and blue are three places of the sun that follow each other.
    X2,Y2,W2,H2=K['light']
    # Where their ink ends, the light of the things has ended already.
    M=cv2.warpAffine(blur(cv2.erode(both,disc(round(1.6*q))),.6*q),np.float32([[1,0,(X-X2)*q],[0,1,(Y-Y2)*q]]),(round(W2*q),round(H2*q)),borderMode=cv2.BORDER_REPLICATE)
    all9=[join(kind+'/%s-'+'%02d'%i,M) for i in range(9)]
    if kind=='wide':
        k=all9[0].shape[1]/W2;R,I=[blur(cv2.resize(fill(p,K['light'],q).astype(np.float32),(all9[0].shape[1],all9[0].shape[0]),interpolation=cv2.INTER_AREA),1) for p in(reveal,sill)]
        all9=[np.maximum(l,np.maximum(R*.85,I*.55)) for l in all9]
    for i in range(3):
        t=np.dstack([all9[i*3+j] for j in(2,1,0)]);save(kind+'-light-%d'%i,np.sqrt(t),90)
    # Red: the warm light that comes back. Green: the blue of the windows. Blue: the panes.
    direct=join(kind+'/direct-%s',both);warm=(join(kind+'/bounce-%s',both)-direct).clip(0,1)
    e=cv2.dilate((np.abs(cv2.Laplacian(direct,cv2.CV_32F))>.02).astype(np.uint8),disc(2))*(direct>.004)
    bad=((e>0)|(warm>.16)).astype(np.uint8);warm=cv2.inpaint((np.sqrt(warm.clip(0,.16)/.16)*255).astype(np.uint8),bad,4,cv2.INPAINT_TELEA).astype(np.float32)/255
    sky=np.sqrt((join(kind+'/sky-%s',both)/.75).clip(0,1));f=lambda i,s:blur(i,s);pane=cv2.resize(window,(warm.shape[1],warm.shape[0]),interpolation=cv2.INTER_AREA)
    save(kind+'-fill',np.dstack([pane,f(sky,1.2),f(warm,2)]),86)
    print(' warm',np.percentile(warm,[5,50,95]).round(2),'sky',np.percentile(sky,[5,50,95]).round(2))
    look=A.copy();look[both<.5]=look[both<.5]*.35+np.array([.25,.6,.25])*.65
    cv2.imwrite(C+kind+'-mask.jpg',cv2.resize(look*255,None,fx=.7,fy=.7,interpolation=cv2.INTER_AREA))
    cv2.imwrite(C+kind+'-shade.jpg',cv2.resize(A*255,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA));cv2.imwrite(C+kind+'-sun.jpg',cv2.resize(S*255,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
    cv2.imwrite(C+kind+'-light.jpg',np.hstack([cv2.resize(l*255,(W2//2,H2//2),interpolation=cv2.INTER_AREA) for l in(all9[0],all9[8])]));cv2.imwrite(C+kind+'-fill.jpg',np.hstack([warm,sky])*255)
# The view from the window once more, small, for the circle on the old monitor: the
# blue hour, with more of the sky's height in it.
t=place(D+'room-shade-2.png',-760,-260,2160,(-431,165,186,186),2.8);y=np.linspace(0,1,len(t))
save('town',t*np.stack([np.interp(y,(0,.2,.42,.6),c) for c in((1.12,1.,.95,1.),(.70,.80,.90,1.),(.50,.78,.98,1.))],-1)[:,None],88)
