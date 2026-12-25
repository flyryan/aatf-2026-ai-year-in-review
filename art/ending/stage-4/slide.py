"""Move 1: at the keyboard he looks over to the page, leans across, takes the desk's front edge with his right paw and pulls;
the stool runs along the desk with him, and he settles before the page. The order of things is a motion study's:
the head goes first, the trunk is nearly down when the stool gives way, it comes up again while he slides, the tail lies flat
behind him as long as he is fast and swings up last. He stays in profile; the pencil stays in his left paw."""
import math
import numpy as np
import poses as Q,figure as F
from room import room,heading,unit,up
v=lambda *p:np.array(p,float)
# How steeply the tail's pieces rise at the keyboard and before the page, read off his painted drawings, and how far
# round to his right it lies.
TAP=np.array([9,54,84,97,89,65,12,-63,-97.]);PAGE=np.array([-37,-32,-21,10,34,50,51,14,-51.]);ROUND=(10,58)
LOOKS=(5.08,5.54);LEAN=((5.10,5.59),(5.78,6.46));PAW=(5.09,5.55);GRIP=v(.532,-.797,.028);LETS=(6.20,6.56);RUN=(5.60,6.40)
ROUNDS=.075                             # so far the right paw goes round behind the left one
SETTLES=(6.95,7.90)                      # what is left between him and the pose that is held above the page
RISES=(5.80,6.56)                        # the pencil goes up below his chin
CARRY=(.180,.030,-.060);BACK=(0.,.36,.16)   # the left paw, from its shoulder, while he leans and slides, and where its elbow points
# At the end his left paw is below his chin with the pencil, as he is painted there: paw, and the pencil's point.
CHIN=(.150,.040,.200);POINT=(.198,.040,.122)
class Slide:
    start,end=4.00,8.00
    beats=dict(looks=LOOKS[0],pushes=[PAW[1]],start=RUN[0],end=RUN[1],lets=LETS[0],lands=[LETS[1]],sits=6.80,tail=7.10)
    def __init__(s,shape,tools):
        s.go,s.bump,s.even=tools;s.shape=shape;s.K,s.P=[v(*room['places'][k]) for k in 'KP'];s.a,s.b=Q.base(LOOKS[0],shape),Q.base(6.9,shape);s.simulate()
    def seat(s,t):return s.K+(s.P-s.K)*s.even(t,*RUN,.40,.52)
    def hips(s,t):return s.a['faces']+18*s.go(t,5.30,5.70)+(s.b['faces']-s.a['faces']-18)*s.even(t,5.78,6.62)
    def simulate(s,hz=960):
        T=np.arange(4.0,s.end+1,1/hz);n=len(T);dt=1/hz;s.T=T;P=np.array([s.seat(t) for t in T]);V=np.gradient(P,dt,axis=0);A=np.gradient(V,dt,axis=0);f=np.array([s.hips(t) for t in T]);spin=np.gradient(f,dt);fast=np.linalg.norm(V,axis=1)/.66
        # Trunk: the stool runs away under it, then stops under it. Degrees, in the room.
        tilt=np.zeros((n,2));q=np.zeros(2);w=np.zeros(2);k,z=2*math.pi*1.45,.44
        for i in range(n):w+=dt*(-k*k*q-2*z*k*w-k*k*A[i]*2.4);q=q+dt*w;tilt[i]=q
        # Tail: where each piece points and how it rises, one after the other; the faster he goes, the flatter and straighter behind him.
        I=np.arange(10);way=1-(1-I/9)**1.7;g=np.array([s.go(t,5.85,6.60) for t in T]);C=np.zeros((n,10));c=f[0]+180+ROUND[0]*way;w=np.zeros(10);k,z=2*math.pi*3.0,.50
        for i in range(n):
            e=f[i]+180+(ROUND[0]+(ROUND[1]-ROUND[0])*g[i])*way;u=.55*min(1,fast[i]);e=e+(360-e)*u*way
            to=np.concatenate([[e[0]],c[:-1]+np.diff(e)]);w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;C[i]=c
        U=np.zeros((n,9));I=np.arange(9);c=TAP.copy();w=np.zeros(9);k,z=2*math.pi*2.1,.46
        for i in range(n):
            if i%8==0:
                h=np.array([s.go(T[i]-j*.022,5.75,6.35) for j in I]);d=np.array([fast[max(0,i-int(j*.022*hz))] for j in I]);to=TAP+(PAGE-TAP)*h;flat=np.array([-20,-8,2,8,12,16,18,14,4.]);to=to+(flat-to)*.72*np.minimum(1,d)
            w+=dt*(k*k*(to-c)-2*z*k*w);c=c+dt*w;U[i]=c
        # Legs: they hang back as the stool goes off, and swing on as it stops. Knee: round to his side; shin: forward.
        G=np.zeros((n,4));q=np.zeros(4);w=np.zeros(4);k,z=2*math.pi*np.array([1.9,2.1,1.7,1.9]),.38
        for i in range(n):
            a=A[i];F_,L_=heading(f[i])[:2],heading(f[i]+90)[:2];to=np.array([-(a@L_)*3.2]*2+[-(a@F_)*5.0-abs(a@L_)*1.5]*2);w+=dt*(k*k*(to-q)-2*z*k*w);q=q+dt*w;G[i]=q
        s.tilt,s.chain,s.rise,s.legs=tilt,C,U,G
    def at(s,A,t):
        i=np.clip((t-s.T[0])*(len(s.T)-1)/(s.T[-1]-s.T[0]),0,len(s.T)-1.001);j=int(i);return A[j]+(A[j+1]-A[j])*(i-j)
    def pose(s,t,early=False):
        import press
        go,bump,even=s.go,s.bump,s.even;m,l=Q.base(min(t,LOOKS[0]),s.shape),Q.base(max(t,6.9),s.shape);X=s.seat(t) if t<6.9 else np.array(l['at'],float);f=s.hips(t)+(l['faces']-s.b['faces']);u=go(t,5.70,6.60);mix=lambda a,b,k:np.asarray(a,float)+(np.asarray(b,float)-np.asarray(a,float))*k
        # The last tap of the pencil on the wood falls while he already looks over: the paw finishes it.
        tap=lambda t:sum(Q.ease(w-.24,w-.10,t)*(1-Q.ease(w-.08,w,t)) for w in Q.CUES['wood'][-1:]);k=tap(t)-tap(min(t,LOOKS[0]));m={**m,'left':m['left']+up*.022*k,'pencil':m['pencil']+up*.040*k}
        # Over to the page: a lean of the whole trunk towards the far end of the desk, up again while the stool catches up.
        w=heading(168)*26*go(t,*LEAN[0])*(1-even(t,*LEAN[1],.4,.5));tx=s.at(s.tilt,t);w=w+v(*tx,0);lean=mix(m['lean'],l['lean'],u)+w@heading(f);side=mix(m['side'],l['side'],u)+w@heading(f+90)
        twist=15*go(t,5.32,5.62)-25*even(t,5.66,6.14,.4,.4)+10*go(t,6.20,6.76)
        # Head: eyes first, then straight to the page, and it stays on it while the body comes after.
        ha,hb=m['faces']+m['head'][0],s.b['faces']+s.b['head'][0];h=ha+(hb+7-ha)*even(t,LOOKS[0]+.03,LOOKS[1],.42,.42)-7*go(t,5.75,6.5)
        nod=mix(m['head'][1],l['head'][1],go(t,5.86,6.62))+4*bump(t,LOOKS[0],LOOKS[0]+.19,LOOKS[1])-4*go(t,5.36,5.70)*(1-go(t,5.86,6.40))+3*bump(t,6.28,6.50,6.90);roll=mix(m['head'][2],l['head'][2],u)-6*bump(t,5.28,5.62,6.20)+3*bump(t,6.20,6.46,6.90)
        squash=mix(m['squash'],l['squash'],u)-.030*bump(t,5.34,5.60,5.80)+.022*bump(t,5.64,5.90,6.26)-.028*bump(t,6.28,6.50,6.80)+.010*bump(t,6.64,6.86,7.20)
        # Left paw: the pencil goes along in front of his chest, and from there below his chin.
        own=lambda a,b,z:v(*X,-.13+z)+heading(f+twist)*a+heading(f+twist+90)*b;c1,c2=even(t,5.24,5.72,.45,.48),even(t,*RISES,.45,.48)
        chin=v(*s.P,-.13)+heading(s.b['faces'])*CHIN[0]+heading(s.b['faces']+90)*CHIN[1]+up*CHIN[2];pa,pb=m['pencil']-m['left'],heading(s.b['faces'])*(POINT[0]-CHIN[0])+heading(s.b['faces']+90)*(POINT[1]-CHIN[1])+up*(POINT[2]-CHIN[2]);pc=heading(f+60)*.012-up*.062;d=mix(mix(pa,pc,c1),pb,c2);n=(1-c2)*((1-c1)*np.linalg.norm(pa)+c1*np.linalg.norm(pc))+c2*np.linalg.norm(pb);held=d/np.linalg.norm(d)*n
        # Right paw: off the keys, over to the edge; there it stays while he comes past; then on to the wood before the page.
        a,b=even(t,*PAW,.45,.48),go(t,*LETS);right=mix(mix(m['right'],GRIP,a),l['right'],b)+v(0,ROUNDS,0)*bump(t,PAW[0],PAW[0]+.23,PAW[1]+.02)+up*(.045*bump(t,PAW[0],PAW[0]+.18,PAW[1])+.022*bump(t,LETS[0],LETS[0]+.16,LETS[1]))
        p={**F.REST,**l,'at':X,'faces':f,'lean':float(lean),'side':float(side),'twist':twist,'head':v(h-f+(l['faces']+l['head'][0]-hb),nod,roll),'left':m['left'],'right':right,'pencil':None,'squash':float(squash),'elbow':tuple(mix(m['elbow'],l['elbow'],u)),'slip':tuple(heading(168)[:2]*.030*go(t,*LEAN[0])*(1-go(t,5.70,6.20))+mix(m['slip'],l['slip'],u)),'tail':(0,0),'hang':0.,'lies':l['lies'] if t>7 else None,'reach':0.}
        p['chain']=s.at(s.chain,t)+l['faces']-s.b['faces']-3*math.sin(t*1.9)*(np.arange(10)/9)**1.3;p['pitch']=s.at(s.rise,t)+2*math.sin(t*1.3)*np.arange(9)/8;p['root']=.130;p['legs']=s.at(s.legs,t)+v(0,26,0,0);p['low']=.035;p['open']=0.;p['stool']=45.
        O=F.figure({**p,'rest':None});sl=O['arm left shoulder'][1][:3,3];g=f+twist;carry=sl+heading(g)*CARRY[0]+heading(g+90)*CARRY[1]+up*CARRY[2]
        left=mix(mix(m['left'],carry,c1),chin,c2)+up*(.020*bump(t,5.26,5.42,5.62));p['left'],p['pencil']=left,left+held
        sh=O['arm right shoulder'][1][:3,3];far,e=press.hang(sh,right,.060+.032*go(t,6.16,6.60));k=go(t,5.12,5.34);q=(sh+right)/2;e=q+(e-q)/np.linalg.norm(e-q)*.35;aim,much=l['rest']['right'];z=go(t,*SETTLES);back=own(*BACK);n=go(t,5.26,5.60)*(1-go(t,6.10,6.66));p['rest']=dict(left=(back,.9*n),right=(e if much==0 else mix(aim,e,k*(1-z)),k*(1-z)+(1-k*(1-z))*much));p['reach']=far*k*(1-z);p['far']=far
        p['gaze']=24*bump(t,5.02,5.15,5.50);p['lid']=bump(t,5.14,5.24,5.40);p['ears']=0.;return p
