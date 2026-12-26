"""record.py OUT FROM TO wide|tall [day|dark] [step N]: everything paint.py lays into the picture, written down instead of painted: which paint, its net, and
where the net's corners lie in the units of the room's painting, seen from the first camera, which never flies (the film's shader does the flight).
day: as the lamp shows him, dark: by night. pack.py makes the film's files of it. Up to 32 GB of memory.
Needs the drawings, which lie outside the repository: LANDING_KEYS is their folder."""
import sys,os,pickle,hashlib,time;import numpy as np,cv2
import paint,twin,moves,path,square
from room import eye
real=path.camera;stands=dict(pos=eye,R=path.ONE,heading=path.LEVEL,pitch=0.,f=1211.,ox=483.,oy=44.6,at='room',cut=(1.,0.,0.),swing=0.,size=0.)
# square.square takes his size from the film's own camera at the click. That one has to stay, or he gets smaller by what it is closer there.
path.camera=lambda t,w,h,close=True:real(t,w,h) if (t,w,h)==(moves.press.CLICK,1280,720) else dict(stands)
DAY=True;PEND=None;C=[];MASKS={};FRAME=[]
hashed=lambda x:hashlib.blake2b(np.ascontiguousarray(x).tobytes(),digest_size=8).hexdigest()
class Lit(list):like=None
class Warm:
    def __init__(s,p,n):s.p,s.n=p,n
def lights(s,k,n,t):
    """One paint for the lamp's picture, one for the night's. How much of the earlier drawing's colours the later one still has goes along as a number."""
    global PEND
    PEND=None
    if DAY and k in paint.BYLAMP:return [('lamp',1.,1.)]
    if k==s.b:
        ease,OF,SKIN=paint.ease,paint.OF,paint.SKIN
        c=1-ease(s.open,s.tb,t) if n in SKIN and s.open<99 else 1-ease(s.swap.get(n,s.swap.get(OF.get(n,n),99)),s.tb,t) if s.drift and (n!='pupils' or s.b=='24.36') and n not in('eye-opening','stool') and s.paint(s.a,n) is not None else 0.
        if c>0:PEND=(s,'lids' if n=='far lid' else n,1. if DAY else float(c))
    return [('night',1.,1.)]
def lit(s,k,n,t,f=lambda x:x):
    l=Lit((f(s.paint(k,n,z)),a,b) for z,a,b in s.lights(k,n,t));l.like=PEND;return l
def warm(s,k,n,t):
    if not DAY or t<paint.CLICK or k!=s.b or k in paint.BYLAMP or s.a not in paint.BYLAMP or s.paint(s.a,n) is None or n not in s.net:return None
    return Warm(s,n)
paint.Pair.lights,paint.Pair.lit,paint.Pair.warm=lights,lit,warm
class Paints:
    """Every paint once, cut out: its colours (not multiplied), and where the cut lies in the drawing's square."""
    def __init__(s):s.all={};s.known={};s.held={};s.names={}
    def name(s,x):
        if id(x) in s.names:return s.names[id(x)]
        for p in PAIRS():
            for n,v in p.tex.items():
                v=v[0] if isinstance(v,tuple) else v
                if v is not None and hasattr(v,'shape'):s.names[id(v)]=(getattr(p,'a','')+'>'+getattr(p,'b','')+':' if hasattr(p,'a') else '')+('/'.join(map(str,n)) if isinstance(n,tuple) else str(n));s.held[id(v)]=v
        return s.names.get(id(x))
    def add(s,x,mask=False):
        k=(id(x),mask)
        if k in s.known and id(x) in s.held:return s.known[k]
        n=s.name(x);y,q=np.nonzero(x[...,3].max(1)>.004)[0],np.nonzero(x[...,3].max(0)>.004)[0]
        if not len(y):return None
        small=max(x.shape[:2])<=64;x0,y0,x1,y1=(0,0,x.shape[1],x.shape[0]) if small else (max(0,q[0]-3),max(0,y[0]-3),min(x.shape[1],q[-1]+4),min(x.shape[0],y[-1]+4));c=x[y0:y1,x0:x1];a=c[...,3:]
        o=np.dstack([(0*c[...,:3] if mask else (c[...,:3]/np.maximum(a,1e-3)).clip(0,1))*255+.5,a*255+.5]).clip(0,255).astype(np.uint8);h=hashed(o)+('m' if mask else '')
        if h not in s.all:s.all[h]=dict(box=(int(x0),int(y0)),pixels=o,name=n or '?',small=small,mask=mask)
        if n:s.known[k]=h
        return h
P=Paints();GAINS={};NETS={};NETID={}
def PAIRS():
    r=[]
    def go(v,d=0):
        if isinstance(v,(list,tuple)):[go(x,d) for x in v]
        elif isinstance(v,dict) and d<3:[go(x,d+1) for x in v.values() if not isinstance(x,np.ndarray)]
        elif isinstance(v,(paint.Pair,paint.Chain)) and all(v is not x for x in r):r.append(v);[go(x,d+1) for x in v.__dict__.values() if isinstance(x,(list,tuple,dict,paint.Pair,paint.Chain))]
        elif isinstance(v,(paint.Back,paint.Whole)) and d<3:[go(x,d+1) for x in v.__dict__.values()]
    go([W.L,getattr(W,'look',None),getattr(W,'back',None)]);return r
@paint.flat
def gain(like,warm):
    """What the paint is multiplied by, in the later drawing's square: the earlier one's colours, and what the lamp adds."""
    p=(like[0] if like else warm.p);n=(like[1] if like else warm.n);k=(id(p),n,bool(like),bool(warm))
    if k in GAINS:return k
    g=np.ones((2048,2048,3),np.float32);fine=8
    if like:
        if n=='head' and p.a=='press':a,b=p.paint(p.b,n,'like'),p.paint(p.b,n,'night');g=(a[...,:3]+.003)/(b[...,:3]+.003);g=np.where(b[...,3:]>.5,g,np.exp(p.tone('head')));fine=2
        else:g=np.exp(p.tone('head' if n in('far','lip') else n))
    if warm:
        a,b=[cv2.GaussianBlur(p.paint(p.a,n,z)[...,:3],(0,0),7) for z in('lamp','night')];w=((a+.004)/(b+.004)).clip(.2,4);o=np.zeros((2048,2048,4),np.float32);paint.lay(o,np.dstack([w,np.ones((2048,2048),np.float32)]),p.net[n][0],p.net[n][1],1)
        m=(o[...,3]<.5).astype(np.uint8);q=o[...,:3]/np.maximum(o[...,3:],1e-3)
        if m.any() and not m.all():_,l=cv2.distanceTransformWithLabels(m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);y,x=np.nonzero(m==0);t=np.zeros((l.max()+1,3),np.float32);t[l[y,x]]=q[y,x];q=np.where(m[...,None]>0,t[l],q)
        g=g*q
    GAINS[k]=dict(pixels=cv2.resize(g.astype(np.float32),(2048//fine,2048//fine),interpolation=cv2.INTER_AREA),fine=fine,name='%s>%s %s %s%s'%(p.a,p.b,n,'like' if like else '',' warm' if warm else ''));return k
def net(u):
    u=np.round(np.asarray(u,float),2).astype(np.float32);h=hashed(u)+str(u.shape)
    if h not in NETS:NETS[h]=u
    return h
def lay(img,tex,uv,pos,ss,clip=None,cut=None,gain_=None,gain=None):
    global PEND
    like=getattr(tex,'like',None) if isinstance(tex,Lit) else PEND if isinstance(tex,list) else None;PEND=None;t=tex if isinstance(tex,list) else [(tex,1.,1.)]
    assert len(t)==1 and abs(t[0][2]-1)<1e-6,[v[1:] for v in t]
    x,share,_=t[0];h=P.add(x,clip is not None and P.name(x) is None)
    if h is None:return
    e=dict(paint=h,net=net(uv),pos=np.asarray(pos,np.float32),share=float(share))
    if like or gain:e['gain']=GAIN(like,gain);e['much']=like[2] if like else 1.
    if clip is not None:n=len(MASKS)+1;MASKS[id(clip)]=n;FRAME.append(clip);e['clip']=n;clip[:]=n/16
    if cut is not None:
        if id(cut) in MASKS:e['cut']=MASKS[id(cut)]
        else:v=float(cut.flat[0]);assert v==1.,v;e['cut']=-len(MASKS)      # what is left beside the mask, with a hard edge
    C.append(e)
GAIN=gain
def fill(p,shape,ss=4):C.append(dict(ink=np.asarray(p,np.float32)));return np.zeros((1,1),np.float32),0,0
class Marker:
    def lever(s,img,t,ss):
        for e in C[s.since:]:e['behind']=True
draw0=paint.Arm.draw
def draw(s,img,t,ss):paint.Arm.brass.since=len(C);draw0(s,img,t,ss)
paint.Arm.draw=draw;paint.Arm.brass=Marker()
def record(T):
    global C
    out=[];n=time.time()
    for t in T:
        t=round(t,6);C=[];MASKS.clear();FRAME.clear();b=paint.Body(t);k,o=b.lay();paint.lay,paint.fill=lay,fill
        try:paint.draw(W,t,np.zeros((8,8,4),np.float32),1)
        finally:paint.lay,paint.fill=paint.PLAIN
        for e in C:
            if 'pos' in e:e['pos']=(e['pos']-np.float32(o))/np.float32(k)
            else:e['ink']=(e['ink']-np.float32(o))/np.float32(k)
        out.append(dict(t=t,seat=(float(o[0]),float(o[1]),float(k),square.deep(b.c,b.O['stool seat'][1][:3,3])),calls=C))
        if len(out)%10==0:print(t,len(C),'calls',len(P.all),'paints',len(NETS),'nets','%.0f s'%(time.time()-n),flush=True)
    return out
if __name__=='__main__':
    out,a,b,shape,light=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),sys.argv[4],sys.argv[5];step=int(sys.argv[sys.argv.index('step')+1]) if 'step' in sys.argv else 1
    DAY=light=='day';paint.size=(1080,1920) if shape=='tall' else (1920,1080);W=paint.Whole();F=record([a+i/60 for i in range(0,int(round((b-a)*60))+1,step)])
    G={i:v for i,v in GAINS.items()};pickle.dump(dict(shape=shape,light=light,frames=F,paints=P.all,nets=NETS,gains=G),open(out,'wb'),protocol=4)
    print(out,len(F),'pictures',len(P.all),'paints',len(NETS),'nets',len(G),'gains','%.0f MB'%(os.path.getsize(out)/1e6))
