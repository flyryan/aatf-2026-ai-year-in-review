"""How the third dot runs out as ink: when each point of the paper is reached, and how much stays there.
   python art/ending/open/ink.py [preview folder]     (needs numpy, scipy, scikit-image, opencv, pillow)
Ink goes fast along a fibre and slowly from one to the next. So this is a race over the very fibres that
src/ending/open/fibres.ts draws, plus thousands of finer ones that nobody sees until they are red.
Writes public/ending/open/{wide,tall}-ink.webp, above when (black is first), below how much, and
src/ending/open/ink.json with the vein that becomes the line. Lengths in radii of the dot, y down."""
import sys,json,numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric,route_through_array
shape=json.load(open('src/ending/open/shape.json'));P='public/ending/open/';show=sys.argv[1] if sys.argv[1:] else None
# What the picture covers, seen from the middle of the dot, and its grain.
box=(-2.9,-2.7,6.7,2.7);q=124
first,last=.55,4.6          # seconds of the station: black and white in the upper half
fract=lambda v:v-np.floor(v)
mixing=lambda a,b,k:a+(b-a)*k
def hash1(x,y):
    x=fract(x*.1031);y=fract(y*.1030);d=x*(y+33.33)+y*(x+33.33);x=x+d;y=y+d
    return fract((x+y)*x)
def noise1(x,y):
    i,j=np.floor(x),np.floor(y);f,g=x-i,y-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
    return mixing(mixing(hash1(i,j),hash1(i+1,j),f),mixing(hash1(i,j+1),hash1(i+1,j+1),f),g)
smooth=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
def threads(x,y,a,wide,n):
    s,c=np.sin(a),np.cos(a);x,y=c*x-s*y,s*x+c*y
    y=y+1.6*np.sin(x*.16+n)+.9*(noise1(x*.23+n,y*.23+n)-.5)*4
    r=1-np.abs(2*noise1(x*.085+n*3.1,y*wide+n)-1)
    return r**14*smooth(.35,.7,noise1(x*.06+n*7,y*.33+n*7))
seen=lambda x,y:threads(x,y,.3,1.1,1)+.9*threads(x,y,1.35,1.3,5)+.8*threads(x,y,2.4,1.2,11)+.6*threads(x,y,-.35,1.9,17)

tips=json.load(open('src/ending/open/tip.json'))
# Where the line rests for a moment and the ink gathers.
pools=dict(wide=[4.55,8.85,18.0],tall=[3.65,8.0,15.1])
def ahead(name,t):
    k=tips[name];n=len(k)-1
    if t<=k[0][0]:return 0
    if t>=k[n][0]:return k[n][1]
    i=0
    while k[i+1][0]<t:i+=1
    h=k[i+1][0]-k[i][0];x=(t-k[i][0])/h
    slope=lambda j:0 if j<=0 else (k[n][1]-k[n-1][1])/(k[n][0]-k[n-1][0]) if j>=n else (k[j+1][1]-k[j-1][1])/(k[j+1][0]-k[j-1][0])
    return k[i][1]*(1+2*x)*(1-x)**2+k[i+1][1]*x*x*(3-2*x)+h*x*(1-x)*(slope(i)*(1-x)-slope(i+1)*x)
def run(name):
    s=shape[name];r=s['r'];cx,cy=s['dots'][2];far=(s['size'][0]-3-cx)/r
    x0,y0,x1,y1=box;W,H=round((x1-x0)*q),round((y1-y0)*q);rng=np.random.default_rng(5 if name=='wide' else 8)
    X,Y=np.meshgrid(x0+(np.arange(W)+.5)/q,y0+(np.arange(H)+.5)/q);R=np.hypot(X,Y);A=np.arctan2(Y,X)
    px,py=cx+X*r,cy+Y*r;at=lambda x,y:(int(np.clip((y-y0)*q,0,H-1)),int(np.clip((x-x0)*q,0,W-1)))
    ridge=np.clip(seen(px,py),0,1)
    # The fine felt: short bent hairs, mostly in the directions of the ones that show.
    felt=np.zeros((H,W),np.float32)
    for i in range(5200):
        x,y=rng.uniform(x0,x1),rng.uniform(y0,y1);a=rng.uniform(0,6.283);l=rng.uniform(.3,1.9);bend=rng.normal(0,.9);n=14;pts=[]
        for k in range(n):pts.append((x,y));x+=l/n*np.cos(a);y+=l/n*np.sin(a);a+=bend/n+rng.normal(0,.05)
        layer=np.array([((u-x0)*q*16,(v-y0)*q*16) for u,v in pts],np.int32);cv2.polylines(felt,[layer],False,float(rng.uniform(.35,1)),1 if rng.random()<.8 else 2,cv2.LINE_AA,4)
    felt=np.clip(cv2.GaussianBlur(felt,(0,0),.6),0,1)
    cloud=nd.gaussian_filter(rng.normal(size=(H,W)),.32*q);cloud/=cloud.std();fine=nd.gaussian_filter(rng.normal(size=(H,W)),.045*q);fine/=fine.std()
    speed=.055*np.exp(.38*cloud+.25*fine)+.95*felt**1.4+1.5*ridge**1.2
    slow=1/speed
    # Ways the ink may take: along fibres, outward, no two alike.
    path=lambda a,b,grip=.055:np.array(route_through_array(slow**1.0+grip*8,at(*a),at(*b),fully_connected=True,geometric=True)[0],float)
    metre=lambda p:np.column_stack([x0+(p[:,1]+.5)/q,y0+(p[:,0]+.5)/q])
    def even(p,step,blur):
        p=np.column_stack([nd.gaussian_filter1d(p[:,i],blur*q,mode='nearest') for i in(0,1)]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=max(2,round(d[-1]/step))
        return np.column_stack([np.interp(np.linspace(0,d[-1],n),d,p[:,i]) for i in(0,1)])
    # The one that finds its way: past these places, but always along what lies there.
    marks=[(.8,.10),(1.9,.42),(3.0,.08),(4.3,-.46),(5.5,-.10),(x1-.05,.26)] if name=='wide' else [(.8,-.08),(1.8,-.40),(2.9,.04),(4.2,.44),(5.4,.08),(x1-.05,-.24)]
    main=even(metre(np.vstack([path(a,b) for a,b in zip(marks,marks[1:])])),.02,.34)
    main=main[np.maximum.accumulate(main[:,0])<=main[:,0]+1e-9]
    # When its tip is where: the same curve as tip() in src/ending/open/index.ts.
    ts=np.linspace(1.5,3.7,4000);tip=lambda x:np.interp(x,np.array([ahead(name,t) for t in ts]),ts)
    # Hairs: fine, short, in clusters. A few go further and fork.
    veins=[]
    ray=lambda k,a:(k*np.cos(a),k*np.sin(a))
    def hair(p0,a,l,wide,t0,pace,fork):
        v=even(metre(path(p0,(p0[0]+l*np.cos(a),p0[1]+l*np.sin(a)),.02)),.015,.022);veins.append((v,t0,l,wide,pace))
        for _ in range(fork):
            j=int(len(v)*rng.uniform(.25,.7));b=a+rng.choice([-1,1])*rng.uniform(.3,.7);k=l*rng.uniform(.3,.6);e=v[j]+[k*np.cos(b),k*np.sin(b)]
            veins.append((even(metre(path(tuple(v[j]),tuple(e),.02)),.015,.022),t0+(.16+.7*l)*(j/len(v))**1.5*pace,k,wide*.7,pace))
    many=lambda a:.15+.60*smooth(-.3,.9,np.sin(2*a+turn[0])*.6+np.sin(5*a+turn[1])*.5)
    turn=rng.uniform(0,6.28,6)
    for i in range(95):
        a=rng.uniform(-np.pi,np.pi)
        if rng.random()>many(a):continue
        l=.12+1.25*rng.random()**2.6
        hair(ray(.92,a),a+rng.normal(0,.13),l,rng.uniform(.003,.007)+.005*l,.7*rng.random()**1.5,1,int(rng.random()<.25+.5*(l>.6)))
    # The one that goes on tries this way and that before it is through.
    for x,side,l in[(1.4,1,1.05),(1.8,-1,.95),(2.3,1,.85),(2.8,-1,1.0),(3.5,1,.70),(4.2,-1,.75),(5.1,1,.45)]:
        j=int(np.argmin(np.abs(main[:,0]-x)));hair(tuple(main[j]),side*rng.uniform(.38,.75),l*rng.uniform(.85,1.2),.009+.009*l,float(tip(x))-1.18+.03,.8,1+(l>.6))
    # From the dot: a race through the felt, slower and slower, as a strip of paper
    # drinks. No two sides drink alike, and most goes where the line will leave.
    edge=.97*(1+.055*np.sin(3*A+6.7)+.04*np.sin(5*A+15.4)+.02*np.sin(11*A+33.5))
    race=lambda mask:MCP_Geometric(slow,fully_connected=True).find_costs(np.argwhere(mask))[0]/q
    out=race(np.abs(R-edge)<.7/q);out[R<edge]=0
    easy=1+.30*np.sin(2*A+turn[2])+.24*np.sin(3*A+turn[3])+.14*np.sin(7*A+turn[4])-.20*np.exp(-(A/.50)**2)
    when=1.05+3.3*(easy.clip(.35,1.7)*(.50*np.maximum(0,R-edge)+.78*out))**1.4+.03*fine.clip(-1,1)*np.minimum(1,out)
    def along(p,t,wide,pace,drinks=True,share=None):
        m=np.zeros((H,W),bool);ij=np.array([at(*v) for v in p]);m[ij[:,0],ij[:,1]]=True
        near=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);T=np.zeros((H,W));T[ij[:,0],ij[:,1]]=t
        d=np.hypot(near[0]-np.arange(H)[:,None],near[1]-np.arange(W)[None])/q
        w=np.zeros((H,W));w[ij[:,0],ij[:,1]]=wide;w=w[near[0],near[1]]
        side=1.15*race(m) if drinks else 2*d*(1+.5*fine.clip(-1,1))
        return T[near[0],near[1]]+pace*(np.maximum(0,side+3.2*np.maximum(0,d-w)))**1.9,np.clip(1-d/np.maximum(w,.01),0,1),(lambda k:(k.__setitem__((ij[:,0],ij[:,1]),share),k[near[0],near[1]])[1])(np.zeros((H,W))) if share is not None else None
    thick=np.zeros((H,W))
    rests=pools[name]
    neck=.050+.40*np.exp(-np.maximum(0,main[:,0]-.8)*1.7)+.115*np.exp(-((main[:,0]-rests[0])/.17)**2)+.016*np.sin(main[:,0]*4.3)+.012*np.sin(main[:,0]*9.7+1)
    a,b,_=along(main,tip(main[:,0]),neck*.62,2.6);when=np.minimum(when,a);thick=np.maximum(thick,b)
    # A hair gives its ink away as it goes, so it fades out into the paper.
    early=np.full((H,W),99.);faint=np.zeros((H,W))
    for v,t0,l,wide,pace in veins:
        k=np.linspace(0,1,len(v));a,b,far1=along(v,1.18+t0+(.16+.7*l)*k**1.5*pace,wide*(1-k)**.6+.003,60+50*rng.random(),False,k);first1=a<early;early[first1]=a[first1];faint[first1]=((.04+.46*(1-far1)**1.2)*(.35+.65*b))[first1]
    when[R<edge]=np.minimum(when,.60+.46*(R/edge)**2+.02*cloud.clip(-1,1))[R<edge]
    when=np.minimum(when,99)
    # How much stays: a pool in the middle, less the later it came, and the fibres hold more than what lies between.
    late=np.clip((when-1.15)/(last-1.15),0,1)
    much=(.84-.64*late**.72)*(1+.16*ridge+.22*(felt-.35)+.05*cloud)
    k=smooth(1.6,.3,R);much=much*(1-k)+(.90+.07*cloud+.05*felt)*k;much=nd.gaussian_filter(much,.8)
    pool=np.exp(-np.maximum(0,out)*.9);much=np.clip(np.maximum(much,.80*thick**.5*(when<last))+.05*pool,0,1)
    soaked=smooth(last-.3,last-1.9,when);hair=early<when;much=np.where(hair,np.maximum(faint*(1-soaked),much*soaked),much);when=np.minimum(when,early)
    a=np.clip((when-first)/(last-first),0,1);a=nd.gaussian_filter(a,.7)
    im=(np.vstack([a,much])*255+.5).astype(np.uint8)
    Image.fromarray(im).save(P+name+'-ink.webp',quality=90,method=6)
    # The rest of the way: on over the paper in long bends, and level at its edge, where the hall's line takes over.
    n=np.arange(0,far+.01,.1);ph=rng.uniform(0,6.28,4);e=main[-1]
    free=1.05*np.sin(n*.31+ph[0])+.34*np.sin(n*.83+ph[1])+.045*np.sin(n*1.9+ph[2])
    k=smooth(box[2]-.2,box[2]+3.2,n);y=np.interp(n,main[:,0],main[:,1]);y=y*(1-k)+free*k*(1-smooth(far-7,far-.3,n));y=np.where(n<.8,main[0,1]*(n/.8)**1.5,y)
    return dict(box=list(box),span=[first,last],step=.1,pools=pools[name][1:],y=[round(float(v),3) for v in y]),im,(when,much,ridge,felt,thick)
out={}
for name in('wide','tall'):
    out[name],im,extra=run(name)
    if show:
        when,much,ridge,felt,thick=extra;rows=[]
        for t in(.7,1.0,1.3,1.6,1.9,2.2,2.5,2.9,3.4,4.4):
            on=np.clip((t-when)/.03+.5,0,1)*much;paper=np.array([228,214,190])*(1-.10*ridge[...,None]);c=paper*np.exp(-on[...,None]*np.array([.24,2.05,1.72]));f=c.astype(np.uint8)
            cv2.putText(f,str(t),(12,46),0,1.4,(20,20,20),2);rows.append(cv2.resize(f,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
        n=2;Image.fromarray(np.vstack([np.hstack(rows[i:i+n]) for i in range(0,len(rows),n)])).save(show+'/'+name+'.jpg',quality=90)
json.dump(out,open('src/ending/open/ink.json','w'),separators=(',',':'))
