"""The painted figure on the approved movement. Between two key drawings every layer is one net: each corner knows its place in both
drawings (twin.py) and is carried by the grey figure from the one and from the other; the way between is one shape per picture.
Nothing is ever faded: a layer shows the paint of the earlier drawing up to one picture and that of the later one from the next.
python paint.py OUT.mp4 FROM TO [WxH] [RATE]    a film of him on plain ground (up to 32 GB of memory, and ffmpeg)
Needs the drawings, which lie outside the repository: LANDING_KEYS is their folder."""
import sys,os,json,subprocess
from scipy.interpolate import RBFInterpolator as RBF,PchipInterpolator as PCHIP
here=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[here,os.path.join(here,'../stage-4')]
import times,numpy as np,cv2,moves,path,square,twin
OFF=np.array([4.5,83.2])                 # how much higher than the grey guide everything is painted in the square (agree.py, at the click)
SEAT=np.array(square.SEAT)
PARTS={'head':['nose','eye left','eye right','ear left','ear right','quiff','head'],'scarf':['chest','scarf knot','scarf'],'knot':['scarf knot','chest'],'trunk':['chest','hips','arm left shoulder','arm right shoulder'],'tail':['tail %d'%i for i in range(10)]+['hips'],
 'leg-near':['hips','leg left knee','foot left'],'leg-far':['hips','leg right knee','foot right'],'arm-near':['arm left shoulder','arm left elbow','paw left'],'arm-far':['arm right shoulder','arm right elbow','paw right'],'stool':['stool seat']}
OF={**{n:'head' for n in('head','pupils','eye-opening','lids','muzzle','nose','quiff','ear-near','ear-far','mane','mane-far','far','lip','mouth')},'pencil':'arm-near','fingers':'arm-near',**{n:'knot' for n in('knot','end-lower','end-side','end-upper')},'scarf-band':'scarf','paw-near':'arm-near','tail-root':'tail'}
TWICE={'scarf-band':'scarf','paw-near':'arm-near','tail-root':'tail'}      # parts of a later drawing's layer that lie before others as well: same net, same paint, higher up
ORDER=['arm-far','leg-far','stool','trunk','tail','leg-near','arm-near','ear-far','mane','mane-far','far','lip','head','pupils','lids','muzzle','nose','quiff','ear-near','scarf','end-lower','end-side','end-upper','knot','scarf-band','paw-near','tail-root']
RANK=dict(zip(ORDER,range(0,10*len(ORDER),10)));RANK.update(mouth=135,pencil=152,fingers=154);ORDER+=['mouth','pencil','fingers']      # move 1: the open mouth, and what he holds before his face
def ranks(k):
    """Where drawing k has its layers, on one scale for all of them: what lies behind the trunk and what before it."""
    if k in twin.PAWS or k in('press','21.30','22.95',twin.PROFILE,'23.22'):return RANK
    if k not in ranks.memo:
        J=twin.info(k)['order'];i=J.index('trunk');R=dict(RANK)
        for n in('arm-near','arm-far','leg-near','leg-far','tail','end-side','end-upper','knot'):
            back=J.index(n)<i;R[n]={'tail':-30 if back else 35,'arm-near':0 if back else 60,'arm-far':-1 if back else 61,'leg-near':11 if back else 50,'leg-far':10 if back else 51,'end-side':-19 if back else 200,'end-upper':-20 if back else 201,'knot':-18 if back else 210}[n]
        h=J.index('head')
        for n,(b,v) in {'ear-near':(66,170),'ear-far':(67,171),'mane':(64,64),'mane-far':(65,65)}.items():
            if n in J:R[n]=b if J.index(n)<h else v
        if k in twin.MOVE1:R['ear-far']=63
        R['scarf']=180
        if 'scarf-tip' in J:R.update({'scarf':55,'scarf-band':180,'paw-near':62,'tail-root':36})
        ranks.memo[k]=R
    return ranks.memo[k]
ranks.memo={}
size=(1280,720)
class Body:
    memo={};lent=None                       # move 5 shows the big turn's drawings the other way round: (moment of the turn, the body that stands in for it)
    def __new__(c,t):
        k=(round(t,6),size)
        if c.lent and k[0]==c.lent[0]:return c.lent[1]
        if k not in c.memo:
            s=object.__new__(c);s.t=t;s.p=moves.move(t,'wide' if size[0]>size[1] else 'tall');s.O=moves.body(s.p);s.c=path.camera(t,*size);c.memo[k]=s
        return c.memo[k]
    def at(s,n):return np.array(path.spot(s.c,s.O[n][1][:3,3]),float)
    def lay(s):
        """Scale and shift that lay a key drawing's square into the film."""
        c=square.square(s.t,s.O);return s.c['f']/c['f'],s.at('stool seat')
    def film(s,q):k,o=s.lay();return k*(np.asarray(q,float)-SEAT+OFF)+o
smooth=lambda u:u*u*(3-2*u)
ease=lambda a,b,t:smooth(min(1.,max(0.,(t-a)/(b-a))))
LIT=False                                # True: the light of the room, as the film has it (next/times.ts): the lamp until the click, then the night
CLICK=22.08
LID=None                                 # how far his eyes are shut then
NOW=None                                 # the film's own moment, while the drawings are asked for another one
def lamp(t):
    t=NOW or t;return 1. if t<CLICK else float(np.exp(-(t-CLICK)/.07))
def sees(t):
    t=NOW or t;return .55+.45*ease(CLICK,CLICK+1.3,t)
BYLAMP=('press','flat','lifted','loose','flip','hook','21.30')+twin.MOVE1
SWAP=json.load(open(here+'/twins/swap.json')) if os.path.exists(here+'/twins/swap.json') else {}
def flat(g):
    """For what is drawn inside a texture: nothing there goes through the map of `mapped`."""
    def h(*a,**w):
        global lay,fill
        old=lay,fill;lay,fill=PLAIN
        try:return g(*a,**w)
        finally:lay,fill=old
    return h
class Pair:
    """Two key drawings and what lies between them."""
    def __init__(s,a,b,ta,tb,turn,swap):
        s.a,s.b,s.ta,s.tb,s.turn,s.swap=a,b,ta,tb,turn,swap;s.Z=dict(np.load('%s/twins/%s-%s.npz'%(here,a,b)));s.tex={};s.A,s.B=Body(ta),Body(tb);s.net={};s.fixed={};s.belly={};s.prof=b if b in FAR else a if a in FAR else None;s.cuts=FAR.get(s.prof,{});s.arm=None;s.gone={};s.come={};s.round={};s.flat=False;s.open=99;s.drift=False;s.over={};s.parts={};s.bend={};s.bare=None;s.bones={};s.sub={};s.chain={}
        for n in ORDER+['eye-opening']:
            if n+' p' in s.Z:s.net[n]=(s.Z[n+' p'].astype(float),s.Z[n+' q'].astype(float))
            elif n+' xs' in s.Z:
                xs,ys,D=s.Z[n+' xs'],s.Z[n+' ys'],s.Z[n+' D'];p=np.stack(np.meshgrid(xs,ys),-1).astype(float);s.net[n]=(p,p+D)
            else:
                k=[k for k in(a,b) if s.paint(k,n) is not None]
                if k:
                    x0,y0,x1,y1=twin.box(s.paint(k[0],n)[...,3],8);p=np.stack(np.meshgrid(np.linspace(x0,x1,12),np.linspace(y0,y1,12)),-1);s.net[n]=(p,p)
        for n,k in TWICE.items():
            s.net.pop(n,None)
            if k in s.net and s.paint(b,n) is not None:s.net[n]=s.net[k]
        for n in('muzzle','eye-opening','lids'):s.net[n]=s.net['head']   # what is drawn on the face moves with the face
    def paint(s,k,n,light='night'):
        if (k,n,light) not in s.tex:
            x=s.like(n) if light=='like' else twin.read(k,n,light)
            if x is not None and light!='like':x=x.copy();x[...,:3]*=x[...,3:]
            s.tex[k,n,light]=x
        return s.tex[k,n,light]
    def lit(s,k,n,t,f=lambda x:x):
        """The layer's paint in the light of the moment, as [(paint, share, brightness)]."""
        return [(f(s.paint(k,n,z)),a,b) for z,a,b in s.lights(k,n,t)]
    def lights(s,k,n,t):
        l=lamp(t) if k in BYLAMP else 0.;v=sees(t) if LIT else 1.;o=[]
        if l>.004:o.append(('lamp',l,1.))
        else:l=0.
        if l<1:
            # a later drawing keeps the earlier one's colours until the eyes are open again, and only then takes on its own
            c=(1-ease(s.open,s.tb,t) if n in SKIN and s.open<99 else 1-ease(s.swap.get(n,s.swap.get(OF.get(n,n),99)),s.tb,t) if s.drift and (n!='pupils' or s.b=='24.36') and n not in('eye-opening','stool') and s.paint(s.a,n) is not None else 0.) if k==s.b else 0.
            if c>0:o.append(('like',c,v))
            if l+c<1:o.append(('night',1-l-c,v))
        return o
    def like(s,n):
        """The later drawing's paint in the colours of the earlier one, point by point and only in the large; without the blue rim of
        light on dark fur, which the earlier one hasn't got."""
        b=s.paint(s.b,n)
        if n in('far','lip'):D=s.tone('head')
        else:D=s.tone(n)
        o=b.copy()
        if n=='head' and s.a=='press':
            a=b[...,3];u=b[...,:3]/np.maximum(a[...,None],1e-3);X=np.arange(2048)[None];e=np.clip((u[...,0]-u[...,2]-.035)/.03,0,1)*(X>RIM)*(a>.02)*np.clip((.62-u.mean(2))/.1,0,1);e=np.clip(cv2.GaussianBlur(cv2.dilate(e.astype(np.float32),np.ones((5,5))),(0,0),1.2)*1.3,0,1)
            q=s.tex['under',n];z=q[...,:3]/np.maximum(q[...,3:],1e-3);w=((q[...,3]>.97)&(z.mean(2)<.24)&(z.mean(2)>.055)).astype(np.float32);g=lambda z,q:cv2.GaussianBlur(z,(0,0),q);fill=0;h=0
            for q,m in((7,1.),(30,.02)):fill=fill+g(z*w[...,None],q)*m;h=h+g(w,q)[...,None]*m
            o[...,:3]=o[...,:3]*(1-e[...,None])+fill/np.maximum(h,1e-6)*a[...,None]*e[...,None]*np.exp(-D)
        o[...,:3]*=np.exp(D);return o
    @flat
    def tone(s,n):
        if ('tone',n) not in s.tex:
            c=np.zeros((2048,2048,4),np.float32);b=s.paint(s.b,n);lay(c,s.paint(s.a,n),s.net[n][0],s.net[n][1],1);s.tex['under',n]=c;A,B=[x[...,:3]/np.maximum(x[...,3:],1e-3) for x in(c,b)];L=np.log((A+.012)/(B+.012));w=((c[...,3]>.97)&(b[...,3]>.97)&(np.abs(L).max(2)<.45)&(B.mean(2)>.05)).astype(np.float32);t=0;h=0
            for q,m in((9,1.),(30,.05),(90,.002)):t=t+cv2.GaussianBlur(L*w[...,None],(0,0),q)*m;h=h+cv2.GaussianBlur(w,(0,0),q)[...,None]*m
            s.tex['tone',n]=(t/np.maximum(h,1e-6)).clip(-.45,.45).astype(np.float32)
        return s.tex['tone',n]
    def warm(s,k,n,t):
        """For the later drawing, which was only painted by night: what the lamp still adds, taken from the earlier one point by point."""
        l=lamp(t)
        if k!=s.b or k in BYLAMP or s.a not in BYLAMP or l<.004 or s.paint(s.a,n) is None or n not in s.net:return None
        if ('warm',n) not in s.tex:
            a,b=[cv2.GaussianBlur(s.paint(s.a,n,z)[...,:3],(0,0),7) for z in('lamp','night')];s.tex['warm',n]=((a+.004)/(b+.004)).clip(.2,4)
        v=sees(t) if LIT else 1.;return s.tex['warm',n]/v,s.net[n][0],l
    def way(s,n,t):return smooth(np.clip(s.turn(OF.get(n,n),t),0,1))
    def out(s,t):
        """How far the far side of the face has come out from behind the bridge of the nose."""
        return float(np.clip((s.way('head',t)-SHOWS)/(1-SHOWS),0,1)) if s.prof==s.b else 1-float(np.clip(s.way('head',t)/GONE,0,1))
    def edge(s,t):return s.net['head'][1 if s.prof==s.b else 0],Pair.place(s,'head',t)
    def part(s,n):
        if ('part',n) not in s.tex:s.tex['part',n]=np.clip(s.paint(s.b,n)[...,3:]/np.maximum(s.paint(s.b,TWICE[n])[...,3:],1e-3),0,1)
        return s.tex['part',n]
    def hem(s):
        """The scarf's band with a finger's breadth of the cloth under it: until the chin has come up, it would show between the two."""
        if 'hem' not in s.tex:s.tex['hem']=cv2.dilate(s.part('scarf-band')[...,0],np.ones((37,1),np.uint8),anchor=(0,36))[...,None]
        return s.tex['hem']
    def root(s):
        """What of the later drawing's tail can lie before his back: the root as painted there, and all that goes on from it to the left."""
        if 'root' not in s.tex:y,x=np.mgrid[0:2048,0:2048].astype(np.float32);s.tex['root']=np.maximum(s.part('tail-root'),(np.clip((770-x)/20,0,1)*np.clip((y-1030)/40,0,1))[...,None])
        return s.tex['root']
    def place(s,n,t):
        """Where the net's corners are in the film at t."""
        g=Body(t);P=s.parts.get(OF.get(n,n),PARTS[OF.get(n,n)]);p,q=s.net[n];w=s.way(n,t);p=curl(p,CURL[s.a][n](t)) if n in CURL.get(s.a,{}) else p;T=[g.at(k) for k in P];sh=p.shape
        f=(lambda K,v:g.film(v)) if s.flat else lambda K,v:twin.similar([K.at(k) for k in P],T,K.film(v).reshape(-1,2)).reshape(sh)
        if n=='stool':return g.film(p)
        if n in s.round:return s.behind(n,t)
        if n=='tail' and n+' p' in s.Z:return s.tail(t)
        if n in s.cuts:
            # stiff, on the edge of the bridge, and as far behind it as the head has still to turn
            cut=np.array(s.cuts[n][0],float);c,z=[v@[1,1j] for v in(cut,through(*s.edge(t),cut))];m,o=c.mean(),z.mean();a=np.vstack([v[0] for v in s.cuts.values()]);a,b=[v@[1,1j] for v in(a,through(*s.edge(t),a))];k=((a-a.mean()).conj()*(b-b.mean())).sum()/(abs(a-a.mean())**2).sum();v=((p+np.array(s.cuts[n][1])*(1-s.out(t)))@[1,1j]-m)*k+o;return np.stack([v.real,v.imag],-1)
        if n in s.bones and t<s.tb:return s.limb(n,t)
        only=[k for k in(s.a,s.b) if s.paint(k,n) is not None]
        if len(only)==1:
            v=f(s.A if only[0]==s.a else s.B,p)
            if n in s.gone:return (1-w)*v+w*f(s.B,p+np.array(s.gone[n],float))
            if n in s.come:return (1-w)*f(s.A,p+np.array(s.come[n],float))+w*v
            if n!='end-lower':return v
            # the hanging end of the scarf goes round behind him: narrower and shorter towards the knot
            if only[0]==s.b:w=1-w
            r=s.place('knot',t).reshape(-1,2).mean(0);J=json.load(open(twin.folder(only[0])+'points.json'))['points'];x=(s.A if only[0]==s.a else s.B).film(J['endLower']);x=twin.similar([(s.A if only[0]==s.a else s.B).at(k) for k in P],T,x[None])[0]
            e=(x-r)/np.linalg.norm(x-r);d=np.array([-e[1],e[0]]);u,c=(v-r)@e,(v-r)@d;return r+(u*(1-.8*w))[...,None]*e+(c*(1-w)**.8)[...,None]*d
        v=(1-w)*f(s.A,p)+w*f(s.B,q)
        if n in s.bend:c,r,o=s.bend[n];v=v+4*w*(1-w)*g.lay()[0]*np.exp(-((q-c)**2).sum(-1)/r**2)[...,None]*o      # on its way this corner goes round outside
        return v
    def lower(s,t,much):
        """Where the pupil is while he looks down at the page: the eye itself stays, only this goes to its lower edge."""
        p,q=s.net['pupils'];s.net['pupils']=p+much*np.array(DOWN),q
        try:return Pair.place(s,'pupils',t)
        finally:s.net['pupils']=p,q
    def limb(s,n,t):
        """A limb by the joints as they are painted: its length and build are the drawings', only the angles go over from the one to the other. (The grey
        limb may point away from the eye where the painted one is shown at full length; carried by it, it would swell.)"""
        names,part,far,swing,hold=s.bones[n];g=Body(t);u=far(s,t);w=s.way(part,t);P=PARTS[part];T=[g.at(k) for k in P];k=g.lay()[0];J=[np.array([json.load(open(twin.folder(d)+'points.json'))['points'][j] for j in names],float) for d in(s.a,s.b)]
        r=[twin.similar([K.at(k) for k in P],T,K.film(j[:1]))[0] for K,j in zip((s.A,s.B),J)];Q=[(1-w)*r[0]+w*r[1]];D=[np.diff(j,axis=0) for j in J];L=[np.linalg.norm(d,axis=1) for d in D];H=[np.arctan2(d[:,1],d[:,0]) for d in D]
        for i in range(len(names)-1):h=H[0][i]+u*((H[1][i]-H[0][i]+np.pi)%(2*np.pi)-np.pi)+np.radians(swing[i](t) if swing else 0);l=((1-u)*L[0][i]+u*L[1][i])*k;Q.append(Q[-1]+l*np.array([np.cos(h),np.sin(h)]))
        if hold:       # where he sits, the thigh stays on the trunk
            q=np.array(hold,float);p=through(s.net[n][1],s.net[n][0],q);pos=Pair.place(s,'trunk',t);Q+=list((1-w)*through(s.net['trunk'][0],pos,p)+w*through(s.net['trunk'][1],pos,q));J=[np.vstack([j,i]) for j,i in zip(J,(p,q))]
        p,q=s.net[n];f=lambda j,v:twin.similar(j,Q,v.reshape(-1,2)).reshape(v.shape);return (1-u)*f(J[0],p)+u*f(J[1],q)
    def tail(s,t):
        """The tail by its joints: every cross section turns as far as the grey tail has turned there since the one drawing, or has still to turn until the other;
        its length and width are the drawings'. (Pulled along point by point the quick tip would fall together to a thread.)"""
        g=Body(t);k=g.lay()[0];w=s.way('tail',t);bow=lambda K:np.unwrap(np.arctan2(*np.diff(np.array([K.at('tail %d'%i) for i in range(10)]),axis=0).T[::-1]));P=['tail 0','hips'];r=0;V=[]
        for K,d,v,m in((s.A,s.a,s.net['tail'][0],1-w),(s.B,s.b,s.net['tail'][1],w)):
            c=v[:,2:-2].mean(1);J=np.array([twin.points(d)['tail%d'%i] for i in range(10)],float);e=bow(g)-bow(Body(RESTS[d]) if d in RESTS else K);e-=2*np.pi*np.round(e[0]/2/np.pi);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];a=l[[int(((c-(x+y)/2)**2).sum(1).argmin()) for x,y in zip(J,J[1:])]]
            V.append(bent(v,np.interp(l,a,e)));r=r+m*twin.similar([K.at(x) for x in P],[g.at(x) for x in P],K.film(c[:1]))[0]
        v=joints(*V,w);return (v-v[0,2:-2].mean(0))*k+r
    def knots(s,t):
        """The knot in the neck and the middle of the neck, in the film, and how far the knot stands out beside it (1 as in the drawing)."""
        w=s.way('knot',t);T=Body(t).at('scarf');P=[]
        for K,k in((s.A,s.a),(s.B,s.b)):J=json.load(open(twin.folder(k)+'points.json'))['points'];P.append([K.film(J[n])-K.at('scarf')+T for n in('knot','neck')])
        k,m=[(1-w)*a+w*b for a,b in zip(*P)];return k,m,(k-m)[0]/(P[0][0]-P[0][1])[0],(k-m)[0]/(P[1][0]-P[1][1])[0]
    def behind(s,n,t):
        """Knot and bow go round behind his neck: narrower on the way there, turned to the other side when they come out again."""
        k,m,u,v=s.knots(t);late=u<=0;K,q=(s.B,s.b) if late else (s.A,s.a);c=max(0.,v if late else u);J=json.load(open(twin.folder(q)+'points.json'))['points'];p=s.round[n][q];z=K.film(p)-K.film(J['knot']);o=np.interp(t,*np.array(PEEK).T[:2]) if late and s.a=='23.40e' else 0.;c=max(min(1.,c)**.8,.02,.72*(o<-1));return k+[o*Body(t).lay()[0],0]+z*np.array([c,1.])
def bent(v,e):
    """A shape of the tail with every row turned by its own angle and the way between the rows too."""
    c=v[:,2:-2].mean(1);z=(v-c[:,None])@[1,1j]*np.exp(1j*e)[:,None];d=np.diff(c,axis=0)@[1,1j]*np.exp(1j*(e[1:]+e[:-1])/2);c=c[0]@[1,1j]+np.r_[0,np.cumsum(d)];z=z+c[:,None];return np.stack([z.real,z.imag],-1)
def curl(p,c,wrist=(1345,828),to=(1500,764),knuckle=78,f1=.45,f2=1.75):
    """The open paw of 23.73 closes: the fingers bend at the knuckles and shorten towards the eye, the thumb comes to the palm. (On its own up to about c=.6.)"""
    W=np.array(wrist,float);e=np.array(to,float)-W;e/=np.linalg.norm(e);d=np.array([-e[1],e[0]]);s=(p-W)@e;n=(p-W)@d;l=np.linspace(0,260,1041);g=lambda a,b,x:smooth(np.clip((x-a)/(b-a),0,1))
    phi=c*(f1*g(0,70,l)+f2*g(knuckle-30,knuckle+75,l));k=1-.42*c*g(knuckle-10,knuckle+50,l);h=l[1];x=np.r_[0,np.cumsum((np.cos(phi)*k)[:-1])*h];y=np.r_[0,np.cumsum((np.sin(phi)*k)[:-1])*h];X,Y,F=[np.interp(np.clip(s,0,260),l,v) for v in(x,y,phi)]
    n=n-np.maximum(0,n-34)*min(1,1.5*c)*g(-60,10,s);n=n*(1-.1*c*g(knuckle,knuckle+60,s));return W+(X+np.minimum(s,0)-np.sin(F)*n)[...,None]*e+(Y+np.cos(F)*n)[...,None]*d
RESTS={'24.36':25.,'sit-page':7.3}                                # the later tail is painted as it lies when it has come to rest
def joints(a,b,w):
    """Between two shapes of the tail, rows from the root to the tip: every joint turns by its own angle, so that a curl to the one side becomes one to the other without falling together."""
    R=[]
    for v in(a,b):c=v[:,2:-2].mean(1);d=np.diff(c,axis=0);l=np.linalg.norm(d,axis=1);h=np.unwrap(np.arctan2(d[:,1],d[:,0]));k=np.r_[h[:1],(h[1:]+h[:-1])/2,h[-1:]];o=v-c[:,None];C,S=np.cos(k)[:,None],np.sin(k)[:,None];R.append([c[0],l,h,k,np.stack([o[...,0]*C+o[...,1]*S,-o[...,0]*S+o[...,1]*C],-1)])
    j=2*np.pi*np.round((R[0][2][0]-R[1][2][0])/2/np.pi);R[1][2]=R[1][2]+j;R[1][3]=R[1][3]+j;r,l,h,k,o=[(1-w)*x+w*y for x,y in zip(*R)]
    c=np.vstack([r[None],r+np.cumsum(np.stack([np.cos(h)*l,np.sin(h)*l],-1),0)]);C,S=np.cos(k)[:,None],np.sin(k)[:,None];return c[:,None]+np.stack([o[...,0]*C-o[...,1]*S,o[...,0]*S+o[...,1]*C],-1)
def lay(img,tex,uv,pos,ss,clip=None,cut=None,gain=None):
    if not isinstance(tex,list):tex=[(tex,1.,1.)]
    """Draw a net: tex premultiplied (square), uv its corners there, pos where they go (film), into img (ss times the film)."""
    H,W=img.shape[:2];P=(pos*ss).reshape(-1,2);U=uv.reshape(-1,2);ny,nx=pos.shape[:2];I=np.arange(ny*nx).reshape(ny,nx);T=np.concatenate([np.stack([I[:-1,:-1],I[:-1,1:],I[1:,:-1]],-1).reshape(-1,3),np.stack([I[1:,1:],I[1:,:-1],I[:-1,1:]],-1).reshape(-1,3)])
    x0,y0=np.floor(P.min(0)).astype(int);x1,y1=np.ceil(P.max(0)).astype(int);x0,y0=max(0,x0),max(0,y0);x1,y1=min(W,x1),min(H,y1)
    if x1<=x0 or y1<=y0:return
    M=np.full((y1-y0,x1-x0,2),-9,np.float32);G=M.copy() if gain else None;a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]];lo=np.floor(np.minimum(np.minimum(a,b),c)).astype(int);hi=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1;s=(hi-lo).max(0);D=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);ok=np.abs(D)>1e-6
    gx,gy=np.meshgrid(np.arange(s[0]),np.arange(s[1]));k=np.nonzero(ok)[0]
    for q in np.array_split(k,max(1,len(k)*s[0]*s[1]//4000000)):
        X=lo[q,0][:,None]+gx.ravel()[None];Y=lo[q,1][:,None]+gy.ravel()[None];fx=X+.5-a[q,0][:,None];fy=Y+.5-a[q,1][:,None];d=D[q][:,None];ab,ac=b[q]-a[q],c[q]-a[q];u=(fx*ac[:,1:]-fy*ac[:,:1])/d;v=(fy*ab[:,:1]-fx*ab[:,1:])/d;m=(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0001)&(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1);i,j=np.nonzero(m);t=T[q][i];u,v=u[i,j][:,None],v[i,j][:,None];at=lambda U:U[t[:,0]]*(1-u-v)+U[t[:,1]]*u+U[t[:,2]]*v;M[Y[i,j]-y0,X[i,j]-x0]=at(U)
        if gain:G[Y[i,j]-y0,X[i,j]-x0]=at(gain[1].reshape(-1,2))
    o=0
    for x,share,bright in tex:
        q=cv2.remap(x,M[...,0],M[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0));o=o+q*np.float32([bright*share]*3+[share])
    if gain:g=cv2.remap(gain[0],G[...,0],G[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);o[...,:3]*=1-gain[2]+gain[2]*g
    if cut is not None:o=o*cut[y0:y1,x0:x1,None]
    if clip is not None:clip[y0:y1,x0:x1]=np.maximum(clip[y0:y1,x0:x1],o[...,3]);return
    r=img[y0:y1,x0:x1];r*=1-o[...,3:];r+=o[...,:r.shape[2]]
def layers(s,t,img,ss):
    """Skunky at t between the pair's two drawings: his layers as (place, name, what draws it into img)."""
    g=Body(t);lid=float(g.p.get('lid',0) or 0) if LID is None else LID;eye=None;face=None
    def key(n):
        if n in s.round:return s.b if s.knots(t)[2]<=0 else s.a
        k=s.b if t>=s.swap.get(n,s.swap.get(OF.get(n,n),99)) else s.a
        return k if s.paint(k,n) is not None else s.a if k==s.b else s.b
    def rank(n):
        k=key(n);o=s.over.get(n,0);o,at=o if isinstance(o,tuple) else (o,None);early=k==s.b and t<o
        if early and at is not None:return at
        r=ranks(s.a if early else k)[n];return r if n not in s.round or s.knots(t)[3]>=CLEAR or key(n)==s.a else BACK[n]
    def one(n):
        nonlocal eye,face
        w=s.way(n,t)
        if n in s.round:k=key(n);lay(img,s.lit(k,n,t),s.round[n][k],s.place(n,t),ss);return
        if n=='arm-far' and s.arm:s.arm.draw(img,t,ss);return
        if n in s.chain:s.chain[n].draw(n,img,t,ss);return
        if n in s.sub:q=[q for a,q in s.sub[n] if t>=a][-1];k=q.b if t>=q.swap.get(n,99) else q.a;lay(img,q.lit(k,n,t),q.net[n][0 if k==q.a else 1]-np.array(twin.SHIFT.get((k,n),(0,0))),q.place(n,t),ss);return
        if n=='mouth':
            if t<s.swap['head']:p=s.net[n][0];pos=s.place('head',t);c=MOUTH[0];z=(p-c)@[1,1j]*np.exp(1j*np.radians(SHUTS*ease(*MOUTH[1],t)))*(1-DRAWN*ease(*MOUTH[1],t));z=np.stack([z.real,z.imag],-1);v=smooth(np.clip((772-p[...,0])/82,0,1))[...,None];lay(img,s.lit(s.a,n,t),p,through(s.net['head'][0],pos,p+(c+z-p)*v),ss)
            return
        if n in TWICE:
            if n=='tail-root':
                # behind him until here; now his turn brings its root round to this side: it comes out over the edge of his back, further and further in
                r=-14+150*ease(*ROOT,t)
                if t<ROOT[0]:return
                m=np.zeros(img.shape[:2],np.float32);e=np.zeros((2048,2048,4),np.float32);a=s.paint(s.b,'trunk')[...,3]>.5;x=np.where(a.any(1),a.argmax(1),2047).astype(np.float32);x[:1000]=x[1000];x=cv2.GaussianBlur(x[:,None],(0,0),12);e[...,3]=np.clip((x+r-np.arange(2048,dtype=np.float32)[None])/14+.5,0,1);lay(img,e,s.net['trunk'][1],s.place('trunk',t),ss,clip=m)
                lay(img,s.lit(s.b,'tail',t,lambda x:x*s.root()),s.net['tail'][1],s.place('tail',t),ss,cut=m);return
            if t>=s.swap.get(TWICE[n],s.tb):lay(img,s.lit(s.b,TWICE[n],t,lambda x:x*(s.hem() if n=='scarf-band' and t<HEM else s.part(n))),s.net[n][1],s.place(TWICE[n],t),ss)
            return
        if n in s.cuts:
            if (t>=s.swap['head'] or s.prof==s.a) and s.out(t)>0:
                lay(img,s.lit(s.prof,n,t),s.net[n][0],s.place(n,t),ss);k=twin.BASE[s.prof]
                if n=='far' and lid>.005 and s.prof==s.b:lay(img,[(close(s,k,lid,z,LASH[k][1:])*(s.paint(s.b,n)[...,3:]>.5),a,b) for z,a,b in s.lights(k,'far lid',t)],s.net[n][0],s.place(n,t),ss)
            return
        late=t>=s.swap.get(n,s.swap.get(OF.get(n,n),99));k=s.b if late else s.a;x=s.paint(k,n)
        if n=='end-lower' and (s.paint(s.a,n) is None or s.paint(s.b,n) is None):
            k=s.a if s.paint(s.a,n) is not None else s.b;x=s.paint(k,n)
            if (w if k==s.a else 1-w)>.985:return
        if x is None:
            if n not in s.gone and n not in s.come and n!='ear-far':return
            k=s.b if s.paint(s.b,n) is not None else s.a;x=s.paint(k,n)
            if (w if k==s.a else 1-w)>(.8 if n=='ear-far' else .97):return
        uv=s.net[n][0 if k==s.a else 1];pos=s.place(n,t);f=(lambda x:x)
        if n=='head' and k==s.b and s.bare and t<s.bare[1]:
            # beside the scarf no neck: it comes into view as the scarf comes round to it, so its edge moves with the time
            t0,t1,x0,x1=s.bare;y=np.arange(2048,dtype=np.float32);e=x0+(x1-x0)*np.clip((t-t0)/(t1-t0),0,1);m=(1-np.clip((y[:,None]-np.interp(y,*np.array(twin.JAW[s.b],float).T)[None])/5,0,1)*np.clip((e-y[None])/8,0,1)).astype(np.float32)[...,None];f=lambda x:x*m
        if n=='pupils':
            eye=np.zeros(img.shape[:2],np.float32);e=s.paint(k,'eye-opening');lay(img,e,s.net['eye-opening'][0 if k==s.a else 1],s.place('eye-opening',t),ss,clip=eye)
            if lid>.995:return
            if g.p.get('down',0)>1e-4:pos=s.lower(t,g.p['down'])
            lay(img,s.lit(k,n,t),uv,pos,ss,cut=eye)
            return
        if n=='tail' and k==s.a and n in s.belly and t>=s.belly[n][0]:
            # the tail turns about its own length: the dark side that comes into view on the left is the later drawing's, the one that goes away on the right the earlier one's; the border runs in the white stripe
            m=np.zeros(img.shape[:2],np.float32);b=np.zeros((2048,2048,4),np.float32);c=np.interp(np.arange(2048),*np.array(s.belly[n][1],float).T[::-1]);b[...,3]=np.clip((c[:,None]-np.arange(2048)[None])/24+.5,0,1);lay(img,b,uv,pos,ss,clip=m);lay(img,s.lit(k,n,t),uv,pos,ss,cut=np.clip((1-m)*20,0,1));lay(img,s.lit(s.b,n,t),s.net[n][1],pos,ss,cut=m);return
        if n=='trunk' and k==s.a and n in s.belly and t>=s.belly[n][0]:
            # white in front and the striped back change at different pictures; between them lies plain dark fur, and there runs the border
            lay(img,s.lit(k,n,t),uv,pos,ss);m=np.zeros(img.shape[:2],np.float32);b=np.zeros((2048,2048,4),np.float32);c=np.interp(np.arange(2048),*np.array(s.belly['trunk'][1],float).T[::-1]);b[...,3]=np.clip((c[:,None]-np.arange(2048)[None])/24+.5,0,1);lay(img,b,uv,pos,ss,clip=m);lay(img,s.lit(s.b,n,t),s.net[n][1],pos,ss,cut=m);return
        if n=='head':face=np.zeros(img.shape[:2],np.float32);lay(img,x,uv,pos,ss,clip=face)
        if n=='muzzle':
            lay(img,s.lit(k,n,t),uv,pos,ss,cut=face,gain=s.warm(k,n,t))
            if k==twin.PROFILE:bridge(s,img,t,ss)
            return
        if n=='lids':
            if lid<.005:return
            lay(img,[((close if k in LASH else shut)(s,k,lid,z),a,b) for z,a,b in s.lights(k,n,t)],uv,pos,ss,gain=s.warm(k,n,t));return
        lay(img,s.lit(k,n,t,f),uv,pos,ss,gain=s.warm(k,n,t))
    return [(rank(n),n,one) for n in ORDER if n in s.net]
def figure(s,t,img,ss,skip=()):
    for _,n,one in sorted(layers(s,t,img,ss),key=lambda l:l[0]):
        if n not in skip:one(n)
PEEK=((23.501,0),(23.5167,-38),(23.533,0))                      # before the bow is out, its upper corner shows past the scarf's edge (one picture)
CLEAR,BACK=.68,{'end-side':-19,'end-upper':-20,'knot':-18}      # the bow stays behind neck and scarf until the knot stands this far out beside the neck (1 as in the later drawing)
SKIN=('head','lids','muzzle','nose','far','lip');RIM=800      # what has to keep its colours when the face changes over, and where on the skull the rim of light begins
SHOWS,LINE=.22,9.                              # from which part of the turn the far side shows, and how thick the profile's outline is
CUTS={'far':(twin.CUT,(66.,0.),(1.,1.,1.,.6),(2.5,.7,.7,1)),'lip':(twin.LIP,(30.,-22.),(.8,.95,.6,0),(1,1,1))}   # the edge the far side comes out from, how far behind it waits, the outline's thickness along it and how it goes
FAR={twin.PROFILE:CUTS,twin.GOES:{'far':(twin.CUT2,(-88.,0.))}};GONE=.9      # the same for the way back into the profile; it is all gone at this part of the turn
def fill(p,shape,ss=4):
    """A shape's cover, finely sampled: (mask, x0, y0)."""
    x0,y0=np.maximum(np.floor(p.min(0)).astype(int)-2,0);x1,y1=np.minimum(np.ceil(p.max(0)).astype(int)+3,[shape[1],shape[0]]);m=np.zeros(((y1-y0)*ss,(x1-x0)*ss),np.uint8);cv2.fillPoly(m,[np.round(((p-[x0,y0])*ss-.5)*16).astype(np.int32)],255,cv2.LINE_8,4);return cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)/255,x0,y0
def soft(c,k=2):
    q=np.pad(c,((3*k,3*k),(0,0)),mode='reflect',reflect_type='odd');return np.stack([np.convolve(q[:,i],np.exp(-.5*(np.arange(-3*k,3*k+1)/k)**2)/np.exp(-.5*(np.arange(-3*k,3*k+1)/k)**2).sum(),'valid') for i in(0,1)],1)
def bridge(s,img,t,ss):
    """The profile's outline along the bridge and the mouth: it grows thinner as the far side comes out behind it."""
    if s.out(t)>.999:return
    for c,_,thick,goes in CUTS.values():
        l=np.linspace(0,1,60);w=LINE*np.interp(l,np.linspace(0,1,len(thick)),thick)*(1-s.out(t))**np.interp(l,np.linspace(0,1,len(goes)),goes)
        c=evenly(c,60);d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];d=np.stack([d[:,1],-d[:,0]],1);inner=c+d*w[:,None];c=c-d*np.minimum(1,w)[:,None];uv,pos=s.edge(t);p=np.vstack([soft(through(uv,pos,c)),soft(through(uv,pos,inner))[::-1]])*ss
        q,x0,y0=fill(p,img.shape,2);q=q[...,None];b=img[y0:y0+q.shape[0],x0:x0+q.shape[1]];b*=1-q;b+=q*np.float32([.018,.014,.016,1])[:b.shape[2]]
# The lash line of the open eye and of the closed one (upper and lower side) and the way round under the open eye, in the drawing's square.
LASH={'press':[dict(uo=[(779,457),(785,454),(792,452.5),(800,451.8),(810,453),(820,456),(830,462),(840,470),(848,481),(855,495),(860,512),(861.5,524),(861,530)],lo=[(779,458),(785,462),(792,464),(803,463.5),(812,466),(820,470),(830,477),(838,486),(845,497),(852,510),(856,521),(858,528),(860,531)],
  uc=[(773,551),(779,547.8),(790,549.5),(800,550),(810,549.5),(820,547.5),(830,544),(840,539),(850,533.5),(859,531)],lc=[(773,552),(779,558.5),(790,561),(800,562),(810,561.2),(820,559),(830,555),(840,550),(850,542),(859,532)],
  rim=[(773,553),(776,560),(782,568),(788,574),(800,572),(812,568.5),(825,565),(838,560.5),(850,557),(858,548),(861,534)])],
 '22.95':[dict(uo=[(567,535),(573,529),(580,524.5),(590,520.5),(600,519),(610,518.5),(620,519.5),(630,522.5),(640,527),(650,534),(660,545),(668,558),(673,575),(675,592),(675,600)],lo=[(567,536),(573,539),(582,539),(590,533),(600,530.5),(610,530),(620,531.5),(630,535),(640,540.5),(648,547),(656,556),(662,567),(668,585),(670,600)],
  uc=[(570,626),(576,620.5),(585,621.5),(595,622.5),(605,622.5),(615,621.5),(625,619.5),(635,616),(645,611),(655,605),(665,598),(675,595),(682,594.5)],lc=[(570,627),(578,632),(588,635.5),(600,637),(612,635.5),(624,632.5),(636,628),(648,621.5),(660,612.5),(672,603),(682,595.5)],
  rim=[(570,628),(573,636),(580,646),(590,655),(600,660),(612,650),(625,641),(640,633),(655,626),(668,619),(680,611),(684,598)]),
  dict(uo=[(440,576),(445,570),(450,565),(455,562),(460,562.5),(466,565),(470,573),(472,583)],lo=[(440,577.5),(444.5,581.5),(450,582),(455,576.5),(459,574.5),(463,576.5),(466,584),(470,596)],
  uc=[(434,641),(439,639),(443.5,637),(447,641),(452,644.5),(458,646.5),(464,646.5),(470,645.5)],lc=[(434,642.5),(439,646),(445,649),(450,653.5),(454,656),(460,658.5),(465,656),(470,650)],
  rim=[(434,643),(441,652),(447,659),(453,662),(457,660),(462,655),(467,649)],at=(3,0,3,0))],
 '23.22':[dict(uo=[(701.5,514),(706,509.5),(715,505),(727,502),(738,501.5),(748,503),(758,507),(768,512.5),(777,520),(785,529),(792,542),(796,555),(799,570),(799,582),(797,592)],lo=[(702,516),(705,518),(712,519),(718,518.5),(725,515.5),(737,514),(748,516),(758,519.5),(768,526),(777,535),(784,548),(789,561),(792,575),(793,588),(795,595)],
  uc=[(690.5,610),(695.5,606),(703,607.5),(715,609.5),(728,609.5),(740,608),(755,604),(768,600),(780,594.5),(790,589.5),(800,587),(808.5,586.5)],lc=[(690.5,611.5),(698,617),(708,621),(718,623.5),(730,624),(743,622.5),(757,618.5),(770,612.5),(782,607),(793,600.5),(802,593),(809,588)],
  rim=[(690.5,613),(694,622),(700,634),(708,643),(717,648.5),(728,642),(742,634),(756,626.5),(770,620),(785,614),(800,609.5),(811,606),(811,590)]),
  dict(uo=[(514,538),(520,532),(527,526.5),(534,524),(541,524.5),(548,528),(556,534),(563,542),(569,555),(573,568),(575.5,580),(576.5,592)],lo=[(514,540),(519,542.5),(526,544),(531,538),(536,535.5),(542,535.5),(549,540),(556,547.5),(562,558),(567,570),(570,583),(573,592)],
  uc=[(504,613),(507,611),(512,609.5),(516,608),(521,611.5),(528,616),(536,619.5),(545,621),(555,621.5),(565,620.5),(572,619),(577,620)],lc=[(504,614),(509,617.5),(515,621),(522,625),(530,630),(538,632.5),(547,633.5),(556,633),(565,631),(572,628),(577,624)],
  rim=[(504,616),(508,626),(520,633),(532,640),(545,648),(556,648.5),(562,643),(570,636),(577,627)],at=(3,1,3,0))]}
LASH[twin.PROFILE]=LASH['22.95'][:1]
def evenly(c,n):c=np.array(c,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];u=np.linspace(0,d[-1],n);return np.stack([np.interp(u,d,c[:,i]) for i in(0,1)],1)
PLAIN=lay,fill
MARKS={'press':(782,534,818,545)}         # a short line on the closed lid, close above the lashes: on the half open one it would lie on them, so it only comes as the eye shuts
@flat
def close(s,k,f,light='night',eyes=None):
    """The lids of drawing k when they are down by f. The lash line is one stroke on its way from the open eye's to the closed one's; the lid's
    skin is stretched between it and the open lash line's place; from below the skin comes up a little at the end. The line under the eye stays."""
    x=s.paint(k,'lids',light)
    if f>.9985:return x
    def cover(p,blur=0):
        m=np.zeros((2048,2048),np.float32);q,x0,y0=fill(p,m.shape);m[y0:y0+q.shape[0],x0:x0+q.shape[1]]=q;return (smooth(np.clip(cv2.GaussianBlur(m,(0,0),blur)*2-1,0,1)) if blur else m)[...,None]
    if ('skin',k,light) not in s.tex:
        # the closed lids without their lash line: the line comes as a stroke, the skin must not carry a second one
        z=x.copy()
        for e in LASH[k]:
            m=cover(np.vstack([evenly(e['uc'],49),evenly(e['lc'],49)[::-1]]))[...,0];m=(cv2.dilate(m,np.ones((9,9)))>.05).astype(np.uint8);ys,xs=np.nonzero(m);a,b,c,d=xs.min()-14,ys.min()-14,xs.max()+14,ys.max()+14;q=x[b:d,a:c];h=m[b:d,a:c]|(q[...,3]<.9).astype(np.uint8);l=q[...,:3].mean(2);dark=cv2.dilate((l<.8*np.median(l[(h==0)])).astype(np.uint8),np.ones((5,5)));i=cv2.inpaint((q[...,:3]*255+.5).clip(0,255).astype(np.uint8),h|dark,4,cv2.INPAINT_TELEA).astype(np.float32)/255;w=cv2.GaussianBlur(h.astype(np.float32),(0,0),1.)[...,None]*h[...,None]
            z[b:d,a:c,:3]=q[...,:3]*(1-w)+i*q[...,3:]*w
        s.tex['skin',k,light]=z
        if k in MARKS:x0,y0,x1,y1=MARKS[k];b=z.copy();v=np.linspace(0,1,y1-y0)[:,None,None];b[y0:y1,x0:x1]=z[y0-1:y0,x0:x1]*(1-v)+z[y1:y1+1,x0:x1]*v;s.tex['bare',k,light]=b
    skin=s.tex['skin',k,light]
    if k in MARKS and f<.95:m=smooth(float(np.clip((f-.5)/.45,0,1)));skin=skin*m+s.tex['bare',k,light]*(1-m)
    r=np.zeros_like(x);wide=lambda c,l,r:np.vstack([c[:1]-[[l,0]],c[:1]-[[l/2,0]],c,c[-1:]+[[r/2,0]],c[-1:]+[[r,0]]]);v=np.linspace(0,1,17)[:,None,None];g=smooth(np.clip((f-.45)/.55,0,1))
    for e in eyes or LASH[k]:
        tl,tr,pl,pr=e.get('at',(5,5,11,8));e={a:evenly(c,49) for a,c in e.items() if a!='at'};up=(1-f)*e['uo']+f*e['uc'];lo=(1-f)*e['lo']+f*e['lc'];mid=(up+lo)/2;d=np.gradient(e['uo'],axis=0);d/=np.linalg.norm(d,axis=1)[:,None];top=soft(e['uo']+np.stack([d[:,1],-d[:,0]],1)*5.5)
        T,P,C=wide(top,tl,tr),wide(mid,pl,pr),wide((e['uc']+e['lc'])/2,pl,pr);o=np.zeros_like(x);lay(o,skin,T+(C-T)*v,T+(P-T)*v,1);o*=cover(np.vstack([T,(P+[0,4])[::-1]]),2.2)
        if g>0:q=skin*cover(np.vstack([e['rim']+(mid-e['rim'])*g,(e['rim']+[0,1.5])[::-1]]));o=o*(1-q[...,3:])+q;l=x[...,:3].mean(2);q=x*(np.clip((.72*np.median(l[(x[...,3]>.99)])-l)/.06,0,1)[...,None]*cover(np.vstack([e['rim']-[0,5],(e['rim']+[0,8])[::-1]]))*g*(tl==5));o=o*(1-q[...,3:])+q      # the line under the eye stays as it is painted
        m=cover(np.vstack([e['uc'],e['lc'][::-1]]))[...,0]>.99;ink=np.median(x[m][:,:3],0);q=cover(np.vstack([up,lo[::-1]]));o=o*(1-q)+np.dstack([q*ink*(.3+.7*f),q]);r=r*(1-o[...,3:])+o
    return r
def lines(s,k,light='night'):
    """For every eye: upper edge of its opening, lower rim, and the lash line of the closed lid (its upper and lower side), as curves."""
    if ('lines',k) in s.tex:return s.tex['lines',k]
    x=s.paint(k,'lids');e=s.paint(k,'eye-opening')[...,3];dark=(x[...,:3].max(2)<.16)&(x[...,3]>.9);n,L,R,_=cv2.connectedComponentsWithStats((x[...,3]>.3).astype(np.uint8));r=[]
    for i in range(1,n):
        a,b,w,h,m=R[i]
        if m<400:continue
        o=[];q=[]
        for c in range(a,a+w):
            y=np.nonzero(e[b-20:b+h+20,c]>.5)[0]
            if len(y)>12:o.append((c,y[0]+b-20,y[-1]+b-20))
            y=np.nonzero(dark[b+h*45//100:b+h,c]&(L[b+h*45//100:b+h,c]==i))[0]
            if len(y)>4:
                g=np.split(y,np.nonzero(np.diff(y)>1)[0]+1);g=max(g,key=len)
                if 5<=len(g)<=24:q.append((c,g[0]+b+h*45//100,g[-1]+b+h*45//100))
        o,q=np.array(o,float),np.array(q,float);m=(a+w/2);u=lambda v:(v-m)/(w/2)
        def fit(x,y,d=3):
            k=np.ones(len(x),bool)
            for _ in range(5):
                c=np.polyfit(u(x[k]),y[k],d);z=np.abs(np.polyval(c,u(x))-y);k=z<max(2.,2.5*np.median(z[k]))
            return c
        r.append(dict(box=(a,b,w,h),mid=m,half=w/2,left=o[0,0],right=o[-1,0],up=fit(o[:,0],o[:,1],4),rim=fit(o[:,0],o[:,2],3),la=fit(q[:,0],q[:,1]),lb=fit(q[:,0],q[:,2]),x0=q[0,0],x1=q[-1,0]))
    s.tex['lines',k]=r;return r
@flat
def shut(s,k,f,light='night'):
    """The lids of drawing k when they are down by f: the lash line runs from the eye's upper edge to its place in the closed drawing, the
    skin comes after it, and the lower rim comes a little up to meet it."""
    x=s.paint(k,'lids',light)
    if f>.999:return x
    o=np.zeros_like(x)
    for e in lines(s,k):
        a,b,w,h=e['box'];X,Y=np.meshgrid(np.arange(a,a+w,dtype=np.float32),np.arange(b,b+h,dtype=np.float32));u=(np.clip(X,e['left'],e['right'])-e['mid'])/e['half'];c=lambda n:np.polyval(e[n],u);up,rim,la,lb=c('up'),c('rim'),c('la'),c('lb');v=(X-e['mid'])/e['half'];lash=np.polyval(e['la'],np.clip(v,-1,1));rim=np.maximum(rim,lb)
        edge=up+(la-up)*f;low=lb+(1-f)*(rim-lb)*np.clip((X-e['left']+4)/16,0,1)*np.clip((e['right']+4-X)/16,0,1);thick=lb-la
        y=np.where(Y<=edge+thick+1,np.where(Y>up-2,Y+(la-edge),Y+np.clip((Y-b)/np.maximum(up-2-b,1),0,1)**3*(la-edge)*0),Y-(low-lb))
        q=cv2.remap(x[b:b+h,a:a+w],(X-a).astype(np.float32),(y-b).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0));m=np.clip(edge+thick+1.5-Y,0,1)+np.clip(Y-low-.5,0,1)
        inside=x[b:b+h,a:a+w,3];o[b:b+h,a:a+w]+=q*(np.clip(m,0,1)*inside)[...,None]
    return o
class Arm:
    """His right arm through several drawings: each is carried by the grey arm (shoulder, elbow, paw and the way the paw points), and between
    two of them the shape goes over from the one to the other, while the paint changes at one picture."""
    L=.115
    def __init__(s,pair,refs,links):
        s.p,s.refs,s.links=pair,refs,[];Z={}
        for a,b,t0,t1,at in links:
            back=not os.path.exists('%s/twins/%s-%s.npz'%(here,a,b));k='%s-%s'%((b,a) if back else (a,b))
            if k not in Z:z=np.load('%s/twins/%s.npz'%(here,k));p=np.stack(np.meshgrid(z['arm-far xs'],z['arm-far ys']),-1).astype(float);Z[k]=(p,p+z['arm-far D'])
            s.links.append((a,b,t0,t1,at)+(Z[k][::-1] if back else Z[k]))
    def marks(s,t):
        g=Body(t);r=np.array(g.p['right'],float);f=np.array(g.p['finger'],float);d=np.array(g.O['paw right'][1])[:3,0];d=d/np.linalg.norm(d);u=smooth(np.clip(np.linalg.norm(f)/.09,0,1));d=d*(1-u)+(f/max(1e-9,np.linalg.norm(f)))*u
        a,b=np.array(path.spot(g.c,r),float),np.array(path.spot(g.c,r+d*.02),float);b=a+(b-a)/np.linalg.norm(b-a)*s.L*1000*g.lay()[0];return [g.at('arm right shoulder'),g.at('arm right elbow'),g.at('paw right'),b]
    # From the reach to the way home there are up to four drawings: the hanging paw (21.30), the one that closes (half), the relaxed one (loose) and the one
    # that hooks behind the lever (hook). The shape is a mixture of neighbours, the paint that of the nearest, layer by layer. HOLD is the place on the paw that
    # takes hold of the lever: there the movement holds the arm, which is only shifted and turned.
    ALL=('21.30','half','loose','hook');HOLD=np.array([293.5,661.]);HANGS=np.array([493.7,820.6]),4.16      # HOLD on the hanging paw, and its turn against the others
    OPENS={('21.30','half'):(21.30,21.47),('half','loose'):(21.42,21.60),('21.30','loose'):(21.34,21.62),('loose','hook'):(21.58,21.88)}
    SHUTS={('loose','hook'):(22.16,22.44),('half','loose'):(22.32,22.50),('21.30','half'):(22.44,22.62),('21.30','loose'):(22.34,22.62)}
    TILT=PCHIP([21.55,21.78,22.0,22.0833,22.24,22.62],[0.,7.,0.,2.,9.,0.])      # degrees the paw is turned about HOLD, finger up: over the lever, down behind it, off it again
    # The two back fingers close by themselves, before the thumb: the hanging ones (left of the first finger, behind it) go in behind it, and from behind it, on
    # its other side, the curled ones come out. Their paint changes while the first finger hides them. HIDES: from each pair to its place behind the finger, in 21.30 and in loose.
    CURL=(21.27,21.52),(22.36,22.60)
    HIDES={'21.30':(((530,775),(500,805),(475,838),(460,868),(470,822),(497,824)),((538,806),(512,826),(494,846),(482,862),(500,832),(508,838)),((338,618),(306,634),(286,656),(276,674),(292,642),(300,648))),
     'loose':(((345,645),(322,676),(294,712),(322,708),(282,680),(338,676)),((530,812),(508,834),(484,862),(492,860),(496,840),(506,842)),((332,622),(302,642),(278,676),(286,674),(290,650),(300,652)))}
    def hidden(s,k,v,i):
        c=np.array(s.HIDES[k][0],float);return (np.c_[v.reshape(-1,2),np.ones(v.size//2)]@np.linalg.lstsq(np.c_[c,np.ones(len(c))],np.array(s.HIDES[k][1+i],float),rcond=None)[0]).reshape(v.shape)
    def fingers(s,t):
        """The two back fingers: (drawing, net, where it lies)."""
        u=ease(*s.CURL[0],t) if t<22.05 else 1-ease(*s.CURL[1],t);w,k=s.shares(t);r=s.HANGS[1];z=.838*np.exp(-1j*np.radians(r));o=s.HOLD@[1,1j];h=s.HANGS[0]@[1,1j];ri=lambda q:np.stack([q.real,q.imag],-1)
        into=lambda v:ri((v@[1,1j]-h)/z+o);outof=lambda v:ri((v@[1,1j]-o)*z+h);mix=lambda V:sum(x*s.carry(d,v,t) for x,d,v in zip(w,s.row,V) if x>0);J=s.row.index('loose')
        if u<.5:
            k='21.30';p=s.net[k,'curled'][0];P=[p]+[into(p)]*(len(s.row)-1);H=[s.hidden(k,p,0)]+[s.hidden(k,p,1)]*(len(s.row)-1);e=smooth(2*u)
        else:
            if k not in('loose','hook') or (k,'curled') not in s.net:k='loose'
            p,V=s.net[k,'curled'];P=[outof(V[J])]+list(V[1:]);H=[s.hidden('loose',V[J],0)]+[s.hidden('loose',V[J],1)]*(len(s.row)-1);e=smooth(2-2*u)
        return k,p,(1-e)*mix(P)+e*mix(H)
    def nets(s):
        """Where every point of each paint lies in the other drawings: {(drawing, layer): (its net, [the net in every drawing])}."""
        from scipy.interpolate import LinearNDInterpolator as LIN,NearestNDInterpolator as NEAR
        has=lambda a,b:os.path.exists('%s/twins/%s-%s.npz'%(here,a,b));s.row=[k for k in s.ALL if k!='half'];s.row=[k for k in s.row if k!='hook' or has('loose','hook')]
        Z=[np.load('%s/twins/%s-%s.npz'%(here,a,b)) for a,b in zip(s.row,s.row[1:])];grid=lambda z,n:np.stack(np.meshgrid(z[n+' xs'],z[n+' ys']),-1).astype(float);O={}
        def on(z,n,v):xs,ys,D=[z[n+' '+k] for k in('xs','ys','D')];h=float(xs[1]-xs[0]);return v+cv2.remap(D.astype(np.float32),((v[...,0]-xs[0])/h).astype(np.float32),((v[...,1]-ys[0])/h).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        def off(z,n,v):p=grid(z,n);q=p+z[n+' D'];e=LIN(q.reshape(-1,2),(p-q).reshape(-1,2))(v.reshape(-1,2));e=np.where(np.isfinite(e),e,NEAR(q.reshape(-1,2),(p-q).reshape(-1,2))(v.reshape(-1,2)));return v+e.reshape(v.shape)
        for i,k in enumerate(s.row):
            for n in('curled','tip','arm-far'):
                m='curled' if n=='curled' else 'arm-far';V=[None]*len(s.row)
                if n=='tip' and k!='hook':continue
                if (k,n)==('21.30','curled'):x0,y0,x1,y1=twin.box(twin.read(k,n)[...,3],8);p=np.stack(np.meshgrid(np.linspace(x0,x1,14),np.linspace(y0,y1,14)),-1);O[k,n]=p,[p];continue
                p=grid(Z[i],m) if i<len(Z) and m+' D' in Z[i] else grid(Z[-1],m)+Z[-1][m+' D'] if i==len(Z) and m+' D' in Z[-1] else None
                if p is None:x0,y0,x1,y1=twin.box(twin.read(k,n)[...,3],8);p=np.stack(np.meshgrid(np.linspace(x0,x1,14),np.linspace(y0,y1,14)),-1)
                V[i]=p
                for j in range(i+1,len(V)):V[j]=on(Z[j-1],m,V[j-1]) if m+' D' in Z[j-1] else V[j-1]
                for j in range(i-1,-1,-1):V[j]=off(Z[j],m,V[j+1]) if m+' D' in Z[j] else V[j+1]
                O[k,n]=p,V
        return O
    def shares(s,t):
        """How much of every drawing is in the shape, and whose paint shows."""
        w=[1-ease(*s.SHUTS[k],t) if t>22.05 else ease(*s.OPENS[k],t) for k in zip(s.row,s.row[1:])];o=[];r=1.
        for x in w:o.append(r*(1-x));r*=x
        return o+[r],s.row[sum(x>=.5 for x in np.minimum.accumulate(w))]
    def stiff(s,k,v,t):
        g=Body(t);f=np.array(path.spot(g.c,s.m.point(t)),float);a=np.radians(float(s.TILT(np.clip(t,21.55,22.62))));o=s.HOLD
        if k=='21.30':o,b=s.HANGS;a+=np.radians(b)*ease(21.30,21.70,t)*(1-ease(22.30,22.62,t))
        z=(v-o)@[1,1j]*np.exp(1j*a);p=f+g.lay()[0]*np.stack([z.real,z.imag],-1)
        if k=='21.30':return p
        # At the furthest reach the shoulder comes out from under the scarf: only the upper arm, beyond the elbow, grows by what is missing there.
        e=(s.END-o)@[1,1j]*np.exp(1j*a);e=g.at('arm right shoulder')-f-g.lay()[0]*np.array([e.real,e.imag]);x=e[0]/g.lay()[0]+s.SPARE;x=8*np.log1p(np.exp(np.clip(x/8,-40,40)));w=np.clip((v[...,0]-700)/170,0,1);p[...,0]+=g.lay()[0]*x*w*w*(3-2*w);return p
    END=np.array([925.9,666.6]);SPARE=20.
    def carry(s,k,v,t):
        if k in('half','loose','hook'):return s.stiff(k,v,t)
        T=s.refs[k];c=ease(21.24,21.46,t) if k=='21.30' and t<22 else 0      # on its way over the keyboard the hanging paw too keeps its size
        p=twin.similar(s.marks(T),s.marks(t),Body(T).film(v).reshape(-1,2)).reshape(v.shape);return (1-c)*p+c*s.stiff(k,v,t) if c else p
    def at(s,t):
        """What is painted at this moment, from the back: (drawing, layer, its net, where the net lies)."""
        if t<s.links[0][2]:
            if not hasattr(s,'net'):s.net=s.nets();s.m=[m for m in moves.moves('wide' if size[0]>size[1] else 'tall') if isinstance(m,moves.press.Press)][0]
            w,k=s.shares(t);b=s.fingers(t);return [(b[0],'curled')+b[1:]]+[(k,'front' if k=='21.30' else n,s.net[k,n][0],sum(x*s.carry(d,v,t) for x,d,v in zip(w,s.row,s.net[k,n][1]) if x>0)) for n in('tip','arm-far') if (k,n) in s.net]
        i=max([0]+[i for i,l in enumerate(s.links) if t>=l[2]]);a,b,t0,t1,at,p,q=s.links[i];w=ease(t0,t1,t)
        if w<=0:pos=s.carry(a,p,t)
        elif w>=1:pos=s.carry(b,q,t)
        else:pos=(1-w)*s.carry(a,p,t)+w*s.carry(b,q,t)
        return [(b,'arm-far',q,pos) if t>=at-1e-6 else (a,'arm-far',p,pos)]
    # Where the hanging paw's first finger is cut from the two others there is no line in the painting. As they go in behind it, its crease grows on up to the outline.
    CREASE=np.array([(505.,815.),(517.5,803.7),(526.,790.),(534.,776.),(543.,762.5),(554.,751.5),(568.,743.7),(585.,738.3)])
    def crease(s,t):
        u=ease(21.275,21.365,t) if t<22.05 else 1-ease(22.50,22.59,t);k=round(u*24)
        if not k:return None
        if k not in s.lines:
            c=s.CREASE;h=(len(c)-1)*k/24;q=np.linspace(0,h,160);c=PCHIP(range(len(c)),c)(q);m=np.zeros((2048*2,2048*2),np.uint8)[:1800,:1200]
            for (x,y),z in zip(c,q):cv2.circle(m,(round(x*32),round(y*32)),round(32*3.1*min(1.,.25+(h-z)/2.2+(k==24))*min(1.,.45+z/1.5)),255,-1,cv2.LINE_AA,4)      # it ends in a point as long as it grows
            m=cv2.resize(m,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);x=np.zeros((2048,2048,4),np.float32);x[:900,:600,3]=m/np.float32(255);x[...,:3]=x[...,3:]*np.float32([.012,.010,.018]);s.lines[k]=x
        return s.lines[k]
    lines={}
    def draw(s,img,t,ss):
        L=s.at(t);last=max([i for i,l in enumerate(L) if l[1] in('tip','curled')],default=-1)
        for i,(k,n,uv,pos) in enumerate(L):
            lay(img,s.p.lit(k,n,t),uv,pos,ss)
            if n=='front' and s.crease(t) is not None:lay(img,[(s.crease(t),1.,1.)],uv,pos,ss)
            if i==last and s.brass and 21.7<t<22.5:s.brass.lever(img,t,ss)      # what is behind the lever is covered by it
    brass=None
def through(uv,pos,q):
    """Points of the drawing into the film, by the net."""
    u=uv.reshape(-1,2);v=pos.reshape(-1,2);d=((q.reshape(-1,1,2)-u)**2).sum(-1);k=np.argsort(d,1)[:,:9];r=[]
    for i,j in enumerate(k):A=np.c_[u[j],np.ones(9)];r.append(np.r_[q.reshape(-1,2)[i],1]@np.linalg.lstsq(A,v[j],rcond=None)[0])
    return np.array(r).reshape(q.shape)
DRAWN=.18                                # and it is drawn back under the lip by this share, as in the closed mouth
SHUTS=36                                 # degrees
TILT=.3                                  # how much the pencil turns with the paw on the way between two drawings; the rest he keeps upright in his fingers
MOUTH=np.array([706.,618.]),(5.06,5.225)       # the open mouth of k-tap: its corner, and when it closes
def skin(J,Q,p,k):
    """Points p of a drawing, whose limb has the joints J there, when the joints lie at Q: along every bone stretched as it is, across it as wide as painted (times k)."""
    J,Q=np.array(J,float),np.array(Q,float);n=len(J)-1;D=np.diff(J,axis=0);L=np.linalg.norm(D,axis=1);D=D/L[:,None];E=np.diff(Q,axis=0);M=np.linalg.norm(E,axis=1);E=E/np.maximum(M,1e-6)[:,None];o=0;rest=1.
    for i in range(n):
        g=0.
        if i<n-1:b=D[i]+D[i+1];b/=np.linalg.norm(b);r=min(45.,.45*L[i],.45*L[i+1]);g=smooth(np.clip(((p-J[i+1])@b)/(2*r)+.5,0,1))
        a=(p-J[i])@D[i];c=(p-J[i])@np.array([-D[i][1],D[i][0]]);x=np.where(a<0,a*k,np.where(a>L[i],M[i]+(a-L[i])*k,a*M[i]/L[i]));q=Q[i]+x[...,None]*E[i]+(c*k)[...,None]*np.array([-E[i][1],E[i][0]]);w=rest*(1-g);o=o+q*np.asarray(w)[...,None];rest=rest*g
    return o
def touch(img,x,c,m,at,k,v,ss,memo={}):
    """The shadow of a paw that lies on the wood: its own shape, soft, a little below it and away from the lamp. x: the arm's paint, c: the point of it that lies at `at` in the film, m: the middle of the paw."""
    if v<.004:return
    if id(x) not in memo:
        X,Y=np.meshgrid(np.arange(2048,dtype=np.float32),np.arange(2048,dtype=np.float32));w=smooth(np.clip((175-np.hypot(X-m[0],Y-m[1]))/70,0,1));a=x[...,3]*w;a=.55*cv2.GaussianBlur(a,(0,0),9)+.22*cv2.GaussianBlur(a,(0,0),24);memo[id(x)]=np.dstack([a*.03,a*.02,a*.02,a]).astype(np.float32)
    g=np.stack(np.meshgrid(np.linspace(m[0]-250,m[0]+250,9),np.linspace(m[1]-250,m[1]+250,9)),-1);lay(img,[(memo[id(x)],v,1.)],g,(g-np.array(c,float)+[9,15])*k+at,ss)
class Chain:
    """An arm of move 1 through several drawings. Shoulder with the trunk, then bone by bone: the grey arm gives how it turns and how far it points away
    from the eye, the drawings give the angle and the length it is painted with. refs: drawing -> (its time, names of its joints)."""
    def __init__(s,w,grey,refs,links,body,nets,paw=None,pin=None,cover=None,calm={}):
        s.w,s.grey,s.links,s.body,s.nets,s.paw,s.pin,s.cover,s.calm=w,grey,links,body,nets,paw,pin,cover,calm;s.own=();s.J={};s.off={};s.T={};s.tex={}
        for k,(T,names) in refs.items():
            P=twin.points(k);J=np.array([P[n] for n in names],float);h,l=s.bow(T);d=np.diff(J,axis=0);H=np.arctan2(d[:,1],d[:,0]);L=np.linalg.norm(d,axis=1);s.J[k]=J;s.T[k]=T;s.off[k]=((H[:2]-h+np.pi)%(2*np.pi)-np.pi,L[:2]/l,H[2] if paw else (H[2]-H[1]+np.pi)%(2*np.pi)-np.pi,L[2])
    def bow(s,t):g=Body(t);P=np.array([g.at(n) for n in s.grey]);d=np.diff(P,axis=0);return np.arctan2(d[:,1],d[:,0]),np.linalg.norm(d,axis=1)/g.lay()[0]
    def at(s,t):
        i=max([0]+[i for i,l in enumerate(s.links) if t>=l[2]]);l=s.links[i];return l[:5],(l[5](t) if len(l)>5 else ease(*l[2:4],t))
    def joints(s,t):
        (a,b,t0,t1,at),u=s.at(t);g=Body(t);k=g.lay()[0];h,l=s.bow(t);A,B=s.off[a],s.off[b];mix=lambda x,y:(1-u)*x+u*y;P=PARTS['trunk'];T=[g.at(x) for x in P];r=0
        for d,m in s.body(t):K=Body(s.T[d]);r=r+m*twin.similar([K.at(x) for x in P],T,K.film(s.J[d][:1]))[0]
        turn=lambda x,y,v:x+v*((y-x+np.pi)%(2*np.pi)-np.pi);H=[h[i]+turn(A[0][i],B[0][i],u) for i in(0,1)];L=[l[i]*mix(A[1][i],B[1][i])*k for i in(0,1)];Q=[r]
        if (a,b) in s.calm:
            f=s.calm[a,b];x,y=[np.diff(s.J[d],axis=0) for d in(a,b)]
            for i in(0,1):m=turn(np.arctan2(x[i][1],x[i][0]),np.arctan2(y[i][1],y[i][0]),u);H[i]=m+f*((H[i]-m+np.pi)%(2*np.pi)-np.pi);z=mix(np.linalg.norm(x[i]),np.linalg.norm(y[i]))*k;L[i]=z+f*(L[i]-z)
        for i in(0,1):Q.append(Q[-1]+L[i]*np.array([np.cos(H[i]),np.sin(H[i])]))
        if s.pin:       # the paw lies on the edge of the desk and stays there
            d,(p0,p1,p2,p3),e=s.pin;K=Body(s.T[d]);v=ease(p0,p1,t)*(1-ease(p2,p3,t));f=lambda b:np.array(path.spot(b.c,np.array(e)),float);goal=f(g)+(K.film(s.J[d][2])-f(K))*k/K.lay()[0];m=(goal-Q[2])*v;Q[2]=Q[2]+m;Q[1]=Q[1]+m*.5
        p=turn(A[2],B[2],s.paw(a,b,t) if s.paw else u);p=p if s.paw else H[1]+p;Q.append(Q[2]+mix(A[3],B[3])*k*np.array([np.cos(p),np.sin(p)]));return np.array(Q),u,k
    def place(s,p,q,t):
        (a,b,_,_,at),_=s.at(t);Q,u,k=s.joints(t)
        if b in s.own and t>=at:return skin(s.J[b],Q,q,k)       # the drawings changed while the paw was out of sight: from there on it has its own shape
        return (1-u)*skin(s.J[a],Q,p,k)+u*skin(s.J[b],Q,q,k)
    def paint(s,k,n):
        if (k,n) not in s.tex:x=twin.load(k,n).copy();x[...,:3]*=x[...,3:];s.tex[k,n]=x
        return s.tex[k,n]
    def draw(s,n,img,t,ss):
        (a,b,t0,t1,at),u=s.at(t);k=b if t>=at else a
        if n=='pencil':
            Q,u,z=s.joints(t);R=[];h=np.arctan2(*(Q[3]-Q[2])[::-1])
            for d in(a,b):P=twin.points(d);o,e=[np.array(P[x],float) for x in('pencilTop','pencilTip')];l=np.linalg.norm(e-o);v=(e-o)/l;g=((s.J[d][3]-o)@v)/l;R.append((o,v,l,g,skin(s.J[d],Q,(o+v*l*g)[None],z)[0],np.arctan2(v[1],v[0])-np.arctan2(*(s.J[d][3]-s.J[d][2])[::-1])))
            A,B=R;f=A[5]+u*((B[5]-A[5]+np.pi)%(2*np.pi)-np.pi)+h;z0=[np.arctan2(v[1],v[0]) for v in(A[1],B[1])];e=z0[0]+u*(z0[1]-z0[0]);f=e+TILT*((f-e+np.pi)%(2*np.pi)-np.pi);l=((1-u)*A[2]+u*B[2])*z;g=(1-u)*A[3]+u*B[3];c=(1-u)*A[4]+u*B[4];d=np.array([np.cos(f),np.sin(f)]);m=np.array([-d[1],d[0]]);o,v,L=(A if k==a else B)[:3];w=np.array([-v[1],v[0]]);x,y=np.meshgrid(np.linspace(-.08,1.08,9),np.linspace(-30,30,3))
            lay(img,s.paint(k,n),o+(x*L)[...,None]*v+y[...,None]*w,c+((x-g)*l)[...,None]*d+(y*z)[...,None]*m,ss);return
        p,q=s.nets(n,a,b)
        if k in s.own:                  # its own shape, on an even grid
            if (k,n,'grid') not in s.tex:x0,y0,x1,y1=twin.box(s.paint(k,n)[...,3],12);s.tex[k,n,'grid']=np.stack(np.meshgrid(np.linspace(x0,x1,60),np.linspace(y0,y1,24)),-1)
            p=q=s.tex[k,n,'grid']
        uv=p if k==a else q;pos=s.place(p,q,t);cut=None
        if s.cover and k!=s.cover[0] and k not in s.own:e=np.zeros((2048,2048,4),np.float32);e[...,3]=s.cover[1];cut=np.zeros(img.shape[:2],np.float32);lay(img,e,s.nets(n,s.cover[0],s.cover[0])[0],pos,ss,clip=cut)
        if s.pin and n!='pencil' and k==s.pin[0]:Q,_,z=s.joints(t);J=s.J[k];touch(img,s.paint(k,n),J[2],(J[2]+J[3])/2,Q[2],z,ease(5.49,5.56,t)*(1-ease(6.16,6.23,t)),ss)
        lay(img,s.paint(k,n),uv,pos,ss,cut=cut)
W=next(m for m in moves.moves('wide') if isinstance(m,moves.Window))
def turning(ta,tb):
    """How far each part is on its way from the one drawing to the other: by its own turn."""
    f=dict(head=W.head,scarf=W.chest,knot=W.chest,trunk=W.chest,tail=W.hips);f.update({'leg-near':W.hips,'leg-far':W.hips,'arm-near':W.chest,'arm-far':W.chest,'stool':W.hips});return lambda n,t:(f[n](t)-f[n](ta))/(f[n](tb)-f[n](ta))
def first():
    p=Pair('22.95','23.22',22.95,23.22,turning(22.95,23.22),SWAP.get('22.95-23.22',{}))
    p.fixed=dict(head=23.0-1e-6,trunk=23.2-1e-6)      # the face while the eyes are shut, the back when its stripe has gone to the edge
    p.belly={'trunk':(23.0667-1e-3,[(905,700),(905,1000),(920,1100),(930,1200),(940,1300),(950,1400),(965,1520)])}
    return p
BEND={'23.22':{'scarf':((848,745),105.,(-72.,30.))}}
def hump(a,b,c):return lambda t:ease(a,b,t)*(1-ease(b,c,t))
def raised(s,t):
    """How far his right paw is on its way up to the sill."""
    h=lambda t:(lambda g:(g.at('paw right')[1]-g.at('stool seat')[1])/g.lay()[0])(Body(t));return float(np.clip((h(s.ta)-h(t))/(h(s.ta)-h(24.2)),0,1))
still=lambda t:0.
LIMBS={'23.73p':{'leg-far':(['hipR','kneeR','ankleR','footR'],'leg-far',lambda s,t:s.way('leg-far',t),(still,lambda t:-14*hump(23.76,23.93,24.36)(t),lambda t:-14*hump(23.80,23.97,24.42)(t)),[(1010,1420),(1035,1490),(1090,1508),(985,1190),(1040,1165)]),'leg-near':(['hipL','kneeL','ankleL','footL'],'leg-near',lambda s,t:s.way('leg-near',t),None,None),
 'arm-far':(['shoulderR','elbowR','wristR','tipR'],'trunk',raised,None,None)}}
TURNS={'23.73p':{'tail':(23.7999,[(839,362),(817,367),(789,368),(756,380),(727,404),(708,434),(685,467),(674,505),(665,541),(663,577),(664,614),(670,649),(680,684),(694,719),(709,755),(719,791),(728,827),(734,864),(733,901),(741,938),(740,977),(737,1015),(735,1053),(732,1090),(745,1128),(744,1167),(748,1205),(745,1243),(758,1282)])}}
HEM=24.06                                # until here the band covers a little more of the cloth
ROOT=(24.15,24.40)                        # when the root of the tail comes out over his back
CURL={'23.73p':{'arm-near':lambda t:.62*ease(23.735,23.86,t)}}          # it closes on its way to the window's sill
BARE={'23.22':(23.2833,23.35,1000,876)}
OVER={'23.40e':{'leg-near':(23.5166,25)},'23.73p':{'scarf':23.9499}}         # (until, place): the foot is still over the edge of the seat (20) when the thigh is already behind his body (30)
def spin(a,b,gone={},come={},round_=()):
    """Two of the turn's later drawings."""
    p=Pair(a,b,*[float(twin.BASE.get(k,k)) for k in(a,b)],turning(*[float(twin.BASE.get(k,k)) for k in(a,b)]),SWAP.get(a+'-'+b,{}));p.gone=dict(gone);p.come=dict(come);p.drift=True;p.parts={'head':[k for k in PARTS['head'] if k!='head']};      # the middle of the skull is no point of the face: it would hold back the bridge of the nose
    p.over=OVER.get(a,{});p.bend={n:(np.array(c,float),r,np.array(o,float)) for n,(c,r,o) in BEND.get(a,{}).items()};p.bare=BARE.get(a);p.belly=TURNS.get(a,{});p.bones=LIMBS.get(a,{})
    for n in round_:
        p.round[n]={}
        for k in(a,b):x0,y0,x1,y1=twin.box(p.paint(k,n)[...,3],8);p.round[n][k]=np.stack(np.meshgrid(np.linspace(x0,x1,12),np.linspace(y0,y1,12)),-1)
    return p
SPIN={'23.22-23.40':lambda:spin('23.22','23.40',come={'mane-far':(-210,40)}),'23.40e-23.58':lambda:spin('23.40e','23.58',gone={'mane':(-90,0),'mane-far':(190,0)},round_=('knot','end-side','end-upper')),'23.58-23.73':lambda:spin('23.58','23.73',gone={'ear-near':(-70,90)},come={'mane-far':(50,-10)}),'23.73p-24.36':lambda:spin('23.73p','24.36')}
HEAD,REST_=(22.18,22.95),(22.16,22.90)          # when head and body go over from the press drawing to the one of 22.95
def press():
    """From the reach to the start of the turn: the approved press drawing, carried by the movement, and from 22.16 on its way to 22.95."""
    p=Pair('press',twin.PROFILE,CLICK,22.95,None,SWAP.get('press-22.95',{}));p.way=lambda n,t:ease(*(HEAD if OF.get(n,n)=='head' else REST_),t)
    p.arm=Arm(p,{'21.30':21.30,'22.95':22.95},LINKS);p.gone={'ear-far':(-550,89)};p.open=22.34;p.fixed={n:22.2-1e-6 for n in('head','pupils','lids','muzzle','nose')};p.swap=dict(p.swap,**p.fixed)      # the face goes over while the eyes are shut
    # The near pupil has its own place and size in the eye; the far one, new with the far eye, goes with the face.
    a,b,ra,rb=[np.array(v,float) for v in PUPIL];g=np.stack(np.meshgrid(np.linspace(-1.35,1.35,9),np.linspace(-1.35,1.35,9)),-1);p.net['pupils']=(a+g*ra,b+g*rb);calm(p);return p
def calm(p):
    """In and round the near eye the net follows the curves of the lids alone: what the picture itself pulled into place was too uneasy for fine lines."""
    L=LASH[p.a][0];A,B=[np.vstack([evenly(LASH[k][0][c],24) for c in('uo','uc','lc','rim')]) for k in(p.a,p.b)];u,q=p.net['head'];v=u.reshape(-1,2);d=np.sqrt(((v[:,None]-np.vstack([evenly(L[c],80) for c in('uo','uc','lc','rim')]))**2).sum(-1)).min(1);c=evenly(L['uo'],40);r=evenly(L['rim'],40)[::-1];inside=np.array([cv2.pointPolygonTest(np.vstack([c,r]).astype(np.float32),(float(x),float(y)),False)>=0 for x,y in v]);d[inside]=0
    w=1-smooth(np.clip((d-6)/26,0,1));i=w>0;z=q.reshape(-1,2).copy();z[i]=z[i]*(1-w[i][:,None])+twin.similar(A,B,v[i])*w[i][:,None];n=(u,z.reshape(q.shape))
    for k in('head','muzzle','eye-opening','lids'):p.net[k]=n
DOWN=(-5.,17.)                           # how far, in the press drawing
PUPIL=((792,524),(645,596),(22,40),(29.5,37))
LINKS=[('21.30','22.95',22.62,22.95,22.78)]
def best(p,name,rate=60,ss=1):
    """For every layer the picture at which its two drawings, bent to the same shape, differ least: there the paint changes over."""
    R={};N=int(round((p.tb-p.ta)*rate));T=[p.ta+i/rate for i in range(1,N+1) if p.ta+i/rate<p.tb]
    for n in ORDER:
        if n not in p.net or n in('stool','end-lower','eye-opening') or n in p.round or (n=='ear-far' and p.a=='press') or (n=='arm-far' and p.arm) or p.paint(p.a,n) is None or p.paint(p.b,n) is None:continue
        d=[]
        for t in T:
            pos=p.place(n,t);I=[]
            for k in(0,1):im=np.empty((size[1]*ss,size[0]*ss,3),np.float32);im[:]=(.3,.3,.3);lay(im,p.paint((p.a,p.b)[k],n),p.net[n][k],pos,ss);I.append(im)
            d.append(float(np.abs(I[0]-I[1]).sum()) if t>=p.ta+(.3 if p.a=='press' else 0) else 9e9)
        i=int(np.argmin(d));R[n]=T[i]-1e-6;print('%-12s %.3f  '%(n,T[i]),' '.join('%4.0f'%x for x in d if x<8e9),flush=True)
    R.update(p.fixed);R.update({n:R['head'] for n in('muzzle','lids','pupils','eye-opening')})
    J=dict(SWAP);J[name]=R;json.dump(J,open(here+'/twins/swap.json','w'),indent=1)
LASH['k-over']=[dict(uo=[(674,471),(677,468.5),(684,467),(692,466),(700,466),(708,467),(716,470),(724,474),(732,480.5),(740,490),(747,502),(752,516),(754.5,530),(753,545),(748,557),(746,560)],lo=[(674,472),(677,476),(682,478),(690,478.5),(696,478.5),(702,480),(710,483),(718,487),(726,493),(733,500),(740,511),(745,524),(748,538),(747,550),(744,560)],
  uc=[(672.5,574),(675,573.5),(680,574.5),(686,577),(692,578.5),(700,579),(706,577),(712,574),(718,569.5),(724,563),(730,557),(737,550),(743,545),(749,541.5),(753,539.5)],lc=[(673,576),(676,580),(680,583),(686,585.5),(692,586.7),(700,586.8),(707,584.5),(714,580.5),(721,575),(728,568),(735,561),(742,553.5),(748,547),(753,541)],
  rim=[(673,577),(677,583),(682,588.5),(688,592),(700,588.5),(712,581),(725,573.5),(738,567),(748,562.5),(752,552),(753.5,541)])]
def lash(f):return [{n:(f(np.array(c,float)) if n!='at' else c) for n,c in e.items()} for e in LASH['k-over']]
SLIDE=dict(lean=(5.10,5.59),back=(5.78,6.46),rests=7.)
NODES=[((819.1,893.2),(767.3,957.7)),((850.9,840.9),(745.5,888.2)),((821,843),(730.9,917.7)),((781.4,893.2),(746.4,989.5)),((784,931.8),(777.3,1010)),((733.6,998.6),(796.8,1091.4)),((833.2,938.6),(811.4,975.9)),((869,940),(835,947.3)),((900.9,886.4),(813.2,885.9)),((800.9,951.4),(803.2,1009.5)),((761.8,1002.3),(819.1,1072.3)),((762.3,1035),(842.7,1091.4)),((730.5,1063.6),(849.1,1172.3)),((789.5,1035),(859.1,1070)),((826.4,991.4),(847.7,1014.1))]
def even(p,q):
    """The top of the upper arm lies under the scarf in both drawings: there the picture gave the net nothing to hold on to and it folded. It goes on as the arm below it does."""
    x,y=p[...,0],p[...,1];i=(x>740)&(x<830)&(y>820)&(y<960);M=np.linalg.lstsq(np.c_[p[i],np.ones(i.sum())],q[i],rcond=None)[0];e=q-(p@M[:2]+M[2]);r=int(np.argmin(np.abs(y[:,0]-906)));f=lambda v:smooth(np.clip(v,0,1))
    w=(f((900-y)/50)*np.maximum(f((x-770)/50),f((825-y)/30)))[...,None];q=p@M[:2]+M[2]+(1-w)*e+w*e[r][None]
    # his circuit lines keep their corners; the outline stays where it was
    A,B=[np.array(v,float) for v in zip(*NODES)];c=max(cv2.findContours((twin.load('k-over','arm-near')[...,3]>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0][::28].astype(float);c=c[(c[:,1]>850)&(np.linalg.norm(c[:,None]-A[None],axis=-1).min(1)>16)]
    X=np.vstack([A,c]);D=np.vstack([B-through(p,q,A),0*c]);z=RBF(X,D,smoothing=2.)(p.reshape(-1,2)).reshape(p.shape);near=np.linalg.norm(p[...,None,:]-A,axis=-1).min(-1);return q+z*f((130-near)/70)[...,None]
def slide():
    """Move 1, from the keyboard to the page: two pairs for the body; arms, pencil and tail go their own way through more drawings."""
    Z=np.load(here+'/twins/slide.npz');T=SLIDE['rests'];SW=SWAP.get('slide',{})
    def pair(a,b,ta,tb,way):
        p=Pair(a,b,ta,tb,None,SW.get(a+'-'+b,{}));p.way=way;return p
    A=pair('k-tap','5.72',5.08,5.72,lambda n,t:ease(5.08,5.54,t) if OF.get(n,n)=='head' else ease(*SLIDE['lean'],t));B=pair('5.72','sit-page',5.72,T,lambda n,t:ease(*SLIDE['back'],t))
    M=twin.rigid('5.72');h=A.net['head'];LASH['5.72']=lash(lambda c:c@M[:,:2].T+M[:,2]);LASH['k-tap']=[{n:(through(h[1],h[0],c) if n!='at' else c) for n,c in e.items()} for e in LASH['5.72']]      # the same head
    t1=pair('5.72','6.15',5.72,6.15,lambda n,t:ease(5.76,6.13,t));t2=pair('6.15','sit-page',6.15,T,lambda n,t:ease(6.15,6.95,t))
    for q,a,b in((t1,'5.72','6.15'),(t2,'6.15','sit-page'),(A,'5.72','5.72')):q.net['tail']=(Z['tail '+a].astype(float),Z['tail '+b].astype(float));q.Z['tail p']=q.net['tail'][0]
    B.sub={'tail':[(0,t1),(6.15,t2)]}
    UP=(5.64,6.34,5.64+.7*.5670)        # the left paw with the pencil goes up early, out of the way of the one that holds the edge
    body=lambda t:[('5.72' if t>=5.72 else 'k-over',1-(w:=ease(*SLIDE['back'],t) if t>=5.72 else ease(*SLIDE['lean'],t))),('sit-page' if t>=5.72 else '5.72',w)]
    N={('k-over','5.72'):A,('5.72','6.15'):t1,('6.15','sit-page'):t2};memo={}
    def near(n,a,b):
        if (n,a,b) not in memo:
            p,q=N[a,b].net['arm-near']
            if b=='5.72':q=even(p,q)
            if n=='fingers':
                f=lambda k:twin.box(twin.load(k,n)[...,3],24);g=lambda x:np.stack(np.meshgrid(np.linspace(x[0],x[2],11),np.linspace(x[1],x[3],11)),-1);u=g(f(a));p,q=u,through(p,q,u)
            memo[n,a,b]=(p,q)
        return memo[n,a,b]
    L=['shoulderL','elbowL','wristL','knuckleL'];R=['shoulderR','elbowR','wristR','tipR'];K=SW.get('near',[5.35,5.95,6.35]);F=SW.get('far',[5.35,6.34])
    l=Chain(None,['arm left shoulder','arm left elbow','paw left'],{'k-over':(5.08,L),'5.72':(5.72,L),'6.15':(6.15,L),'sit-page':(T,L)},[('k-over','5.72',5.10,5.62,K[0]),('5.72','6.15',5.64,UP[2],K[1],lambda t:min(1,ease(*UP[:2],t)/.6)),('6.15','sit-page',UP[2],UP[1],K[2],lambda t:max(0,ease(*UP[:2],t)-.6)/.4)],body,near,calm={('k-over','5.72'):.25,('5.72','6.15'):0.,('6.15','sit-page'):0.})      # reaching over, the grey left paw comes up as far as the face: with the painted pencil that would be too far
    a=cv2.dilate(twin.load('5.72','arm-far')[...,3],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)));a[:1020,690:]=1
    r=Chain(None,['arm right shoulder','arm right elbow','paw right'],{'k-over':(5.08,R),'5.72':(5.72,R),'sit-page':(T,R)},[('k-over','5.72',5.09,5.55,F[0]),('5.72','sit-page',6.20,6.75,F[1])],body,lambda n,a,b:(Z['arm-far '+a].astype(float),Z['arm-far '+b].astype(float)),paw=lambda a,b,t:ease(5.24,5.53,t) if b=='5.72' else ease(6.19,6.42,t),pin=('5.72',(5.40,5.55,6.20,6.30),(.532,-.797,.028)),cover=('5.72',a))
    r.own=('sit-page',)                 # it changes while the paw is behind the other forearm
    for p in(A,B):p.chain={'arm-near':l,'pencil':l,'fingers':l,'arm-far':r}
    return [(0,A),(5.72-1e-6,B)]
def mapped(f):
    """While a part is drawn, everything it lays into the film goes through f first (points of the film)."""
    global lay,fill
    a,b,z=lay,fill,mapped.ss;lay=lambda img,tex,uv,pos,ss,*k,**w:a(img,tex,uv,f(pos),ss,*k,**w);fill=lambda p,shape,ss=4:b(f(p/z)*z,shape,ss);return a,b
class Back:
    """Move 5: the drawings of the big turn, the other way round. Every part (head, chest, each leg) is painted as the turn has it at the moment when that part
    was seen from the same side, and is laid onto the body as it stands now: turned and shifted, never stretched. Past 22.95 come the drawings of the keyboard.
    The arms run through the turn by clocks of their own (swap.json, 'ways'); where a paw lies on something it is held there. The tail goes by its joints."""
    start=38.40;REST=40.3;FIRST=22.95
    HOLD={'arm-far':((38.45,38.56),(39.10,39.20,39.46,39.56),(39.72,39.88)),'arm-near':((38.54,38.66),None,(39.72,39.92))}      # until when it lies on the sill, when on the desk's edge, from when on the keys
    def __init__(s,whole):
        s.w=whole;s.memo={};s.post={};J=SWAP['back'];s.ways={n:PCHIP(*np.array(v,float).T) for n,v in SWAP['ways'].items()}
        k=s.K=Pair(twin.PROFILE,'k-keys',s.FIRST,s.REST,None,J);k.way=lambda n,t:float(np.clip(s.FIRST-s.moment(s.group(n),t),0,1));k.flat=True;k.drift=True;k.open=39.30;k.come={'ear-far':(-245,60)}
        q=s.T=Pair('23.40','k-keys',23.40,40.95,None,{'tail':J['tail']});q.over={'tail':(39.90,-30)};q.way=lambda n,t:float(np.clip(s.gone(t),0,1))
        # The tail through all its drawings by the same cross sections, from the root to the tip.
        a=q.net['tail'];b,c,d=[next(p for _,p in whole.L if p.a==k) for k in('23.40e','23.58','23.73p')];x=through(*b.net['tail'],a[0]);y=through(*c.net['tail'],x);s.tails=[(d,d.net['tail'],'23.73','24.36'),(c,(x,y),'23.58','23.73'),(b,(a[0],x),'23.40','23.58'),(q,a,'23.40','k-keys')]
    def group(s,n):return OF.get(n,n) if OF.get(n,n) in s.ways else PART.get(n,PART.get(OF.get(n,n),'chest'))
    def seen(s,t):
        """From which side each part is seen: its heading against the line from the eye to the stool."""
        k=(round(t,6),size)
        if k not in s.memo:b=Body(t);p,O=b.p,b.O;d=O['stool seat'][1][:2,3]-np.array(b.c['pos'])[:2];h=float(np.degrees(np.arctan2(d[1],d[0])));f=float(p['faces']);w=float(p.get('open',0) or 0);l=p['legs'];s.memo[k]=np.array([f+p['head'][0],f+p['twist'],f,f+l[0]+w,f+l[1]-w])-h
        return s.memo[k]
    def table(s):
        if size not in s.post:
            T=np.arange(s.FIRST,24.95,1/60);V=np.array([s.seen(t) for t in T]);e=s.seen(s.REST);s.post[size]=(np.r_[s.FIRST-1,T],np.minimum.accumulate(np.vstack([np.minimum(e,V.min(0)-20),V])[::-1],0)[::-1]+np.arange(len(T)+1)[:,None]*1e-6)
        return s.post[size]
    def moment(s,g,t):
        """The moment of the turn a part is painted at; below 22.95 the way on to the keyboard's drawing, 0 to 1."""
        if g in s.ways:return float(s.ways[g](np.clip(t,s.ways[g].x[0],s.ways[g].x[-1])))
        T,V=s.table();i=GROUPS.index(g);u=min(float(np.interp(s.seen(t)[i],V[:,i],T)),float(T[np.argmax(V[:,i]>=s.seen(s.start+1/60)[i]-.3)]))      # the first moment with this side; the turn's end swings a little and comes back to it
        u=u+(24.95-u)*(1-ease(s.start+1/60,38.62,t))      # he starts as the turn has left him
        return (lambda h:h+(u-h)*DRAG)(s.moment('hips',t)) if 'leg' in g else u
    def gone(s,t):T,V=s.table();h=lambda u:np.interp(u,T,V[:,2]);return (h(23.40)-s.seen(t)[2])/(h(23.40)-V[0,2])
    def tail(s,t):
        """The tail on the way back: which two drawings, and where its cross sections are (film). Each drawing is bent, section by section, as far as the grey tail
        now stands off from where it stood for that drawing; between the two every joint turns by its own angle."""
        g=s.gone(t);u=s.moment('hips',t);q,net,a,b=s.tails[3] if g>0 else next(v for v in s.tails if u>=float(v[2]))
        w=float(np.clip(g if g>0 else q.turn('tail',u),0,1));now=Body(t);k,o=now.lay();V=[];r=0;P=['tail %d'%i for i in range(10)];f=lambda b:(np.array([b.at(n) for n in P])-b.lay()[1])/b.lay()[0];bow=lambda c:np.unwrap(np.arctan2(*np.diff(c,axis=0).T[::-1]));G=f(now)
        for d,v,m in((a,net[0],1-w),(b,net[1],w)):
            K=f(Body({'24.36':25.,'k-keys':40.95}.get(d) or float(d)));c=v[:,2:-2].mean(1);J=np.array([twin.points(d)['tail%d'%i] for i in range(10)],float);e=bow(G)-bow(K);e-=2*np.pi*np.round(e[0]/2/np.pi);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];x=l[[int(((c-(x+y)/2)**2).sum(1).argmin()) for x,y in zip(J,J[1:])]]
            V.append(bent(v,np.interp(l,x,e+LEAN*ease(39.24,39.60,t)*(1-ease(39.60,40.16,t))*np.linspace(0,1,9)**1.4)));r=r+m*(c[0]-SEAT+OFF-K[0])
        v=joints(*V,w);return q,net,(v-v[0,2:-2].mean(0)+r+G[0])*k+o,u if g<=0 else t
    def marks(s,u,N):
        """Points of the grey body, from the stool's seat, in the drawings' square."""
        f=lambda t:(lambda b:np.array([(b.at(n)-b.lay()[1])/b.lay()[0] for n in N]))(Body(t));w=s.FIRST-u;return f(u) if w<=0 or u>30 else (1-w)*f(s.FIRST)+w*f(s.REST)
    def of(s,u,t):return (s.K,t) if u<s.FIRST else (s.w.of(u),round(u,6))
    def point(s,n,L,u):
        """Where layer n has the drawings' point L as painted at u (square, from the seat)."""
        J=lambda k:np.array(twin.points(twin.BASE.get(k,k))[L],float);w=s.FIRST-u
        if w>0:return (1-w)*J('22.95')+w*J('k-keys')-SEAT+OFF
        p=s.w.of(u);k,o=Body(u).lay();c=float(np.clip(p.way(n,u),0,1));pos=(p.place(n,u)-o)/k;return (1-c)*through(p.net[n][0],pos,J(p.a)[None])[0]+c*through(p.net[n][1],pos,J(p.b)[None])[0]
    def joint(s,n,i,u):return s.point(n,(['shoulderL','elbowL','wristL'] if n=='arm-near' else ['shoulderR','elbowR','wristR'])[i],u)
    def shoulder(s,n,t):
        """Where the trunk has it, as it is painted and stands now."""
        u=s.moment('chest',t);return s.onto('chest',u,t)(s.point('trunk','shoulderL' if n=='arm-near' else 'shoulderR',u))
    def arm(s,n,t):
        """Takes an arm from the turn to the shoulder as it is now; and while its paw lies on something, there."""
        u=s.moment(n,t);A,W_=s.joint(n,0,u),s.joint(n,2,u);S=s.shoulder(n,t);d=S-A;w=W_+d;paw='paw left' if n=='arm-near' else 'paw right';on,edge,keys_=s.HOLD[n];m=0
        def lies(at):      # as far from the grey paw as at the moment when it rests
            if (n,at,size) not in s.memo:v=s.moment(n,at);s.memo[n,at,size]=s.joint(n,2,v)+s.shoulder(n,at)-s.joint(n,0,v)-s.marks(at,[paw])[0]
            return s.memo[n,at,size]
        x=1-ease(*on,t)
        if x>0:m=m+x*(s.marks(t,[paw])[0]+lies(s.start+1/60)-w)
        x=ease(*keys_,t)
        if x>0:m=m+x*(s.marks(t,[paw])[0]+lies(s.REST)-w)
        if edge:
            x=ease(*edge[:2],t)*(1-ease(*edge[2:],t))
            if x>0:b=Body(t);P=twin.points('23.40');k,o=b.lay();m=m+x*((np.array(path.spot(b.c,np.array(moves.back.GRIP)),float)-o)/k+np.array(P['wristR'],float)-np.array(EDGE,float)-w)
        e=W_-A;l=(e@e);return lambda z:z+d+np.clip(((z-A)@e)/l,0,1)[...,None]*m
    def onto(s,g,u,t):
        """What takes a part from where the turn has it at u to where it is now (square, from the seat)."""
        if g in s.ways:return s.arm(g,t)
        if g in('near leg','far leg','hips'):return lambda z:z
        if g=='chest':
            a,b=[s.marks(x,['chest'])[0] for x in(u,t)];d=b-a;H=-a[1];return lambda z:z+np.maximum(0,-z[...,1:]/H)*d
        N=[n for n in PARTS['head'] if n!='head'];a,b=[s.marks(x,N) for x in(u,t)];p,q=[(v-v.mean(0))@[1,1j] for v in(a,b)];m=(p.conj()*q).sum();m/=abs(m);a,b=[s.marks(x,['head'])[0]@[1,1j] for x in(u,t)]
        b+=1j*float(DIP(np.clip(t,DIP.x[0],DIP.x[-1])))
        def f(z):v=b+m*(z@[1,1j]-a);return np.stack([v.real,v.imag],-1)
        return f
    def throat(s,t,img,ss,k1,o1):
        """His neck between chin and scarf. The head leads here more than in the turn, and beside the scarf one would look past his neck."""
        u,c=s.moment('head',t),s.moment('chest',t);h,d=s.onto('head',u,t),s.onto('chest',c,t);P=[]
        for f,L,v in((h,'head',u),(d,'trunk',c)):
            n=s.point(L,'neck',v);e=s.point('head','chin',v)-s.point('head','neck',v)
            P.append(f(n+e*np.array(THROAT[L][:2])[:,None]+[0,THROAT[L][2]]))
        a,b=[p*k1+o1 for p in P];x=np.linspace(0,1,9)[:,None,None];g=(a[None]*(1-x)+b[None]*x);w=s.w.of(u if u>=s.FIRST else s.FIRST);l=w.lights(w.b,'head',t);v=sum(q*r for _,q,r in l)
        lay(img,throat()*np.float32([v,v,v,1]),np.stack(np.meshgrid([1.,62.],np.linspace(1,62,9)),-1),g,ss)
    def dark(s,n,t,img,ss,k1,o1):
        """Dark fur where an arm grows out of the trunk: here the chest is seen from another side than the arm, and its white would show between arm and scarf."""
        c=s.moment('chest',t);S=s.shoulder(n,t);N=s.onto('chest',c,t)(s.point('trunk','neck',c));e=(N-S);l=float(np.hypot(*e));e=e/max(l,1e-6);f=np.array([-e[1],e[0]]);u=np.linspace(-1,1,7);a,b=max(60,l*.6),70
        g=S+e*l*.42+u[None,:,None]*e*a+u[:,None,None]*f*b;w=s.w.of(max(c,s.FIRST));v=sum(q*r for _,q,r in w.lights(w.b,'trunk',t));y,x=np.mgrid[-1:1:64j,-1:1:64j].astype(np.float32);m=smooth(np.clip((1-np.hypot(x,y))/.3,0,1))[...,None];q=np.dstack([np.ones((64,64,3),np.float32)*np.float32([.185,.145,.125])*v*m,m])
        lay(img,q,np.stack(np.meshgrid(np.linspace(1,62,7),np.linspace(1,62,7)),-1),g*k1+o1,ss)
    def draw(s,t,img,ss):
        global NOW,LID,lay,fill
        t=round(t,6);now=Body(t);k1,o1=now.lay();L=[];mapped.ss=ss;NOW=t;LID=float(now.p.get('lid',0) or 0)
        try:
            for g in GROUPS+list(s.ways):
                u=s.moment(g,t);q,x=s.of(u,t);k0,o0=Body(x).lay();m=s.onto(g,u,t);f=lambda p,k0=k0,o0=o0,m=m:m((p-o0)/k0)*k1+o1
                L+=[(179 if n=='scarf' and t>38.56 else r,n,one,f) for r,n,one in layers(q,x,img,ss) if n not in('tail','tail-root') and s.group(n)==g]      # from 38.56 on no arm lies before the scarf any more
            q,net,pos,u=s.tail(t);u=round(u,6);was=q.net['tail'];q.net['tail']=net;q.place=lambda n,t:pos if n=='tail' else Pair.place(q,n,t)
            if u!=t:Body.lent=(u,now)
            L+=[(r,n,one,u) for r,n,one in layers(q,u,img,ss) if n in('tail','tail-root')];Body.lent=None
            if 38.45<t<39.75:L+=[(63.5,'throat',lambda n:s.throat(t,img,ss,k1,o1),t)]
            for n in s.ways:
                z=[l[0] for l in L if l[1]==n]
                if z and 38.55<t<(39.5 if z[0]>30 else 39.07):L+=[(max(z[0]-.5,30.5),'shoulder',lambda _,n=n:s.dark(n,t,img,ss,k1,o1),t)]
            h=s.HOLD['arm-far'][1];v=ease(h[0]+.04,h[1],t)*(1-ease(h[2],h[3]-.03,t))
            if v>0:
                P=twin.points('23.40');L+=[(min(l[0] for l in L if l[1]=='arm-far')-.4,'touch',lambda _:touch(img,s.w.of(23.40).paint('23.40','arm-far'),EDGE,(np.array(P['wristR'],float)+np.array(P['tipR'],float))/2,np.array(path.spot(now.c,np.array(moves.back.GRIP)),float),k1,v,ss),t)]
            for r,n,one,f in sorted(L,key=lambda l:l[0]):
                old=None
                if callable(f):old=mapped(f)
                elif f!=t:Body.lent=(f,now)
                try:one(n)
                finally:
                    Body.lent=None
                    if old:lay,fill=old
        finally:
            NOW=LID=None
            if 'place' in q.__dict__:del q.place;q.net['tail']=was
DRAG=.3                                  # the legs hang back in the turn, too: the other way round they would be seen from the wrong side of the trunk; so only this much of it
DIP=PCHIP([38.62,38.80,38.94,39.06,39.14,39.28,39.48],[0.,21.,19.,24.,28.,42.,0.])      # coming round he sinks into the scarf a little: the chest is seen from another side than in the turn, and his neck would grow too long. No deeper round 39.1, or the scarf's corner lies over his mouth
LEAN=1.25                                # radians at its tip: behind his head the tail goes round over the top and does not look out before his brow
EDGE=(262,1075)                          # the place of 23.40's right paw that lies on the desk's edge: the knuckles, the fingers over it
THROAT={'head':(.10,.62,-30),'trunk':(.10,.62,70)}      # from the neck towards the chin, and how far below: its upper edge moves with the head, its lower one with the chest
def throat():
    """The neck's white in the shadow of the chin, with the outline on its front edge."""
    x=np.linspace(0,1,64,dtype=np.float32)[None,:,None];i=smooth(np.clip((x-.93)/.03,0,1));q=np.empty((64,64,4),np.float32);q[...,3]=1;q[...,:3]=np.float32([.56,.45,.41])*(1-i)+np.float32([.05,.02,.02])*i;return q
GROUPS=['head','chest','hips','near leg','far leg']
PART={'head':'head','leg-near':'near leg','leg-far':'far leg','stool':'hips','tail':'hips'}      # everything else goes with the chest
class Whole:
    """All pairs that exist, one after the other: what a film or a sheet asks for."""
    def __init__(s):s.L=slide()+[(20,press()),(22.95-1e-6,first())]+[(float(k[:5])-1e-6,f()) for k,f in SPIN.items() if os.path.exists('%s/twins/%s.npz'%(here,k))]
    def of(s,t):return [p for a,p in s.L if t>=a][-1]
    def way(s,t):
        if not hasattr(s,'back'):s.back=Back(s)
        return s.back
class Brass:
    """The lever on the lamp's foot: it lies in the room, under him. In the film src/ending/landing/lever.ts draws it; here it stands in the studies."""
    def __init__(s):
        import cv2 as c;F=twin.KEYS+'lever/';s.J=json.load(open(F+'points.json'));s.P=np.array(s.J['pivot']);s.I={}
        for n in['foot']+[a+b for a in('lever-','shadow-') for b in('on','mid','off')]:
            for l in('','-night'):x=c.imread(F+n+l+'.png',-1).astype(np.float32)/255;x[...,:3]*=x[...,3:];s.I[n,l]=c.resize(x,None,fx=.5,fy=.5,interpolation=c.INTER_AREA)
        # the collar round the lever's foot, as near as the lever: what hooks round the one is behind the other too (cut as in ../landing/lever.py)
        x,y=np.array(s.J['base'])/2;Y,X=np.mgrid[0:s.I['foot',''].shape[0],0:s.I['foot',''].shape[1]];g=1-((np.hypot((X-x)/36,(Y-y+3)/18)-.9)/.1).clip(0,1)
        for l in('','-night'):s.I['collar',l]=s.I['foot',l]*g[...,None].astype(np.float32)
        s.m=[m for m in moves.moves('wide' if size[0]>size[1] else 'tall') if isinstance(m,moves.press.Press)][0]
    def draw(s,img,t,ss):
        """Over the room (three channels) or an empty film (four, premultiplied)."""
        s.put(img,t,ss,('foot','shadow','lever'))
    def lever(s,img,t,ss):s.put(img,t,ss,('collar','lever'),img.shape[2]>3)      # over the room he is cut away there, so that one sees the room's own lever
    lo=np.zeros(2)                           # where the picture's corner lies in the film, for studies of a cut
    def put(s,img,t,ss,what,cut=False):
        R=moves.press;a=R.ON if t<R.FROM else R.lever(t,s.m.hook);n,own=min((('on',R.ON),('mid',R.OVER),('off',R.OFF)),key=lambda x:abs(x[1]-a));cam=path.camera(t,*size);o=np.array(path.spot(cam,R.PIVOT),float);k=(o[1]-path.spot(cam,R.PIVOT+np.array([0,0,.01]))[1])/14.3/s.J['pxPerRoomPixel'];w=float(np.clip(lamp(t),0,1))
        if cut:k=cam['f']/1211*2320/3840/s.J['pxPerRoomPixel'];o=np.array([cam['ox'],cam['oy']])+(np.array([163.771,425.569])-[483,44.6])*cam['f']/1211      # the room's own lever: lever.json
        for q,turn in[(x if x in('foot','collar') else x+'-'+n,a-own if x=='lever' else 0.) for x in what]:
            r=np.radians(turn);M=k*ss*2*np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]]);M=np.c_[M,(o-s.lo+.5)*ss-M@(s.P/2)].astype(np.float32)
            x=cv2.warpAffine(s.I[q,'']*w+s.I[q,'-night']*(1-w),M,(img.shape[1],img.shape[0]),flags=cv2.INTER_LINEAR);al=x[...,3:];img*=1-al
            if cut:continue
            img[...,:3]+=x[...,:3]
            if img.shape[2]>3:img[...,3:]+=al
def draw(w,t,img,ss):w.way(t).draw(t,img,ss) if t>=Back.start else figure(w.of(t),t,img,ss)
if __name__=='__main__' and sys.argv[1]=='best':
    {'turn':lambda:best(first(),'22.95-23.22'),'press':lambda:best(press(),'press-22.95'),**{k:(lambda k=k:best(SPIN[k](),k)) for k in SPIN}}[sys.argv[2]]()
elif __name__=='__main__':
    out,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);
    if len(sys.argv)>4:size=tuple(map(int,sys.argv[4].split('x')))
    rate=float(sys.argv[5]) if len(sys.argv)>5 else 60.;p=Whole();ss=int(os.environ.get('SS',2));v=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','%dx%d'%size,'-r','60','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
    for i in range(int(round((b-a)*rate))+1):
        img=np.empty((size[1]*ss,size[0]*ss,3),np.float32);img[:]=(.47,.42,.38);draw(p,a+i/rate,img,ss);v.stdin.write((cv2.resize(img,size,interpolation=cv2.INTER_AREA).clip(0,1)*255+.5).astype(np.uint8).tobytes())
    v.stdin.close();v.wait()
