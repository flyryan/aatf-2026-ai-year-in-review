"""Moves 2 and 3, one gesture: he looks up from the page he has just finished to the lamp, leans in, reaches over,
hooks his finger behind the lever and pulls it down towards him, and the pull goes on into the way home. The way of body, paw,
finger and elbow is read off a motion study (study.json, 24 readings a second); here it gets its times, and at the lever a curve
of its own. In the study he pressed a button that stood in the lever's place, so the arm's way is still measured to that place.
His body sits towards the lamp from the start, as he is painted there: only his head is a little lower, and his eyes are on the page."""
import json,os
import numpy as np
import poses as Q,figure as F
from room import heading,up,LEVER,PIVOT,FLAT,tip
D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'study.json')))
# When: his eyes, then his head go up from the page to the lamp; the clip's readings against the film's time, for the body and, a little later, the arm;
# the finger is where it takes hold, the lever snaps over, the lamp is out; the finger lets go, the paw is home.
EYES=(20.70,21.06);HEAD=(20.52,21.20);BODY=((20.40,16.4),(21.56,50));ARM=((21.08,36),(21.98,62));TOUCH=(21.62,22.01);CLICK=22.08;LIFT=22.18;BACK=((22.18,18),(22.90,33));HOME=22.94;GRIP=(22.26,22.955,.35,.55);FADE=(22.50,22.86);AIM=(22.60,22.95)
ABOVE=(.005,.040,20.98,21.34)            # until he reaches, paw and elbow lie this much higher: on the keys, not in them
# How his head is held while he looks at the page, against the lamp: turned, lower, tilted; how far forward and up on the neck; how far his lids are down.
PAGE=(-3.,9.,0.);NECK=(.010,.009);LOW=.38
GIVES=.0027                             # the study's finger goes this much deeper at the click
# The lever on the lamp's foot stands in room.json and room.py: its pivot; how far from it the middle of the round tip is; how it leans, in
# degrees from upright, to the right positive: almost upright with the lamp on, down towards him with the lamp off. At OVER it snaps over by itself.
LONG,ON,OFF,OVER=LEVER['long'],LEVER['on'],LEVER['off'],20.
FROM,MEETS,JOIN=21.24,22.00,22.62        # one curve: from the keys over the lever, down behind it (touch), pull, and on into the way home
# Where the hook goes before the touch, in metres from the upright lever's tip, along the picture and up: over it, past it, down behind it.
HOOK=((21.55,.080,-.001),(21.76,.036,.036),(21.88,.001,.0315),(21.95,-.0065,.0095))
PULLS=((22.14,.0015,.0165),(22.22,.020,.0190),(22.32,.037,.003),(22.43,.047,-.034))       # after it, from the lever's tip where it lies now: off over it, round it and down
LEANS=8.                                 # degrees he leans further towards the lever, and back
START=FLAT*.0496+up*.0083           # where the hanging paw has the place that will hook, against its fingertip; as the grey finger takes this place over
def even5(u):u=np.clip(u,0,1);return u**3*(10-15*u+6*u*u)
def spline(x,y,first,last):
    """The smooth curve (cubic, no jump in speed or force) through y at the times x, with these speeds at its two ends."""
    x,y=np.array(x,float),np.array(y,float);h=np.diff(x);d=np.diff(y,axis=0)/h[:,None];n=len(x);A=np.eye(n);b=np.array([first,*[0*y[0]]*(n-2),last],float)
    for i in range(1,n-1):A[i,i-1:i+2]=h[i],2*(h[i-1]+h[i]),h[i-1];b[i]=3*(h[i]*d[i-1]+h[i-1]*d[i])
    v=np.linalg.solve(A,b)
    def at(t):
        i=min(max(int(np.searchsorted(x,t,'right'))-1,0),n-2);u=(t-x[i])/h[i]
        return y[i]*(1+2*u)*(1-u)**2+v[i]*h[i]*u*(1-u)**2+y[i+1]*u*u*(3-2*u)+v[i+1]*h[i]*u*u*(u-1)
    return at
def lever(t,hook):
    """How far the lever leans: the finger takes it along to the middle of its way, then it snaps over ahead of it."""
    if t<MEETS:return ON
    if t<CLICK:
        x=(hook(t)-PIVOT)[0]/FLAT[0]/LONG;return float(min(OVER,max(ON,np.degrees(np.arcsin(np.clip(x,-1,1))))))
    u=(t-CLICK)/.030;return float(OVER+(OFF-OVER)*u if u<1 else OFF-3.5*np.exp(-(u-1)/.9)*np.sin((u-1)*2.6))
class Curve:
    """Readings, 24 a second, as a curve without a jump in speed."""
    def __init__(s,rows):s.y=np.array(rows,float)
    def at(s,f):
        y=s.y;f=min(max(f,0),len(y)-1.0001);i=int(f);u=f-i;g=lambda k:y[min(max(k,0),len(y)-1)];w=((1-u)**3/6,(3*u**3-6*u*u+4)/6,(-3*u**3+3*u*u+3*u+1)/6,u**3/6)
        return sum(a*g(i-1+k) for k,a in enumerate(w))
def clock(t,A,soft=.10):
    """The clip's moment that belongs to a moment of the film: even between A's two, starting and ending softly."""
    (t0,f0),(t1,f1)=A;r=(f1-f0)/(t1-t0);h=lambda x:soft*np.log1p(np.exp(np.clip(x/soft*3,-60,60)))/3
    return f0+r*(h(t-t0)-h(t-t1))
class Press:
    start,end=20.00,22.96                # long before he comes into the picture
    beats=dict(looks=EYES[0],reach=[ARM[0][0],ARM[1][0]],touches=TOUCH[1],gives=[CLICK-.06,CLICK],click=CLICK,lifts=LIFT,home=HOME)
    def __init__(s,shape,tools,window):
        s.go,s.bump,s.even=tools;s.shape=shape;s.w=window;s.b=lamp(shape);s.a1,s.b1=[{k:Curve(D[n][k]) for k in('paw','finger','q','near')} for n in('a1','b1')];s.h1=s.b['faces']+s.b['head'][0]
        # the hook's way: from the clip's reach, with its speed, to the clip's way home, with its speed
        h=.02;w=lambda t:s.way(t)+Q.FINGER+START;v=lambda t:s.home(t)+Q.FINGER;o=tip(ON);K=[(FROM,w(FROM))]+[(t,o+FLAT*x+up*z) for t,x,z in HOOK]+[(MEETS,o),(MEETS+.045,tip(3.)),(CLICK,tip(OVER))]+[(t,tip(OFF)+FLAT*x+up*z) for t,x,z in PULLS]+[(JOIN,v(JOIN))]
        s.hook=spline([k[0] for k in K],[k[1] for k in K],(w(FROM+h)-w(FROM-h))/2/h,(v(JOIN+h)-v(JOIN-h))/2/h)
    def point(s,t):
        """The place on the paw that hooks behind the lever, all the way."""
        return s.way(t)+Q.FINGER+START if t<FROM else s.hook(t) if t<JOIN else s.home(t)+Q.FINGER
    def home(s,t):
        r=s.b1['paw'].at(clock(t,BACK));return r+(s.w.grip[1]-r)*s.even(t,*GRIP)
    def way(s,t):
        f=clock(t,ARM);A=np.array(s.b['right'],float)+up*GIVES;r=s.a1['paw'].at(f);return r+(A-r)*s.go(t,*TOUCH)+up*ABOVE[0]*(1-s.go(t,*ABOVE[2:]))
    def pose(s,t):
        go,bump,even=s.go,s.bump,s.even;b=s.b;p=s.w.pose(t,early=True);q=s.a1['q'].at(clock(t,BODY));base=s.b
        # The body, as in the clip: leans in while he looks, and sits up as the arm goes long. Afterwards it is the turn's.
        on=1-go(t,21.90,CLICK-.02);d=q*on
        p['lean']+=d[0];p['side']+=d[1];p['twist']+=d[2];p['slip']=tuple(np.array(p['slip'],float)+d[3:5]*(on>0));h=np.array(p['head'],float);h[0]+=d[5];h[1]+=d[6]
        # The head goes up from the page and is with the body's movement from 21.2 on; the eyes are ahead of it.
        u=1-float(even5((t-HEAD[0])/(HEAD[1]-HEAD[0])));p['head']=h+np.array(PAGE)*u;p['neck']=tuple(np.array(NECK)*u) if u>0 else None
        # As the arm comes home he sits up a little, before he leans in to push off. And a small push from the shoulder at the click.
        p['lean']-=2.6*bump(t,22.16,22.46,22.84)
        p['lean']+=LEANS*bump(t,21.36,21.93,22.48)
        push=bump(t,CLICK-.08,CLICK,CLICK+.12)-go(t,21.68,21.98)*(1-go(t,CLICK+.10,CLICK+.40));p['lean']+=.9*push;p['squash']+=-.012*bump(t,20.86,21.16,21.60)-.004*bump(t,CLICK-.08,CLICK,CLICK+.12)
        # The near paw goes the clip's way too, and is by 21.50 where the turn finds it (upright that is 40 mm nearer to him).
        if t<22.0:n=s.a1['near'];p['left']=n.at(clock(t,BODY))+(np.asarray(p['left'],float)-n.at(clock(22.,BODY)))*go(t,20.62,21.50)+up*.010*bump(t,21.00,21.18,21.40)
        # The paw goes the clip's way. What the clip waits before it presses is left out: the finger sinks while it still comes near.
        A=np.array(b['right'],float)+up*GIVES
        if t<CLICK+.03:
            f=clock(t,ARM);r=s.a1['paw'].at(f);fin=s.a1['finger'].at(f);k=go(t,*TOUCH);r=r+(A-r)*k;fin=fin+(Q.FINGER-fin)*k
            r=r-up*GIVES*go(t,CLICK-.06,CLICK)+up*ABOVE[0]*(1-go(t,*ABOVE[2:]))
        else:
            f=clock(t,BACK);z=go(t,LIFT-.02,LIFT+.16);r=s.b1['paw'].at(f)+(A-up*GIVES-s.b1['paw'].at(BACK[0][1]))*(1-z);fin=s.b1['finger'].at(f);fin=fin+(Q.FINGER-fin)*(1-z)
            r=r+(s.w.grip[1]-r)*even(t,*GRIP);fin=fin*(1-go(t,22.44,22.84))
        if FROM<=t<JOIN:r=s.hook(t)-Q.FINGER-START*(1-even5((t-FROM)/.5))
        p['right'],p['finger']=r,fin
        # The arm is as long as it has to be to get there, and the elbow hangs from it, low beside the keys (as in the clip).
        sh=F.figure({**p,'rest':None})['arm right shoulder'][1][:3,3];far,e=hang(sh,r,.047+ABOVE[1]*(1-go(t,*ABOVE[2:])));k=go(t,ARM[1][0]-.10,TOUCH[1])*(1-go(t,LIFT,LIFT+.12))
        aim,much=p['rest']['right'];m=(sh+r)/2;e=m+(e-m)/np.linalg.norm(e-m)*.35
        if t<LIFT+.12:e=e+(np.asarray(b['rest']['right'][0])-e)*k;far+=(b['reach']-far)*k
        k=go(t,*AIM);p['rest']=dict(p['rest'],right=(e+(np.asarray(aim)-e)*k,1+(much-1)*k));p['reach']=far+(p['reach']-far)*go(t,*FADE)
        p['gaze']=0.;p['down']=1-go(t,*EYES);p['lid']=LOW*p['down']+bump(t,22.12,22.21,22.36)+p['lid'];return p
def hang(sh,pa,h=.047):
    """How long the right arm is for this distance, and where its elbow is: below the line, h above the desk, else out to his right."""
    d=pa-sh;D=np.linalg.norm(d);soft=lambda x,w:w*np.log1p(np.exp(np.clip(x/w,-60,60)));far=2.6*soft(D-.284,.016);a,b=[n*F.TALL*(1+far) for n in(F.UPPER,F.FORE)]
    e=d/D;y=np.cross(e,up);y/=np.linalg.norm(y);x=np.cross(y,e);c0=(a*a+D*D-b*b)/2/D;c=sh+e*c0;r=np.sqrt(max(1e-6,a*a-c0*c0));cs=(h-c[2])/(r*x[2]);side=np.sqrt(soft(1-cs*cs,.10));q=np.array([min(1,max(-1,cs)),side]);q/=np.linalg.norm(q)
    return far,c+r*(x*q[0]+y*q[1])
def lamp(shape,t=22.50):
    """He at the lamp, as painted: the pose in which the turn begins."""
    b={**F.REST,**Q.base(21.0,shape),**Q.poses(shape)['lamp']};b['right']=Q.knob-Q.FINGER+up*(.0108*F.TALL-GIVES);b['left']=np.asarray(b['left'],float);b['at']=np.asarray(b['at'],float)
    n=Q.base(21.0,shape);r=dict(n['rest']);r.update({k:(np.asarray(v[0],float),v[1]) for k,v in b['rest'].items()});b['rest']=r;b['squash']=.00195;b['pencil']=None
    b['tail']=np.array([b['tail'][0]+3*np.sin(t*1.9),2*np.sin(t*1.3)]);b['gaze']=b['lid']=b['ears']=0.;import moves;return moves.still_tail(b,t)
