"""Move 5: from the window back to the keyboard, the same body, the other way, calmer. The picture cuts from the close view back to
the room at 38.4 and he is on his way at once: head, chest, hips, one after the other, round towards us; the right paw goes ahead,
takes the desk's front edge and draws him in, no push anywhere; the paws come down on the keys, the key goes down at 40.0, and the
tail comes to rest last."""
import math
import numpy as np
import poses as Q,figure as F
from room import room,heading,up
from slide import TAP,ROUND
v=lambda *p:np.array(p,float)
HEAD=(38.42,39.70);CHEST=(38.42,39.80);HIPS=(38.42,39.86);RUN=(39.18,39.70)      # the stool moves only while the paw holds the edge
LEFT=(38.54,39.92);RIGHT=(38.45,39.20,39.46,39.88)     # left: off the sill, on the keys. right: off the sill, on the desk's edge, off it, on the keys
GRIP=v(.752,-.797,.028);KEY=40.0;OVER=.030
def soft(x,l,m):
    """x itself up to l, and never more than m."""
    return x if x<l else m-(m-l)*math.exp(-(x-l)/(m-l))
def swing(sh,c,a,b,u,low,high,near=0.,lift=0.):
    """From a to b round the shoulder, as an arm goes: angle, distance and height. low, high: how far round to his right and left.
    He turns to his right, so what he leaves falls behind on his left, and what he reaches for comes from his right."""
    def polar(p,most):
        d=p-sh;x=(math.degrees(math.atan2(d[1],d[0]))-c-most)%360+most-360
        return v(soft(x,*high) if x>0 else -soft(-x,*low),soft(math.hypot(d[0],d[1]),.272,.300),d[2])
    if u<=0:return a
    if u>=1:return b
    A,B=polar(a,270),polar(b,90);at=lambda q:sh+heading(c+q[0])*q[1]+up*q[2];q=A*(1-u)+B*u+v(0,near,lift)
    return at(q)+(a-at(A))*(1-u)**12+(b-at(B))*u**12     # it leaves and arrives exactly where it lies
class Back:
    start,end=38.40,41.00
    beats=dict(leaves=[RIGHT[0],LEFT[0]],holds=RIGHT[1],start=RUN[0],end=RUN[1],lets=RIGHT[2],lands=[RIGHT[3],LEFT[1]],key=KEY)
    def __init__(s,shape,tools,window):
        s.go,s.bump,s.even,s.carried,s.stands,s.tail,s.close,s.stretched,s.poles=tools;s.shape=shape;s.w=window;s.a,s.b=Q.base(25.0,shape),Q.base(KEY+.2,shape);s.a=dict(s.a,**{k:Q.poses(shape)['window'].get(k,s.a[k]) for k in('at','faces','lean','side','head','left','right','squash','slip')});s.f0,s.f1=float(s.a['faces']),float(s.b['faces'])
        s.h0,s.h1=s.f0+s.a['head'][0],s.f1+s.b['head'][0];s.c0=s.f0+s.a['twist'];s.X0,s.X1=v(*s.a['at']),v(*s.b['at']);s.simulate()
    def head(s,t):return s.h0+(s.h1-s.h0)*s.even(t,*HEAD,.44,.40)
    def chest(s,t):return s.c0+(s.f1-s.c0)*s.even(t,*CHEST,.46,.40)
    def hips(s,t):return s.f0+(s.f1-s.f0)*s.even(t,*HIPS,.46,.40)+2*s.bump(t,38.40,38.52,38.72)
    def seat(s,t):
        u=s.even(t,*RUN,.42,.50);x=s.X0[0]+(s.X1[0]-s.X0[0])*u;y=s.X0[1]+(s.X1[1]-s.X0[1])*u*u;return v(x,y)
    def simulate(s,hz=960):
        go=s.go;T=np.arange(38.0,s.end+1,1/hz);n=len(T);dt=1/hz;s.T=T;P=np.array([s.seat(t) for t in T]);A=np.gradient(np.gradient(P,dt,axis=0),dt,axis=0);f=np.array([s.hips(t) for t in T]);spin=np.gradient(f,dt)
        tilt=np.zeros((n,2));q=np.zeros(2);w=np.zeros(2);k,z=2*math.pi*1.45,.46
        for i in range(n):w+=dt*(-k*k*q-2*z*k*w-k*k*A[i]*2.4);q=q+dt*w;tilt[i]=q
        I=np.arange(10);e=(I/9)**1.3;way=1-(1-I/9)**1.7;C=np.zeros((n,10));c=f[0]+180-s.tail*e;w=np.zeros(10);k,z=2*math.pi*4.0,.55
        for i,t in enumerate(T):
            g=go(t,38.90,40.10);D=-s.tail*e*(1-g)+ROUND[0]*way*g;to=np.concatenate([[f[i]+180+D[0]],c[:-1]+np.diff(D)]);w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;C[i]=c
        G=np.zeros((n,4));q=np.zeros(4);w=np.zeros(4);k,z=2*math.pi*np.array([2.2,2.5,2.0,2.3]),.36
        for i in range(n):to=np.array([-spin[i]*.075]*2+[min(58,abs(spin[i])*.13)]*2);w+=dt*(k*k*(to-q)-2*z*k*w);q=q+dt*w;G[i]=q
        U=np.zeros((n,9));I=np.arange(9);c=s.stands.copy();w=np.zeros(9);k,z=2*math.pi*2.4,.50;late=I*.028;g=lambda t,a,b:np.array([go(t,a+l,b+l) for l in late])
        for i in range(n):
            if i%8==0:t=T[i];to=s.stands+(s.carried-s.stands)*g(t,38.44,38.92)+(TAP-s.carried)*g(t,39.52,40.12);to=to*(1-.30*min(1,abs(spin[i])/480)*I/8)
            w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;U[i]=c
        s.tilt,s.chain,s.legs,s.spin,s.rise=tilt,C,G,spin,U
    def at(s,A,t):
        i=np.clip((t-s.T[0])*(len(s.T)-1)/(s.T[-1]-s.T[0]),0,len(s.T)-1.001);j=int(i);return A[j]+(A[j+1]-A[j])*(i-j)
    def pose(s,t,early=False):
        go,bump,even=s.go,s.bump,s.even;mix=lambda a,b,u:np.asarray(a,float)+(np.asarray(b,float)-np.asarray(a,float))*u
        X=s.seat(t);f,c,h=s.hips(t),s.chest(t),s.head(t);m,l=s.a,Q.base(max(t,KEY),s.shape);tx=v(*s.at(s.tilt,t),0);seat=room['stool']['seat'];own=lambda a,b,z:v(*X,seat+z)+heading(c)*a+heading(c+90)*b
        lean=mix(mix(m['lean'],4,go(t,38.42,39.00)),l['lean'],go(t,39.30,39.96))+3*bump(t,39.62,39.86,40.30)+tx@heading(f);side=mix(m['side'],0,go(t,38.42,38.96))+mix(0,l['side'],go(t,39.4,40.))+tx@heading(f+90)
        nod=mix(m['head'][1],l['head'][1],go(t,38.46,39.40))+6*bump(t,38.80,39.30,39.86);roll=mix(m['head'][2],l['head'][2],go(t,38.6,39.6))-7*bump(t,38.46,38.82,39.30)+3*bump(t,39.20,39.56,40.0)
        squash=mix(m['squash'],l['squash'],go(t,38.5,39.5))-.022*bump(t,38.46,38.72,39.0)+.018*bump(t,38.9,39.2,39.6)-.022*bump(t,39.52,39.80,40.10)+.010*bump(t,39.94,40.14,40.5)
        down=go(t,KEY-.11,KEY);settled=go(t,KEY,KEY+.2);over=up*OVER*(1-down)
        p={**F.REST,**{k:l[k] for k in F.REST if k in l},'at':X,'faces':f,'lean':float(lean),'side':float(side),'twist':c-f+(l['twist'])*settled,'head':v(h-f+(l['faces']+l['head'][0]-s.h1)*settled,nod,roll),'left':m['left'],'right':m['right'],'pencil':None,'lies':None,'squash':float(squash),
           'elbow':tuple(mix(m['elbow'],l['elbow'],go(t,38.6,39.5))),'slip':tuple(mix(m['slip'],l['slip'],go(t,38.42,38.96))),'tail':(0,0),'hang':0.,'reach':.04*bump(t,38.9,39.2,39.7)}
        O=F.figure({**p,'rest':None});sl,sr=[O['arm %s shoulder'%k][1][:3,3] for k in('left','right')]
        a,b=LEFT;left=swing(sl,c,m['left'],s.b['left']+over,even(t,a,b,.42,.42),(30,50),(20,40),-.115*bump(t,a,a+.46,b-.10),-.004*bump(t,a,a+.5,b)+.035*bump(t,b-.5,b-.22,b))
        a,b,d,e=RIGHT;right=swing(sr,c,m['right'],GRIP,even(t,a,b,.40,.36),(98,110),(20,40),-.060*bump(t,a,a+.30,b),-.030*bump(t,a,a+.2,a+.44)+.030*bump(t,b-.26,b-.10,b));right=swing(sr,c,right,s.b['right']+over,even(t,d,e,.44,.46),(125,140),(40,60),0.,.062*bump(t,d,d+.15,e))
        p['left'],p['right']=mix(left,l['left'],settled),mix(right,l['right'],settled)
        # Elbows: from where they rest on the sill, hanging and a little out while the paws are free, and to the keyboard's.
        ra,rb=m['rest'],l['rest'];n=go(t,38.50,38.84)*(1-go(t,39.44,39.84));w=go(t,39.4,39.80);p['rest']={}
        for k,side_,sh in(('left',1,sl),('right',-1,sr)):hang=(sh+p[k])/2+(heading(c+90)*side_*.50-heading(c)*.42-up*.72)*.35;p['rest'][k]=(mix(mix(ra[k][0],rb[k][0],w),hang,n),(ra[k][1]+(rb[k][1]-ra[k][1])*w)*(1-n)+.95*n)
        p['chain']=s.at(s.chain,t);p['root']=.130+(s.close-.130)*go(t,38.44,38.86)*(1-go(t,39.62,40.10));p['pitch']=s.at(s.rise,t)+2*math.sin(t*1.3)*np.arange(9)/8
        u=go(t,39.40,39.80);p['legs']=s.at(s.legs,t)+v(0,26,0,0)*u;p['low']=.035*u;p['open']=16*bump(t,38.60,39.16,39.80);p['stool']=135.-90*go(t,*RUN);p['gaze']=-30*bump(t,38.36,38.52,39.10);p['lid']=bump(t,39.12,39.23,39.40);p['ears']=0.
        return s.stretched(p,go(t,38.44,38.7)*(1-go(t,39.9,40.4)))
