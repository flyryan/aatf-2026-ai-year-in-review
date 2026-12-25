"""The morning's pictures for the film, from the paintings and the bakes:
   python art/ending/dawn/compose.py      (needs numpy, opencv; writes public/ending/dawn/)
Two layers, as he breathes and the window stands still behind him: the empty room, and he
himself, untouched, from the approved dawn-*. Of every shape: the room in full sun, a small
map that turns it back into the blue hour, the light (9 places of the sun, three in each
picture), what the sunlit things and the blue window give to the rest, and he in one picture
of four: in sun, in shade, his shape, and where his fur glows against the sun."""
import cv2,json,os,sys,numpy as np
sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[here,here+'/../landing']
import model
from mirrored import mirrored,CORNERS,FULL
room=model.room
D='working/ending/build/dawn3/masters/';L='working/ending/build/landing/masters/';B='working/ending/build/dawn3/bake/';P='public/ending/dawn/';C='working/ending/build/dawn3/check/'
for f in(P,C):os.makedirs(f,exist_ok=True)
blur=lambda i,s:cv2.GaussianBlur(i,(0,0),s)
smooth=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
disc=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def place(path,x,y,w,box,q):
    """A painting that begins at (x,y) and is w units wide, in the units of box, q pixels each."""
    i=cv2.imread(path,-1)[...,:3];s=i.shape[1]/w;X,Y,W,H=box
    if q<s:i=cv2.resize(i,None,fx=q/s,fy=q/s,interpolation=cv2.INTER_AREA);s=q
    return cv2.warpAffine(i.astype(np.float32)/255,np.float32([[q/s,0,(x-X)*q],[0,q/s,(y-Y)*q]]),(round(W*q),round(H*q)),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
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
def bake(name):
    i=cv2.imread(B+name+'.png',-1).astype(np.float32)/65535
    return i[...,0],i[...,3]
def nearest(on):
    """For every place the number of the nearest one that is on."""
    _,lab=cv2.distanceTransformWithLabels((~on).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    k=np.zeros(lab.max()+1,np.int64);k[lab[on]]=np.flatnonzero(on);return k[lab]
def join(name,mask):
    b,_=bake(name%'behind');v,a=bake(name%'things');m=cv2.resize(mask,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA)
    return b*(1-m)+v.ravel()[nearest(a>=.99)]*m
def save(name,i,q):
    cv2.imwrite(P+name+'.webp',(i*255).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,i.shape[:2][::-1],os.path.getsize(P+name+'.webp')//1024,'KB')
def small(i,k):return cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)

# The lamp's foot without its old button, the lever (off) and its shadow, as the closing's room has them by night.
LEVER='working/ending/build/landing/keys/lever/'
def sheet(name,box,q):
    i=cv2.imread(LEVER+name+'.png',-1).astype(np.float32)/255;x,y,w,_=json.load(open(LEVER+'points.json'))['frameUnits'];s=i.shape[1]/w
    i[...,:3]*=i[...,3:];i=cv2.resize(i,None,fx=q/s,fy=q/s,interpolation=cv2.INTER_AREA);s=i.shape[1]/w
    return cv2.warpAffine(i,np.float32([[q/s,0,(x-box[0])*q],[0,q/s,(y-box[1])*q]]),(round(box[2]*q),round(box[3]*q)),flags=cv2.INTER_LINEAR)
def lever(i,box,q):
    """Its brass gets the tone of the brass around it in this painting."""
    night=place(L+'room-dark-1.png',-760,-350,2320,box,q);foot,shadow,rod=[sheet(n+'-off-night' if n!='foot' else 'foot-night',box,q) for n in('foot','shadow','lever')]
    y,x=np.mgrid[:i.shape[0],:i.shape[1]]/q;x+=box[0];y+=box[1]
    plain=((((x-117)/72)**2+((y-430)/22)**2<1)&(x>132)&(foot[...,3]<.02)&(i.min(2)>.12)&(night.min(2)>.08)).astype(np.float32)[...,None]
    near=lambda v:blur(v*plain,7*q)/np.maximum(blur(plain,7*q)[...,None],1e-4)
    tone=np.where(blur(plain,7*q)[...,None]>1e-3,near(i)/np.maximum(near(night),.02),1);one=(i*plain).sum((0,1))/(night*plain).sum((0,1));print('brass, tone',one.round(2))
    for l,t in((foot,tone),(shadow,1),(rod,one)):i=i*(1-l[...,3:])+np.minimum(l[...,:3]*t,l[...,3:])
    return i,rod[...,3]

head=[[(190,-46),(200,-48),(205,-43),(220,-44),(231,-38),(248,-12),(265,-9),(285,1),(300,13),(311,25),(310,36),(295,51),(270,67),(240,81),(210,88),(197,87),(191,78),(187,60),(187,45),(191,30),(195,17),(189,5),(183,-12),(182,-25),(187,-35)]]
gap=[[(140,165),(156,171),(204,141),(216,108),(222,99),(248,89),(200,80),(140,100)]]
# All of the window that is not glass: the model knows it to the hair, as the painter had it for a guide.
W=room['window'];x0=model.corner[0]
def frame(box,q):
    low=[model.seen((x0-W['board'],y,W['sill']-.02)) for y in np.linspace(W['from']+.03,W['to']-.03,30)]
    return fill([[(low[0][0],-2000),*low,(low[-1][0],-2000)]],box,q)*(1-fill(model.panes(),box,q))
kinds={
 'wide':dict(box=(-420,-219.7,1600,900),light=(-420,-219.7,1600,900),him_box=(500,130,680,550),q=1.8,room=('room-shade','window-sun-1',-760,-350,2320),him=('dawn-wide-shade-1','dawn-wide-sun-2',-260,-129.7,1440),
   more=[[(640,690),(650,650),(700,664),(760,664),(800,672),(850,670),(900,662),(925,690)],[(576,690),(568,672),(574,660),(590,650),(615,652),(640,670),(650,690)]],never=[[(1049.5,549),(1056,690),(994,690),(996,619),(1010,614),(1022,604.5),(1035,593),(1042,580),(1019,585.5),(1029,578),(1041,562)],[(701,562),(708,562),(708,569.4),(701,570.8)]]),
 'tall':dict(box=(0,-742,1000,2040),light=(0,-120,1000,900),him_box=(490,130,510,690),q=1.5,room=('window-tall-shade-1','window-tall-sun-1',0,-479.5,1000),top=('window-top-shade-1','window-top-sun-1',0,-742,1000),him=('dawn-phone-shade-1','dawn-phone-sun-2',0,-479.5,1000),more=[],never=[])}
for kind in sys.argv[1:] or kinds:
    K=kinds[kind];box,q=K['box'],K['q'];X,Y,_,_=box
    a,b=[place(D+n+'.png',*K['room'][2:],box,q) for n in K['room'][:2]]
    c,d=[place(L+n+'.png',*K['him'][2:],box,q) for n in K['him'][:2]]
    u=np.arange(a.shape[1])/q+X;v=np.arange(a.shape[0])/q+Y
    lines=[room['upright'].get(n,p['line']) if kind=='tall' else p['line'] for n,p in room['him'].items()]
    r=q/1.8;him=cut(c,fill(lines+K['more'],box,q),round(10*r),round(12*r),900);him[fill(K['never'],box,q)>0]=0
    soft=blur(him.astype(np.float32),.8)
    if kind=='tall':
        # The top of the picture is a painting of its own. It takes over where both show plain wall and sky.
        g=smooth(-440,-470,v)[:,None,None]
        for i,n in zip((a,b),K['top'][:2]):
            t=place(D+n+'.png',*K['top'][2:],box,q);k=(v>-470)&(v<-430);t*=blur(np.repeat((i[k].mean(0)/t[k].mean(0))[None],9,0),25)[4:5].clip(.7,1.4);i[:]=i*(1-g)+t*g
        # And behind him the empty room comes in, from the wide painting of the same place.
        far=cv2.dilate(him,disc(round(9*q)));g=blur(far.astype(np.float32),1.5*q)*smooth(600,560,v)[:,None];ring=(far>0)&(cv2.dilate(him,disc(round(4*q)))==0)&(v[:,None]<560)&(v[:,None]>150)
        for i,n in zip((a,b),kinds['wide']['room'][:2]):t=place(D+n+'.png',*kinds['wide']['room'][2:],box,q);i[:]=i*(1-g[...,None])+t*g[...,None];print('behind him, tone',(i[ring].mean(0)/t[ring].mean(0)).round(2))
    # The things on the desk: the model says about where, the paint says exactly.
    _,m=bake(kind+'/bounce-things');m=cv2.resize(m,(a.shape[1],a.shape[0]));bars=frame(box,q)*(m>.5);m=((m>.5)&(cv2.dilate(him,disc(3))==0)&(frame(box,q)==0)&(fill(model.panes(),box,q)==0)).astype(np.uint8)
    # The lever over the wood is not looked for: its own edge is known.
    new,rod=lever(a,box,q);m[(cv2.dilate(rod,disc(round(2*q)))>.02)&(v[:,None]<np.interp(u,(140,160,170,180,187,192),(408,411,413.5,417,421.5,427))[None])]=0
    m[fill(gap,box,q)>0]=0;things=cut(a,m,round(5*r),round(7*r),500)
    # Through the lamp's arms one sees the wall. And its head is where the paint has it.
    things[(a[...,0]-a[...,2]>.07)&(a.mean(2)>.36)&(u[None]<215)&(v[:,None]<380)]=0;things[fill(head,box,q)>0]=1;things[fill(gap,box,q)>0]=0;things[cv2.dilate(him,disc(1))>0]=0;things=np.maximum(things*(u[None]<700),bars)
    a,b=new,lever(b,box,q)[0];things=np.maximum(things,(rod>.5).astype(np.uint8));both=np.maximum(things.astype(np.float32),soft)
    # No old shadow stays on the back wall: its tone is a smooth one, and only the grain is the paint's.
    edge=np.interp(u,*zip(*room['back']));end=room['back'][-1][0]-7;wall=((v[:,None]<edge[None]-7)&(u[None]<end)).astype(np.float32)
    free=wall*(1-cv2.dilate((both>.02).astype(np.float32),disc(6)));x,y=np.meshgrid(u/500,v/500);T=np.stack([x*0+1,x,y,x*x,x*y,y*y],-1)
    pick=np.argwhere(free>0)[::97];pick=pick[~((u[pick[:,1]]>40)&(u[pick[:,1]]<240)&(v[pick[:,0]]>90))]
    fit=T@np.linalg.lstsq(T[pick[:,0],pick[:,1]],a[pick[:,0],pick[:,1]],rcond=None)[0];mean=(blur(a*free[...,None],7)+1e-4)/(blur(free,7)[...,None]+1e-4)
    g=blur(free,1.5)[...,None]*free[...,None];a=a*(1-g)+(a*(fit/np.maximum(mean,.05)).clip(.6,1.6)).clip(0,1)*g
    # The sunny wall of the painting has a grain of its own. It gets the quiet one of the other.
    even=(blur(b*free[...,None],9)+1e-4)/(blur(a*free[...,None],9)+1e-4);g=blur(free,2)[...,None];b=b*(1-g)+a*even.clip(.5,4)*g
    # The monitor's glass mirrors the window, on the side where it stands: turned as in the closing's room. Upright it is
    # the glass of the wide painting too, as in those two paintings the sun and the blue hour mirror different things.
    if kind=='tall':
        to=cv2.getPerspectiveTransform((CORNERS-np.float32(box[:2]))*q,np.float32([[-1,-1],[1,-1],[1,1],[-1,1]]))
        g=cv2.perspectiveTransform(np.dstack(np.meshgrid(np.arange(a.shape[1]),np.arange(a.shape[0]))).astype(np.float32),to)
        g=smooth(.985,.96,(np.abs(g)**FULL).sum(2)**(1/FULL))[...,None]
        a,b=[i*(1-g)+place(D+n+'.png',*kinds['wide']['room'][2:],box,q)*g for i,n in zip((a,b),kinds['wide']['room'])]
    a,b=[i-i.clip(0,1)+mirrored((i*255).astype(np.float32),box[2],*box[:2])/255 for i in(a,b)]
    # Same drawing, but a hair's breadth of difference: compare soft copies.
    s=1.7*q/1.8;ratio=small((blur(a,s)+.02)/(blur(b,s)+.02),1/q)
    print(kind,'ratio',np.percentile(ratio,[0,50,99.9]).round(2));save(kind,b,86);save(kind+'-blue',ratio/2,88)
    # He, on his own. Beyond his outline its ink goes on, so that nothing of the old wall comes along.
    H=K['him_box'];j,i=[slice(round((H[n]-box[n])*q),round((H[n]-box[n])*q)+round(H[n+2]*q)) for n in(1,0)]
    m=him[j,i];sure=cv2.erode(m,disc(max(1,round(1.1*q))));near=nearest(sure>0);away=cv2.distanceTransform(1-m,cv2.DIST_L2,5)
    ink=[np.where((sure>0)[...,None],k[j,i],k[j,i].reshape(-1,3)[near]*np.exp(-np.maximum(0,away-6)/8)[...,None]) for k in(d,c)]
    shape=blur(m.astype(np.float32),.8);shape=smooth(.28,.92,shape)
    # The sun stands behind him, up there to the right. Fur that stands against it glows.
    sky=-model.towards(*model.sun(.8,kind=='tall'));sun_at=model.seen(model.eye+sky);print('the sun is seen at',sun_at.round())
    U,V=np.meshgrid(u[i],v[j]);wide=blur(m.astype(np.float32),2.2*q);gx,gy=cv2.Sobel(wide,cv2.CV_32F,1,0),cv2.Sobel(wide,cv2.CV_32F,0,1);n=np.hypot(gx,gy)+1e-6
    tx,ty=sun_at[0]-U,sun_at[1]-V;t=np.hypot(tx,ty);face=-(gx*tx+gy*ty)/n/t;deep=cv2.distanceTransform(cv2.copyMakeBorder(m,0,0,0,99,cv2.BORDER_REPLICATE),cv2.DIST_L2,5)[:,:-99]/q
    lit=np.max([bake(kind+'/things-%02d'%k)[0]*(bake(kind+'/things-%02d'%k)[1]>.5) for k in(4,6,8)],0);lk=lit.shape[1]/K['light'][2]
    lit=cv2.warpAffine(blur(cv2.dilate(lit,disc(round(5*lk))),4*lk),np.float32([[q/lk,0,(K['light'][0]-H[0])*q],[0,q/lk,(K['light'][1]-H[1])*q]]),(m.shape[1],m.shape[0]))
    rim=smooth(.02,.75,blur(face,1.2*q))*np.exp(-(deep/5.5)**1.4)*(m>0)*smooth(.01,.16,lit)
    grey=lambda z:np.repeat(z[...,None],3,2)
    save(kind+'-him',np.vstack([np.hstack(ink),np.hstack([grey(shape),grey(blur(rim,.7))])]),88)
    # The light. Red, green and blue are three places of the sun that follow each other.
    X2,Y2,W2,H2=K['light']
    # Where their ink ends, the light of the things has ended already.
    M=cv2.warpAffine(blur(cv2.erode(both,disc(round(1.6*q))),.6*q),np.float32([[1,0,(X-X2)*q],[0,1,(Y-Y2)*q]]),(round(W2*q),round(H2*q)),borderMode=cv2.BORDER_REPLICATE)
    all9=[join(kind+'/%s-'+'%02d'%i,M) for i in range(9)]
    # Under his arm one crumb of sun reaches the edge of the desk. It looks like a stain.
    for l in all9:h,w=l.shape[:2];y0,y1,x0_,x1=dict(wide=(.816,.873,.593,.650),tall=(.705,.756,.540,.610))[kind];l[int(y0*h):int(y1*h),int(x0_*w):int(x1*w)]=0
    # On white paper the steps of so small a picture show, where a shadow's edge lies nearly level.
    p=room['pad'][kind];(w,h),near=p['size'],np.float32(p['corners']);to=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),near)
    paper=cv2.perspectiveTransform(np.float32([[[-w-20,-20],[w+20,-20],[w+20,h+20],[-w-20,h+20]]]),to)[0];l0=all9[0].shape;g=np.zeros(l0[:2],np.uint8)
    cv2.fillPoly(g,[np.round((paper-[X2,Y2])*l0[1]/W2).astype(int)],1);g=blur(g.astype(np.float32),2);all9=[l*(1-g)+blur(l,1.1)*g for l in all9]
    for k in range(3):
        t=np.dstack([all9[k*3+n] for n in(2,1,0)]);save(kind+'-light-%d'%k,np.sqrt(t),90)
    # Red: the warm light that comes back. Green: the blue of the window.
    direct=join(kind+'/direct-%s',both);warm=(join(kind+'/bounce-%s',both)-direct).clip(0,1)
    e=cv2.dilate((np.abs(cv2.Laplacian(direct,cv2.CV_32F))>.02).astype(np.uint8),disc(2))*(direct>.004)
    bad=((e>0)|(warm>.16)).astype(np.uint8);warm=cv2.inpaint((np.sqrt(warm.clip(0,.16)/.16)*255).astype(np.uint8),bad,4,cv2.INPAINT_TELEA).astype(np.float32)/255
    sky=np.sqrt((join(kind+'/sky-%s',both)/.75).clip(0,1))
    save(kind+'-fill',np.dstack([warm*0,blur(sky,1.6),blur(warm,5)]),95)
    print(' warm',np.percentile(warm,[5,50,95]).round(2),'sky',np.percentile(sky,[5,50,95]).round(2))
    look=a.copy();look[both<.5]=look[both<.5]*.35+np.array([.25,.6,.25])*.65
    cv2.imwrite(C+kind+'-mask.jpg',small(look*255,.6));cv2.imwrite(C+kind+'-shade.jpg',small(a*255,.6));cv2.imwrite(C+kind+'-sun.jpg',small(b*255,.6))
    cv2.imwrite(C+kind+'-him.jpg',small(np.hstack([ink[1]*shape[...,None]+(1-shape[...,None])*np.float32([.5,.8,1]),grey(rim)])*255,.7))
    cv2.imwrite(C+kind+'-light.jpg',np.hstack([cv2.resize(l*255,(W2//2,H2//2),interpolation=cv2.INTER_AREA) for l in(all9[0],all9[8])]));cv2.imwrite(C+kind+'-fill.jpg',np.hstack([warm,sky])*255)
# The view from the window once more, small, for the circle on the old monitor: the
# blue hour, with more of the sky's height in it.
t=place(D+'room-shade.png',-760,-350,2320,(936,120,166,166),3.1);y=np.linspace(0,1,len(t))
save('town',t*np.stack([np.interp(y,(0,.2,.42,.6),k) for k in((1.12,1.,.95,1.),(.70,.80,.90,1.),(.50,.78,.98,1.))],-1)[:,None],88)
