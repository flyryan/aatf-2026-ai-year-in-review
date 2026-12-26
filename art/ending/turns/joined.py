"""joined.py: how a recorded stretch begins and ends. The movement was painted 3.4 % smaller than the still paintings of the keyboard (k-tap, k-keys) lie in the room
(layout.json); without this he would jump by up to 33 units of the room there.
fit(r) moves the nets of one recording. From 0 to 5.0 he sits at the keyboard as k-tap was painted, only the arm with the pencil taps (`begin`, `taps`); from there
he goes over until 5.54, before his paw lies on the desk's edge, into the movement. After the key at 40.0 the same the other way round, until k-keys at 41.0.
A part's net has the same corners in both drawings of a pair, so what is worked out for a corner once holds for it in all pictures. pack.py calls it."""
import json,math,numpy as np
from twin import here,KEYS
L=json.load(open(here+'/../landing/layout.json'))['figure'];Q=np.array(L['k-keys']['square'][:2]);SIZE=L['k-keys']['square'][2]
WOOD=json.load(open(here+'/../landing/cues.json'))['wood']
START,END=(5.,5.54),(40.10,41-1/60)
def step(a,b,x):u=np.clip((x-a)/(b-a),0,1);return u*u*(3-2*u)
def soft(a,b,t):u=min(1.,max(0.,(t-a)/(b-a)));return u*u*u*(u*(6*u-15)+10)
def tapping(t):
    """hand.ts: how high the pencil is off the wood. Its beats are WOOD; before the first one he holds it up and waits."""
    if t<WOOD[0]:return max(0.,.55*(1-step(WOOD[0]-.13,WOOD[0],t))+.03*math.sin(t*2)*(1-step(WOOD[0]-.13,WOOD[0],t)))
    if t>=WOOD[-1]:return 0.
    i,v=beat(t);s=math.sin(31.753*i*3.3+19.413)*45627.455
    return (.62+.3*(s-math.floor(s)))*4*v*(1-v)
def beat(t):i=max(k for k,x in enumerate(WOOD) if x<=t+1e-9);return i,min(1,max(0,(t-WOOD[i])/(WOOD[i+1]-WOOD[i])))**.82
ELBOW,WRIST,KNUCKLE=[np.array(p)/2048 for p in((705,1095),(452,1012),(350,955))]      # points.json of k-over
def round_(v,p,a):d=v-p;m,k=np.sin(a),np.cos(a);return p+np.stack([k*d[...,0]-m*d[...,1],m*d[...,0]+k*d[...,1]],-1)
def taps(v,n,t):
    """The arm with the pencil, v in the square: it turns round the elbow, .20 at the most, so that the point goes as high as hand.ts says. The wrist follows a little
    behind: on the way up the paw still hangs, on the way down it is still raised, and on the beat it is straight. Nothing else of him goes along."""
    if n not in('arm-near','fingers','pencil') or not 0<=t<WOOD[-1]:return v
    k,h=1. if t<WOOD[0] else 4*beat(t)[1]*(1-beat(t)[1])*(1-2*beat(t)[1]),n!='arm-near';e=WRIST-ELBOW;g=KNUCKLE-WRIST
    late=-.16*k if t>=WOOD[0] else .05*math.sin(math.pi*min(1.,max(0.,(t-WOOD[0]+.13)/.13)))
    s=((v-ELBOW)@e)/(e@e);w=((v-WRIST)@g)/(g@g)
    return round_(round_(v,WRIST,late*(1. if h else step(-.45,.55,w))),ELBOW,.20*tapping(t)*(1. if h else step(.05,.75,s)))
def lives(v,n,t,seat):
    """Before he moves (seat.ts had this until the still painting went): he breathes, his head and his tail are never quite still. His paws are: the right one rests on the keys."""
    on=1-step(4.2,5.,t)
    if on<=0 or n in('stool','fingers','pencil'):return v
    q=v.copy()
    if n=='tail':d=q-[.585,.64];a=.75*(.022*math.sin(t*1.1)+.008*math.sin(t*2.7))*on*step(0,.33,np.linalg.norm(d,axis=-1));q=round_(q,np.array([.585,.64]),a)
    if n not in('tail','arm-near','arm-far'):e=np.array([.40,.13])-[.47,.39];d=q-[.47,.39];s=(d@e)/(e@e);far=np.linalg.norm(d-e*np.clip(s,0,1)[...,None],axis=-1)/.24;q=round_(q,np.array([.47,.39]),.006*math.sin(t*1.3)*on*step(0,.7,s)*(1-step(.72,1,far)))
    g=.0045*math.sin(t*1.75)*on;d=q-seat;up=np.maximum(0,-d[...,1]-70/SIZE);e=WRIST-ELBOW
    go=1-step(0,.5,((v-ELBOW)@e)/(e@e)) if n=='arm-near' else step(.34,.46,v[...,0]) if n=='arm-far' else 1.
    return q+np.stack([d[...,0]*(1/(1+g*.55*step(0,160/SIZE,up))-1),-g*up],-1)*np.asarray(go)[...,None]
def part(r,f,e):
    n=r['paints'][e['paint']]['name']
    if n=='?':      # a mask, or a paint that isn't on file: it belongs to the part on the same net, or to the one it cuts
        name=lambda o:r['paints'][o['paint']]['name'];O=[o for o in f['calls'] if 'net' in o and name(o)!='?'];n=next((name(o) for o in O if o['net']==e['net']),None) or next((name(o) for o in O if e.get('clip') and o.get('cut')==e['clip']),None)
        if n is None:return '',''
    return (n.split(':')[-1].split('/')+['']*2)[:2]
def still(r,f):
    """For every part of this picture: where the still painting has its corners, and how far that is from here (units of the room)."""
    x,y,s,_=f['seat'];out={};rest={}
    for e in f['calls']:
        if 'pos' not in e or r['paints'][e['paint']]['name']=='?':continue
        d,n=part(r,f,e);u=r['nets'][e['net']].astype(float);now=e['pos'].astype(float)*s+[x,y]
        if d in('k-tap','k-over','k-keys') or n=='stool':v=(u+.5)*SIZE/2048+Q;out[n]=(v,v-now)
        else:rest[n]=now
    for n,now in rest.items():      # painted from another drawing: it goes along with the thigh
        assert n=='leg-far',n
        v,d=out['leg-near'];a=(v-d).reshape(-1,2);A=np.linalg.lstsq(np.c_[a,np.ones(len(a))],v.reshape(-1,2),rcond=None)[0];z=now@A[:2]+A[2];out[n]=(z,z-now)
    return out
def edge(u,V,by):
    """One more column of corners beside the net's first one (the tail's outer side comes last, so it is handed over mirrored), `by` pixels of the drawing further out; V: the same net where it lies in each picture."""
    n=len(u);a,b=np.maximum(0,np.arange(n)-3),np.minimum(n-1,np.arange(n)+3);z=lambda v:v.astype(float)@[1,1j];along=lambda v:z(v)[b,0]-z(v)[a,0]
    t=along(u);out=t/np.maximum(abs(t),1e-6)*1j;c=z(u)[:,0]-z(u)[:,3];out*=np.sign((out*c.conj()).real.sum())*by      # square to the edge, away from the net
    g=np.exp(-((np.arange(n)[:,None]-np.arange(n))/6.)**2/2);wide=lambda v:abs(z(v)[:,0]-z(v)[:,8])
    def turn(v):w=g@(along(v)*t.conj());return w/abs(w)*(g@wide(v))/(g@wide(u))      # how the edge is turned there, and how the tail is scaled across
    def f(v):q=z(v)[:,0]+out*turn(v);return np.concatenate([np.stack([q.real,q.imag],-1)[:,None],v],1).astype(np.float32)
    return f(u),[f(v) for v in V]
def tail(r):
    """Up to 6.0 the net left out the outline along the tail's end, and in the hook, past row 102, its inner side was folded over and laid a second scrap of outline under
    the tail; those cells are now shut. And from 6.0 on, in the fastest of the swing, it is the tail of the drawing before the page;
    the brown underside of 6.15 changed into the white stripe at 6.4, when only the still tip was in the picture. Both have the same net."""
    E=[(f['t'],e) for f in r['frames'] for e in f['calls'] if 'pos' in e and part(r,f,e)[1]=='tail' and f['t']<8];old=[e for t,e in E if part(r,None,e)[0]=='k-tap']
    if not old:return
    h=old[0]['net'];assert all(e['net']==h for e in old);u=r['nets'][h];n=len(u);by=1+44*step(.72,.86,np.arange(n)/(n-1));w,V=edge(u[:,::-1],[e['pos'][:,::-1] for e in old],by);w,V=w[:,::-1],[v[:,::-1].copy() for v in V];r['nets'][h+' wider']=w
    for v in V:v[103:,0]=v[103:,1]
    for e,v in zip(old,V):e['net']=h+' wider';e['pos']=v
    new=next(e for t,e in E if part(r,None,e)[0]=='sit-page');assert not {'gain','cut','clip'}&set(new)
    for t,e in E:
        if part(r,None,e)[0]=='6.15':assert e['pos'].shape==new['pos'].shape;e['paint'],e['net']=new['paint'],new['net']
def neck(r):
    """Coming round (38.97 to 39.13), for the eye that stops the film there. The knot vanished in one picture at 39.0833, because from there on it lay under shoulder and chest:
    for two more pictures it lies over them and only under neck, cheek and scarf, so it slips behind him. His throat's patch was twisted, because the head leads: now it stands straight
    between chin and scarf, its outline on the neck's far edge. And the light corner on the shoulder under the knot gets the dark fur that grows there."""
    for f in r['frames']:
        t,F=f['t'],f['calls']
        if not 38.97<t<39.13:continue
        n=[part(r,f,e)[1] if 'pos' in e else '' for e in F];size=[e['pos'].shape[:2] if 'pos' in e and r['paints'][e['paint']]['name']=='?' else 0 for e in F]
        throat=F[size.index((9,2))]
        if t<39.06:
            k=F[n.index('knot')]['pos'].reshape(-1,2).mean(0)+[25-32*step(38.99,39.03,t),62];e=dict(F[size.index((7,7))]);u=np.linspace(-1,1,7);e['pos']=np.stack([k[0]+80*np.tile(u,(7,1)),k[1]+72*np.tile(u[:,None],(1,7))],-1).astype(np.float32);F.insert(n.index('scarf'),e)
        elif t<39.11 and n.index('knot')<n.index('trunk'):
            K=[F[j] for j in sorted(n.index(v) for v in('end-upper','end-side','knot'))]
            for e in K:e['pos']=e['pos']+np.float32([-26 if t<39.09 else 2,0])
            a=n.index('trunk');F[:]=[e for e in F[:a] if not any(e is q for q in K)]+[F[a]]+K+F[a+1:]
        dark=[e for e in F if 'pos' in e and e['pos'].shape[:2]==(7,7) and r['paints'][e['paint']]['name']=='?']      # the dark side of his neck: the farther spot goes before the light throat comes round
        if len(dark)>1 and t<39.08:dark[1]['share']=float(dark[1].get('share',1.)*(1-step(38.985,39.035,t)))
        F[:]=[e for e in F if e is not throat]
def whole(r):
    """What the still paintings show and the movement's own way of painting leaves out."""
    for f in r['frames']:
        t,C=f['t'],f['calls'];N=[part(r,f,e) if 'pos' in e else ('','') for e in C]
        if t<5.27:
            for e,(d,n) in zip(C,N):
                if d=='k-tap' and n=='muzzle' or d=='k-over' and n=='arm-far':e.pop('cut',None)      # the nose's outline reaches over the head, the finger behind the others is only in this drawing; his paw is quick when it goes
            f['calls']=[e for e in C if not e.get('clip') or any(abs(o.get('cut') or 0)==e['clip'] for o in C)]
        if t>39.4:
            i,j=[next((k for k,(d,n) in enumerate(N) if n==m),None) for m in('mane','ear-far')]
            if i is not None and j is not None and i<j:C.insert(i,C.pop(j))      # the far ear stands behind the white stripe
def fit(r):
    F=r['frames'];tail(r);neck(r);whole(r)
    for a,b,first in((*START,True),(*END,False)):
        k=[f for f in F if abs(f['t']-(a if first else b))<1e-3]
        if not k:continue
        S=still(r,k[0]);most=0
        for f in F:
            w=1-soft(a,b,f['t']) if first else soft(a,b,f['t']);t=f['t']
            if w<=0 or (first and t>b) or (not first and t<a):continue
            s=f['seat'][2]
            for e in f['calls']:
                if 'pos' not in e:continue
                n=part(r,f,e)[1]
                if not n:go=w*S['arm-far'][1].mean((0,1));assert np.abs(go).max()<.3,(t,go);e['pos']=(e['pos']+go/s).astype(np.float32);continue      # the paw's shadow on the edge, when all is nearly over
                v,d=S[n];assert v.shape==e['pos'].shape,(t,part(r,f,e));go=w*d+(taps((v-Q)/SIZE,n,t)*SIZE+Q-v if first else 0.);e['pos']=(e['pos']+go/s).astype(np.float32);most=max(most,np.abs(go).max())
        print('%s %s: joined to the still painting at %.4f, by up to %.1f units'%(r['shape'],r['light'],k[0]['t'],most))
        if first:begin(r,k[0],S)
    return r
def begin(r,f0,S):
    """From 0 to 5.0 he sits at the keyboard with the pencil: the picture of 5.0, sixty a second, in which only the arm with the pencil taps."""
    (x,y,s,_)=f0['seat'];seat=(np.array([x,y])-Q)/SIZE;out=[];r['paints'].setdefault(*rest_shadow(r));shoulder(r);crook(r);unfold(r);spots=seams(r)
    for i in range(300):
        t=i/60;u=max(t,1.4);C=[]      # he comes into the picture at 1.5
        for e in f0['calls']:
            n=part(r,f0,e)[1];v=(S[n][0]-Q)/SIZE if n in S else (r['nets'][e['net']]+.5)/2048;n='arm-near' if n=='crook' else n;v=taps(lives(v,n,u,seat),n,u);C.append(dict(e,pos=((v*SIZE+Q-[x,y])/s).astype(np.float32)))
        w=float(1-step(4.85,4.98,t))
        for k,v in spots if w>0 else []:C.append(dict(paint=k,net=k,pos=((lives(v,'seam',u,seat)*SIZE+Q-[x,y])/s).astype(np.float32),share=w))
        out.append(dict(f0,t=t,calls=C))
    r['frames'][:0]=out
    for f in r['frames']:      # his right paw's own shadow on the keys, until it goes
        w=1-step(5.03,5.17,f['t'])
        if w>0:u=np.linspace(-1,1,9);C,A=REST;v=C+u[None,:,None]*A[0]+u[:,None,None]*A[1];f['calls'].insert(0,dict(paint=SHADOW,net=SHADOW,pos=((v*SIZE+Q-[x,y])/s).astype(np.float32),share=float(.62*w)))
def shoulder(r):
    """The arm's piece left out a corner of his shoulder under the scarf, where the light stripe of his chest showed, and one in the crook of the elbow. Both come from the whole painting."""
    import cv2
    k=cv2.imread(KEYS+'k-over/joined.png',-1).astype(np.float32);red=cv2.imread(KEYS+'k-over/scarf.png',-1)[...,3]>8;red=cv2.dilate(red.astype(np.uint8),np.ones((9,9)))
    X,Y,W,H=760,740,190,170;c=k[Y:Y+H,X:X+W];fur=cv2.inpaint(c[...,:3].clip(0,255).astype(np.uint8),red[Y:Y+H,X:X+W],7,cv2.INPAINT_TELEA);k[Y:Y+H,X:X+W,:3]=fur;k[Y:Y+H,X:X+W,3]=np.where(red[Y:Y+H,X:X+W]>0,255,c[...,3])
    y,x=np.mgrid[0:2048,0:2048].astype(np.float32);soft=lambda a,b,w,h:1-step(.62,1.,np.hypot((x-a)/w,(y-b)/h));M=soft(858,826,58,46)[...,None]
    for p in r['paints'].values():
        if p['name']!='k-over/arm-near':continue
        a,b=[int(round(float(v))) for v in p['box'][:2]];h,w=p['pixels'].shape[:2];up=b-770;q=np.zeros((h+up,w,4),np.float32);q[up:]=p['pixels'];b-=up;m,j=M[b:b+h+up,a:a+w],k[b:b+h+up,a:a+w];A=q[...,3:]*(1-m)+j[...,3:]*m
        q[...,:3]=(q[...,:3]*q[...,3:]*(1-m)+j[...,:3]*j[...,3:]*m)/np.maximum(A,1e-3);q[...,3:]=A;p.update(pixels=q,box=(a,b))
def crook(r):
    """In the crook of the elbow a scrap of the right arm's outline was on the left arm's piece and stayed behind as a dark hook when the right arm went. It goes; until then a spot of the whole painting lies there."""
    import cv2
    y,x=np.mgrid[0:2048,0:2048];left=(x<707-(y-947)*9/14)&(x>682)&(y>942)&(y<968)
    for p in r['paints'].values():
        a,b=[int(round(float(v))) for v in p['box'][:2]];h,w=p['pixels'].shape[:2]
        if p['name']=='k-over/arm-near':p['pixels'][...,3]=np.where(left[b:b+h,a:a+w],0,p['pixels'][...,3])
    k=cv2.imread(KEYS+'k-over/joined.png',-1).astype(np.float32);a,b,w=697,956,20;y,x=np.mgrid[b-w:b+w,a-w:a+w].astype(np.float32);q=k[b-w:b+w,a-w:a+w].copy();q[...,3]*=1-step(.6,1.,np.hypot(x-a,y-b)/w)
    u=np.stack(np.meshgrid(np.linspace(a-w,a+w-1,3),np.linspace(b-w,b+w-1,3)),-1).astype(np.float32);r['paints']['crook']=dict(name='k-over/crook',pixels=q,box=(a-w,b-w),mask=False,small=False);r['nets']['crook']=u
    for f in r['frames']:
        w=float(1-step(5.08,5.13,f['t']))
        if w<=0:continue
        x,y,s,_=f['seat'];i=max(i for i,e in enumerate(f['calls']) if 'pos' in e and part(r,f,e)[1]=='arm-near');e=f['calls'][i];n=r['nets'][e['net']].reshape(-1,2);j=np.argmin(np.hypot(*(n-[720,960]).T));to=((n[j]+.5)*SIZE/2048+Q-[x,y])/s
        f['calls'].insert(i+1,dict(paint='crook',net='crook',pos=(((u+.5)*SIZE/2048+Q-[x,y])/s+e['pos'].reshape(-1,2)[j]-to).astype(np.float32),share=w))
def unfold(r):
    """Beside the right paw its net was folded; when the paw went at 5.15 strips of its outline were left behind on the keys, under finger and thumb. There every corner outside the paw, and every one of a folded cell, now goes with the nearest sound ones inside it."""
    E=[e for f in r['frames'] if f['t']>4.99 for e in f['calls'] if 'pos' in e and r['paints'][e['paint']]['name']=='k-over/arm-far']
    for net in {e['net'] for e in E}:
        C=[e for e in E if e['net']==net];p=r['paints'][C[0]['paint']];u=r['nets'][net].astype(float);h,w=p['pixels'].shape[:2];x,y=[np.round(u[...,i]-p['box'][i]).astype(int) for i in(0,1)]
        inside=(x>=0)&(x<w)&(y>=0)&(y<h)&(p['pixels'][np.clip(y,0,h-1),np.clip(x,0,w-1),3]>200);
        area=lambda v:.5*((v[1:,1:]-v[:-1,:-1])[...,0]*(v[1:,:-1]-v[:-1,1:])[...,1]-(v[1:,1:]-v[:-1,:-1])[...,1]*(v[1:,:-1]-v[:-1,1:])[...,0]);A=area(u);A=np.where(A==0,1e-9,A);q=area(C[0]['pos'].astype(float))/A;k=np.median(q);bad=np.zeros(A.shape,bool)
        for e in C:q=area(e['pos'].astype(float))/A/k;bad|=(q<.02)|(q>3)
        for a,b in((slice(None,-1),slice(None,-1)),(slice(1,None),slice(None,-1)),(slice(None,-1),slice(1,None)),(slice(1,None),slice(1,None))):inside[a,b]&=~(bad&(u[:-1,:-1,0]<630))
        U=u[inside];out=np.argwhere(~inside&(u[...,0]<630));out=[(i,j) for i,j in out if np.hypot(*(U-u[i,j]).T).min()<60]
        for e in C:
            v=e['pos'].astype(float);V=v[inside];rest=np.eye(2)*SIZE/2048/C[0]['scale'] if 'scale' in C[0] else np.eye(2)*np.linalg.lstsq(np.c_[(u-u.mean((0,1))).reshape(-1)],(C[0]['pos']-C[0]['pos'].mean((0,1))).reshape(-1),rcond=None)[0][0]
            for i,j in out:
                d=np.hypot(*(U-u[i,j]).T);n=np.argsort(d)[:14];g=np.exp(-((d[n]-d[n][0])/12)**2)[:,None];X=np.c_[U[n]-u[i,j],np.ones(len(n))];K=np.diag([60.,60.,0])*g.sum();v[i,j]=np.linalg.solve((X*g).T@X+K,(X*g).T@V[n]+K@np.vstack([rest,[0,0]]))[2]
            e['pos']=v.astype(np.float32)
def seams(r):
    """Where two pieces meet edge to edge a hair of light shows. In the first five seconds he is seen up to four times as large; there these spots of the whole painting lie over them, soft at the edge:
    under the muzzle, at the throat over the scarf, at the lower edge of the eye."""
    import cv2
    k=cv2.imread(KEYS+'k-tap/joined.png',-1).astype(np.float32);out=[]
    edge=cv2.dilate((k[...,3]<250).astype(np.uint8),np.ones((7,7)))[...,None]*(1-step(.7,1.,np.hypot(*[(v-c)/d for v,c,d in zip(np.mgrid[0:2048,0:2048].astype(np.float32)[::-1],(676,700),(200,110))])))[...,None]
    for p in r['paints'].values():      # one piece's light colour shone through the soft edge of the outline over it: there every piece is as dark as the outline
        if p['name'].split('/')[1:2] in(['head'],['muzzle'],['mouth'],['trunk']) and p['name'].split('/')[0].endswith('k-tap'):
            a,b=[int(round(float(v))) for v in p['box'][:2]];h,w=p['pixels'].shape[:2];e=edge[b:b+h,a:a+w];p['pixels'][...,:3]=p['pixels'][...,:3]*(1-e)+np.float32([10,9,14])*e
    for i,(a,b,w,h) in enumerate(((589,654,62,30),(764,750,46,44),(661,513,26,22))):
        y,x=np.mgrid[b-h:b+h,a-w:a+w].astype(np.float32);p=k[b-h:b+h,a-w:a+w].copy();p[...,3]*=1-step(.6,1.,np.hypot((x-a)/w,(y-b)/h));n='seam %d'%i
        u=np.stack(np.meshgrid(np.linspace(a-w,a+w-1,5),np.linspace(b-h,b+h-1,5)),-1).astype(np.float32);r['paints'][n]=dict(name='k-tap/'+n,pixels=p,box=(a-w,b-h),mask=False,small=False);r['nets'][n]=u;out.append((n,(u+.5)/2048))
    return out
SHADOW='rests'
REST=np.array([.283,.4545]),np.array([[.062,.004],[-.004,.0235]])      # in the square: the middle, half its length, half its height
def rest_shadow(r):
    y,x=np.mgrid[-1:1:96j,-1:1:96j].astype(np.float32);a=1-step(.35,1.,np.hypot(x,y));p=np.zeros((96,96,4),np.uint8);p[...,:3]=(8,7,9);p[...,3]=(a*255).astype(np.uint8);u=np.linspace(0,95,9);r['nets'][SHADOW]=np.stack(np.meshgrid(u,u),-1).astype(np.float32)
    return SHADOW,dict(name='k-over/rests',pixels=p,box=(0,0),mask=False,small=True)
