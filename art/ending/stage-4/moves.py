"""Skunky's movement in the side view, one track for the figure, the drawings, the shadows and the sound.
move(t, shape) gives a whole pose during a move and None outside; body(p) the solids of it. Every part has
a curve of its own: go() starts and ends without speed or push, push() is quick to start and long to brake.
What follows by itself (trunk, tail, legs, ears) is a chain of springs, worked out once from the start.
More than figure.py knows: chain, ten headings of the tail; flare, how far it stands out; legs, for each side
how far the knee trails and the shin swings out; stool, heading of its legs; gaze, lid, ears for the painter."""
import math
import numpy as np
import poses as Q,figure as F,press,slide,back
from room import room,heading,unit,up,on
v=lambda *p:np.array(p,float)
def S(u):u=np.clip(u,0.,1.);return u*u*u*(u*(u*6-15)+10)
def go(t,a,b):return S((t-a)/(b-a))
def push(t,a,b):
    """Off quickly, fastest after a third of the way in time, long in coming to rest."""
    u=np.clip((t-a)/(b-a),0.,1.);n=7;return sum(math.comb(n,k)*u**k*(1-u)**(n-k) for k in range(3,n+1))
def even(t,a,b,on=.46,off=.32):
    """On its way at an even speed, with a soft start and a soft stop: `on` and `off` are their shares of the time.
    So a turn needs no more speed than it has to, and is quickest a little after the middle."""
    u=np.clip((t-a)/(b-a),0.,1.);I=lambda x:x**3-x**4/2
    return (on*I(min(u/on,1))+max(0,min(u,1-off)-on)+off*(.5-I(min(1,(1-u)/off))))/(1-on/2-off/2)
def bump(t,a,m,b):return go(t,a,m)*(1-go(t,m,b))
def flat(a):return heading(a)
def lerp(a,b,u):return a+(b-a)*u
SEAT=room['stool']['seat']

# How the long right arm folds on its way back from the lamp: elbow out, elbow up, arm short again.
TUCK=[(22.48,22.72),(22.60,22.95),(22.48,22.80)]
# At rest at the window: the tail stands to his left on the picture, as it is painted.
TAIL=22.
# His build as painted: a tail of nine pieces of one length, how thick it is, and how steeply each piece rises:
# low to the right at the press, up against his back while it passes over the desk (he has 13 to 19 cm to its edge),
# in an S at the window. Only the angles change, never the length.
PIECE=.0545;THICK=(.034,.046,.057,.065,.069,.069,.064,.053,.040,.022);ROOT=(.130,-.044);CLOSE=.086
LIES=np.array([-46,-40,-20,2,14,14,6,-20,-48.]);CARRIED=np.array([94,97,94,88,82,70,50,25,0.]);STANDS=np.array([18,40,80,104,90,48,-10,-62,-104.])
def still_tail(p,t):
    """The tail of a man who sits: it lies as painted at the press, and is never quite still."""
    e=(np.arange(10)/9)**1.3;p.update(chain=p['faces']+180-p['tail'][0]*e,pitch=LIES+2*math.sin(t*1.3)*np.arange(9)/8,legs=np.zeros(4),open=0.,stool=45.);return p
# Where the left elbow points once the paw has let go: ahead, to his left, above the seat.
SUNK=(0.,.20,.18)
# The forearms in the turn: the left paw goes ahead to the sill in an arc, and the right one
# sinks to his belly until the left one is almost there: the forearms are never parallel.
LEFT=((23.44,24.20),.090);RIGHT=((23.80,24.40),(.100,-.100,.170),(23.34,23.70))
KNEE=(23.00,23.34)
class Window:
    """Move 4: the rocket whistles behind him, and he turns round to the window."""
    start,end=22.96,27.90                # he is out of the picture from 26.0, as the camera goes down to the page; what comes before, back to 21.0, is press.py on top of this pose
    begins=22.50
    # The moments, for the sound. pushes: left, right paw; lands: left, right paw on the sill.
    beats=dict(whistle=22.75,pushes=[22.96,23.14],start=23.00,end=23.90,lands=[24.20,24.40],tail=24.80)
    def __init__(s,shape,before=None):
        s.shape=shape;s.a=before;s.b=Q.base(24.36,shape);s.P,s.W=[v(*room['places'][k]) for k in 'PW']
        s.f0,s.f1=s.a['faces'],s.b['faces'];s.h0,s.h1=s.f0+s.a['head'][0],s.f1+s.b['head'][0]
        s.grip=[v(s.P[0]-.190,-.806,.026),v(s.P[0]-.122,-.797,.028)]
        s.simulate()
    # Each heading runs the long way round, towards us. The eyes lead, then head, chest, hips.
    def head(s,t):return s.h0+(s.h1-s.h0)*even(t,22.80,24.00)-5*bump(t,22.62,22.80,23.00)+4*bump(t,23.62,23.90,24.40)
    def chest(s,t):return s.f0+s.a['twist']+(s.f1+s.b['twist']-s.f0-s.a['twist'])*even(t,22.87,24.10)-7*bump(t,22.60,22.88,23.10)
    def hips(s,t):return s.f0+(s.f1-s.f0)*even(t,22.97,24.20)-3*bump(t,22.66,22.94,23.14)
    def seat(s,t):
        x=lerp(s.P[0],s.W[0],even(t,*[s.beats[k] for k in('start','end')],.30,.52))-.010*bump(t,22.68,22.94,23.10)
        y=s.P[1]+(-.985-s.P[1])*go(t,22.96,23.34)+(s.W[1]+.985)*go(t,23.46,23.92);return v(x,y)
    def simulate(s,hz=960):
        T=np.arange(22.0,s.end+1,1/hz);n=len(T);dt=1/hz;s.T=T
        P=np.array([s.seat(t) for t in T]);A=np.gradient(np.gradient(P,dt,axis=0),dt,axis=0);f=np.array([s.hips(t) for t in T]);spin=np.gradient(f,dt)
        # Trunk: the stool runs away under it, then stops under it. Degrees, in the room.
        tilt=np.zeros((n,2));q=np.zeros(2);w=np.zeros(2);k,z=2*math.pi*1.55,.42
        for i in range(n):w+=dt*(-k*k*q-2*z*k*w-k*k*A[i]*2.6);q+=dt*w;tilt[i]=q
        # Tail: each piece follows the one before it. Headings in the room; at rest a little to the side.
        sway=lambda t:3*math.sin(t*1.9);rest=lambda t:lerp(sway(s.begins)-s.a['tail'][0],-TAIL,go(t,22.97,24.5))-sway(t)
        C=np.zeros((n,10));e=np.array([(i/9)**1.3 for i in range(10)]);c=f[0]+180+rest(T[0])*e;w=np.zeros(10);k,z=2*math.pi*4.5,.55
        for i,t in enumerate(T):
            r=rest(t);root=f[i]+180
            to=np.concatenate([[root],c[:-1]])+r*np.diff(np.concatenate([[0],e]));w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;C[i]=c
        # Legs: out to the front as fast as he turns, and behind the turn.
        G=np.zeros((n,4));q=np.zeros(4);w=np.zeros(4);k,z=2*math.pi*np.array([2.2,2.5,2.0,2.3]),.34
        for i in range(n):to=np.array([-spin[i]*.075]*2+[min(58,abs(spin[i])*.13)]*2);w+=dt*(k*k*(to-q)-2*z*k*w);q+=dt*w;G[i]=q
        # How steeply the tail's pieces rise: each one later than the one before it, and pulled flat by the spin.
        U=np.zeros((n,9));I=np.arange(9);c=LIES.copy();w=np.zeros(9);k,z=2*math.pi*2.7,.50;late=I*.028
        g=lambda t,a,b:np.array([go(t,a+l,b+l) for l in late])
        for i in range(0,n):
            if i%8==0:t=T[i];to=LIES+(CARRIED-LIES)*g(t,22.98,23.42)+(STANDS-CARRIED)*g(t,23.80,24.36);to=to*(1-.30*min(1,abs(spin[i])/480)*I/8)
            w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;U[i]=c
        s.tilt,s.chain,s.legs,s.spin,s.rise=tilt,C,G,spin,U
    def at(s,A,t):
        i=np.clip((t-s.T[0])*(len(s.T)-1)/(s.T[-1]-s.T[0]),0,len(s.T)-1.001);j=int(i);return A[j]+(A[j+1]-A[j])*(i-j)
    def paws(s,t,X,c,l):
        """Where the paws are: on the lamp or the desk, on the edge, free beside him, on the sill."""
        own=lambda f,l,z:v(*X,SEAT+z)+flat(c)*f+flat(c+90)*l;O=[]
        for k,(a,b,g,(d0,d1),(u0,u1),(l0,l1),free) in enumerate((
            (s.a['left'],l['left'],s.grip[0],(22.62,22.92),(23.02,23.42),LEFT[0],own(.190,.060,.155)),
            (s.a['right'],l['right'],s.grip[1],(22.53,22.95),(23.18,23.80),RIGHT[0],lerp(own(.240,-.090,.228),own(*RIGHT[1]),go(t,*RIGHT[2]))))):
            p=lerp(np.asarray(a,float),g,go(t,d0,d1))+up*(.030 if k==0 else .075)*bump(t,d0,(d0+d1)/2,d1)+up*(.022*k)*bump(t,22.50,22.60,22.84)
            p=lerp(p,free,go(t,u0,u1));p=lerp(p,np.asarray(b,float),go(t,l0,l1))+up*(LEFT[1] if k==0 else .026)*bump(t,l0,lerp(l0,l1,.5 if k==0 else .66),l1);O.append(p)
        return O
    def poles(s,t,X,c):
        """Where the elbows point: out behind him while an arm goes round, so that none of them turns over."""
        a,b=s.a['rest'],s.b['rest'];u=go(t,22.5,22.92);r=v(*X,SEAT+.10)-flat(c)*.32-flat(c+90)*.26;high=v(*X,SEAT+.40)-flat(c+90)*.34;out=v(*X,SEAT+.34)-flat(c+90)*.62;m=bump(t,23.02,23.48,24.20)
        low=v(*X,SEAT+.25)+flat(c)*.02+flat(c+90)*.36;sunk=v(*X,SEAT+SUNK[2])+flat(c)*SUNK[0]+flat(c+90)*SUNK[1];low=lerp(low,sunk,go(t,23.04,23.40));n=go(t,22.62,22.90)*(1-go(t,24.0,24.4));L=(lerp(lerp(a['left'][0],b['left'][0],u),low,n),lerp(lerp(a['left'][1],b['left'][1],u),.9,n));k=lerp(a['right'][1],b['right'][1],go(t,23.0,23.4))
        return dict(left=L,right=(lerp(lerp(lerp(lerp(a['right'][0],out,go(t,*TUCK[0])),high,go(t,*TUCK[1])),r,go(t,23.16,23.60)),b['right'][0],go(t,24.06,24.46)),lerp(k,.85,m)))
    def pose(s,t,early=False):
        X=s.seat(t);f,c,h=s.hips(t),s.chest(t),s.head(t);m,l=s.a,Q.base(max(t,24.36),s.shape);h+=(l['faces']+l['head'][0]-s.h1)*go(t,24.3,24.6);tx=s.at(s.tilt,t)
        # He sits up from the lamp, gathers towards the lamp's side, then the stool pulls the seat from under him.
        lean=lerp(m['lean'],11,go(t,22.48,22.90))+5*bump(t,22.84,23.08,23.44)+(3-11)*go(t,23.10,23.66)+(l['lean']-3)*go(t,23.72,24.40);side=m['side']*(1-go(t,22.48,22.92))+l['side']*go(t,23.80,24.50)
        wx=tx+v(-9,0)*bump(t,22.74,22.98,23.16);w3=v(*wx,0);lean+=w3@flat(f);side+=w3@flat(f+90)
        nod=lerp(m['head'][1],2,go(t,22.5,22.8))+3*bump(t,22.84,23.12,23.50)+(l['head'][1]-2)*go(t,23.40,24.16)-5*bump(t,24.0,24.24,24.95)
        roll=9*bump(t,22.86,23.24,23.72)-5*bump(t,23.56,23.86,24.30)
        squash=-.055*bump(t,22.70,22.98,23.20)+.045*bump(t,23.04,23.26,23.62)-.045*bump(t,23.70,23.96,24.24)+.022*bump(t,24.06,24.30,24.78)+m['squash']*(1-go(t,22.5,22.7))+l['squash']*go(t,24.0,24.5)
        left,right=s.paws(t,X,c,l);u=go(t,22.5,22.92)
        p={**F.REST,'at':X,'faces':f,'lean':lean,'side':side,'head':v(h-f,nod,roll),'left':left,'right':right,'squash':squash,'lift':0.,'twist':c-f,'pencil':None,'lies':None,
           'elbow':tuple(lerp(np.array(m['elbow']),np.array([.55,.45]),u)+(np.array(l['elbow'])-np.array([.55,.45]))*go(t,23.5,24.0)),'reach':lerp(m['reach'],0.,go(t,*TUCK[2]))+.05*bump(t,23.0,23.16,23.4),
           'slip':tuple(np.array(m['slip'],float)*(1-u)+np.array(l['slip'],float)*go(t,23.70,24.40)),'rest':s.poles(t,X,c),'tail':(0,0),'hang':0.}
        q=np.array(m.get('finger',(0,0,0)),float);p['finger']=q*(1-go(t,22.50,22.66))
        p['chain']=s.at(s.chain,t);p['root']=lerp(ROOT[0],CLOSE,go(t,22.98,23.36)*(1-go(t,23.84,24.36)));p['pitch']=s.at(s.rise,t)+2*math.sin(t*1.3)*np.arange(9)/8
        # At the desk his right knee is under the top, not in its edge: turned away from it a little, and lower.
        u=1-go(t,*KNEE);p['legs']=s.at(s.legs,t)+v(0,26,0,0)*u;p['low']=.035*u;p['open']=16*bump(t,23.00,23.42,24.06);p['stool']=45+90*go(t,23.0,23.90);p['gaze']=34*bump(t,22.75,22.90,23.44)-10*go(t,23.7,24.0);p['lid']=bump(t,22.90,23.00,23.18)
        p['ears']=go(t,22.73,22.83)*(1-go(t,23.2,23.8))
        # Breath, and the tail that is never quite still.
        return stretched(p,go(t,22.5,22.8)*s.gives(t))
    def gives(s,t):
        """How much of `stretched` is left at the sill. He was made for ending at 25.0; from there it settles within .2 s, or his right arm would reach its full length at 25.13 and snap straight."""
        m=lambda t:1-go(t,24.5,25.5)
        if t<=25.:return m(t)
        u=min(1.,(t-25.)/.2);return m(25.)+(m(25.01)-m(24.99))/.02*.2*(u-(u**3-u**4/2))
def stretched(p,much=1.,soft=.12):
    """An arm never snaps straight: towards its full length it gives less and less, and takes the paw along."""
    O=F.figure(p);L=(F.UPPER+F.FORE)*(1+p['reach'])*F.TALL*.985;p=dict(p)
    for n in('left','right'):
        s=O['arm '+n+' shoulder'][1][:3,3];d=p[n]-s;l=np.linalg.norm(d);a=L*(1-soft)
        if l>a:p[n]=lerp(p[n],s+d/l*(L-L*soft*math.exp(-(l-a)/(L*soft))),much)
    return p
MOVES={};HEAD=('head','nose','eye left','eye right','ear left','ear right','quiff')
def moves(shape):
    if shape not in MOVES:w=Window(shape,press.lamp(shape));MOVES[shape]=[slide.Slide(shape,(go,bump,even)),press.Press(shape,(go,bump,even),w),w,back.Back(shape,(go,bump,even,CARRIED,STANDS,TAIL,CLOSE,stretched,SUNK),w)]
    return MOVES[shape]
def move(t,shape='wide'):
    for m in moves(shape):
        if m.start<=t<m.end:return m.pose(t)
def body(p,missing=None):
    """figure.py, and what it doesn't know yet."""
    O=F.figure(p,missing)
    if 'chain' not in p:return O
    x,y=p['at'];O0=v(x,y,SEAT);T=F.TALL;f=heading(p['faces']);L=heading(p['faces']+90);B=np.stack([f,L,up],1)
    grown=lambda q:O0+(q-O0)*T;ball=lambda q,r,M=B:('ball',F.put(grown(q),M,np.asarray(r,float)*T));limb=lambda a,b,r:('limb',F.along(grown(a),grown(b),r*T))
    H=v(x,y,SEAT)+f*(p['seat']-.01)+v(*p['slip'],0)+up*.078
    S_=room['stool'];floor=-room['desk']['floor'];st=v(x,y,0)
    for i in range(4):h=heading(p['stool']+90*i);O['stool leg %d'%i]=('limb',F.along(st+h*S_['radius']*.72+up*(S_['seat']-S_['thick']),st+h*S_['radius']*1.12+up*floor,.013))
    for j,(n,k) in enumerate((('left',1),('right',-1))):
        # Short below the knee, the foot drawn up: as painted.
        a,b=p['legs'][j]+k*p['open'],math.radians(p['legs'][2+j]);g=heading(p['faces']+a);g2=heading(p['faces']+a*1.6);h=H+L*k*.058;d=b+math.radians(13)
        kn=h+g*.110+np.cross(up,g)*k*.024+up*(.004+.020*math.sin(b)-(p.get('low',0.) if k<0 else 0));fo=kn+(-up*math.cos(d)+g2*math.sin(d))*.080
        O['leg '+n+' thigh']=limb(h-up*.012,kn,.056);O['leg '+n+' knee']=ball(kn,(.050,)*3);O['leg '+n+' shin']=limb(kn,fo,.036)
        d=math.radians(37)+b*.55;toe=unit(g2*math.cos(d)+up*math.sin(d));M=np.stack([toe,np.cross(up,g2),np.cross(toe,np.cross(up,g2))],1);O['foot '+n]=ball(fo+toe*.030-up*.004,(.056,.032,.024),M)
    q=H+heading(p['chain'][0])*p.get('root',ROOT[0])+up*ROOT[1]
    for i in range(10):
        if i:e=math.radians(p['pitch'][i-1]);q=q+(heading(p['chain'][i])*math.cos(e)+up*math.sin(e))*PIECE
        O['tail %d'%i]=ball(q,(THICK[i],)*3)
    # Over the page he puts his head forward and a little up on his neck; without it the scarf would come over his mouth.
    if p.get('neck'):
        a,b=p['neck'];n=O['head'][1][:3,0];n=v(n[0],n[1],0);n=n/np.linalg.norm(n)*a+up*b
        for k in HEAD:O[k][1][:3,3]+=n
    # The ears turn to what he hears: back, and up a little.
    for n,k in(('left',1),('right',-1)):
        m=O['ear '+n][1];G=O['head'][1][:3,:3]/np.linalg.norm(O['head'][1][:3,:3],axis=0);E=F.turn(G[:,2],52*k*p.get('ears',0.));m[:3,:3]=E@m[:3,:3];m[:3,3]+=(G[:,2]*.010-G[:,0]*.012)*p.get('ears',0.)
    return O
