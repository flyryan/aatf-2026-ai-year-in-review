"""What he does, second by second. act(t,shape) gives his pose for moves.body(), scene(t) what else
changes: leaf, dots, lamp, tube, bursts, the pressed word. Times come from the film's cues, places
from room.json; the key poses stand in poses(shape). Between them every number runs on smoothly and
never beyond its neighbours: that is base(t,shape). Where moves.py has a movement, act() takes that;
the movements themselves ask base() where they begin and end."""
import math
import numpy as np
from room import room,cues,on_page,on,at,dots,up,heading,depth,f as LENS
from figure import REST,LIES,STANDS,CARRIED,TYPES,SITS
CUES=cues()
WAITS=CUES['rise'][0]+.2                 # from here he sits at the lamp; the stool is back, the camera not yet
K,P,W,Q=[np.array(room['places'][n],float) for n in 'KPWQ']   # Q: square in front of the pad, while the camera is above it and nobody sees him
v=lambda *p:np.array(p,float)
def ease(a,b,t):
    u=min(1.,max(0.,(t-a)/(b-a))) if b>a else float(t>=a);return u*u*(3-2*u)
T=room['pad']['wide']['turn'];EX,EY=heading(T),heading(T+90)   # the page's right and up; he sits below it and looks up along EY
LEAF=.004                               # last year's leaf, open on the pad's left, lies on the desk
knob=on(157,432,room['lamp']['thick'])+up*14*depth(on(*room['lamp']['foot']))/LENS   # beside the lever on the lamp's foot, half way up: the place the arm's way in press.py is measured to
FINGER=v(-.05,.098,-.049)               # from the middle of the right paw to the tip of the finger, at the lamp
def paper(shape,x,y,z=.012):
    """A place on the pad, in parts of its width and height."""
    w,h=room['pad'][shape]['size'];return on_page(shape,x*w,y*h,z)
def carried(shape,a,n=24):
    """Last year's leaf on its way over the fold, a 0 to 1: places (x in parts of the width, height in
    metres) from the fold to its free edge. The edge stays low, in his paw; the paper bulges over it."""
    w=room['pad'][shape]['wide'];g=math.pi*a;end=np.array([w*math.cos(g),(.26*w*math.sin(g))]);u=np.linspace(0,1,n+1)[:,None];s=math.sin(g)
    def way(k):
        A,B,C,E=np.zeros(2),np.array([w*.30*math.cos(g),k]),end+np.array([-w*.30*math.cos(g)*(1-s),k*.9]),end
        return (1-u)**3*A+3*u*(1-u)**2*B+3*u*u*(1-u)*C+u**3*E
    long=lambda c:np.linalg.norm(np.diff(c,axis=0),axis=1).sum();lo,hi=0.,w
    for _ in range(30):
        k=(lo+hi)/2;lo,hi=(k,hi) if long(way(k))<w else (lo,k)
    c=way(lo);c[:,1]+=.0125*(1-a)+.0045*a;return c/np.array([w,1])
def corner_of(shape,a):
    # His fingers have it there; the middle of the paw is nearer to him, so that the arm comes from below.
    x,z=carried(shape,a)[-1];return paper(shape,x,.84,z+.016)-EY*.036+EX*(.026*a-.024*(1-a))
def hold(tip):
    """Where the left paw is when the pencil's point is there."""
    return np.asarray(tip,float)-EX*.046-EY*.012+up*.022
def lying(shape):
    """The pencil's place on last year's leaf, beside the fold: point (up the page), end."""
    m=(paper(shape,0,.52,LEAF)-EX*.027);d=-EY*math.cos(.09)-EX*math.sin(.09);return m-d*.071+up*.0062,m+d*.071+up*.0062
def poses(shape='wide'):
    q=lambda x,y,z=.012:paper(shape,x,y,z);first,last=[on_page(shape,*dots(shape)[i],.0125) for i in(0,2)];lie=(lying(shape)[0]+lying(shape)[1])/2
    free=dict(left=(v(.4,-.9,0),0.),right=(v(.7,-.8,0),0.));S=T+90
    # The pad lies square in front of him. Elbows out, both arms from below. desk(x,y): from the
    # middle of the pad's lower edge, metres along the page's own ways.
    low=on_page(shape,room['pad'][shape]['size'][0]/2,room['pad'][shape]['size'][1]);desk=lambda x,y,z=.026:low+EX*x+EY*y+up*z
    left,right=(desk(-.21,-.13,.05),.8),(desk(.10,-.15,.03),.9);both=dict(left=left,right=right);chest=lambda x,y,z:v(*Q,0)+EX*x+EY*y+up*z;pen=dict(left=chest(-.05,.150,.075),pencil=chest(-.075,.185,.020));idle=dict(pen,right=desk(.095,-.045));chin=v(*P,.07)+heading(S+6)*.150+heading(S+96)*.040
    corner=q(.57,1.05,.026) if shape=='tall' else q(.79,1.0,.026)   # the right paw, flat on the page's lower edge, right of the dots
    def press(high):   # what lies under the movement of press.py; act() has what is seen
        # The far arm goes out long, its elbow low behind the bandana; it is drawn a third longer than his own.
        a=knob+up*(high+.0114)-FINGER   # the tip is a ball of 11.4 mm, its underside is there
        return dict(at=P,faces=S+45,lean=-7,side=5,twist=-8,slip=tuple(EY[:2]*.035-EX[:2]*.022),head=(20,12,0),**lies_,left=desk(0,-.114),right=a,finger=FINGER,elbow=(.6,.1),reach=.34,rest=dict(right=(v(.59,-.60,-.25),1.)))
    # The right knee is under the desk's top, turned away from its edge. The tail as painted: at the keyboard, at the page, at the lamp, at the window.
    knee=dict(legs=(0,26,0,0),low=.035);types=dict(knee,rise=TYPES,sweep=10);sits=dict(knee,rise=SITS,sweep=58);lies_=dict(knee,rise=LIES,tail=(-34,0));stands=dict(rise=STANDS,tail=(22,0));pad=dict(at=Q,faces=S,lean=16,head=(0,10,0),elbow=(.6,.6),rest=both,**sits)
    if shape=='tall':pad.update(lean=9,rest=dict(both,right=(desk(.03,-.15,.03),1.)))   # the tall picture sees further down: his head stays out of it, his elbow close
    def round_(at,faces):
        F,L=heading(faces),heading(faces+90);on_=lambda k:v(*at,.012)+F*.122+L*k*.088   # on the thigh, just above the knee
        return dict(at=at,faces=faces,lean=-4,head=(38,-6,4),left=on_(1),right=on_(-1),elbow=(.45,.45),squash=.04,hang=-1.,tail=(-31,0),rise=CARRIED)
    D={
 'tap':dict(types,at=K,faces=126,lean=9,head=(4,0,0),left=on(512,482,.045),right=on(612,420,.05),pencil=on(476,541),elbow=(.45,.5)),
 'over':dict(types,at=K,faces=130,lean=10,head=(16,16,0),left=on(512,482,.045),right=on(612,420,.05),pencil=on(476,541),elbow=(.45,.5)),
 'keys':dict(types,at=K,faces=124,lean=12,head=(2,2,0),left=v(.652,-.706,.046),right=v(.843,-.684,.0465),elbow=(.45,.5)),
 # He pulls himself along the desk's front edge with his right paw; his feet do not reach the floor.
 'pull':dict(types,at=K,faces=140,lean=16,head=(6,10,0),left=v(.80,-.875,.03),right=v(.675,-.785,.026),elbow=(.5,.4),squash=-.05),
 'slide':dict(at=(K+P)/2,faces=134,lean=-12,head=(8,10,4),left=v(.645,-.865,.06),right=v(.64,-.74,.09),elbow=(.5,.6),squash=.04,**dict(knee,rise=np.add(TYPES,SITS)/2,sweep=34)),
 # Landed: he looks at the pad, the pencil below his chin, the right paw on the wood in front of it.
 'page':dict(at=P,faces=S+6,lean=9,head=(30,18,0),left=chin,pencil=chin+heading(S+6)*.048-up*.078,right=idle['right'],elbow=(.6,6),**sits),
 'aside':dict(pad,lean=4,head=(4,18,0),**idle),
 # The leaf: his right paw has its corner, carries it over and smooths it down beside the fold.
 'leaf':dict(pad,**pen,right=corner_of(shape,0)),
 'half leaf':dict(pad,lean=20,faces=S+6,**pen,right=corner_of(shape,.5)),
 'turned leaf':dict(pad,lean=30,faces=S+44,side=22,slip=tuple(-EX[:2]*.045),head=(-20,10,-8),**pen,right=corner_of(shape,1)),
 'smooth':dict(pad,lean=22,faces=S+14,side=8,**pen,right=q(-.10,.80,.026)),
 'ready':dict(pad,left=hold(first+up*.05),right=corner,pencil=first+up*.05),
 'write':dict(pad,left=hold(first),right=corner,pencil=first),
 'lay':dict(pad,lean=22,side=4,head=(14,10,0),left=lie-EX*.004+up*.024,right=idle['right'],pencil=lying(shape)[0]),
 # Bang. When the camera is back in the room he already sits towards the lamp, as he is painted there; only his head
 # is still over the page.
 'glance':dict(at=P,faces=S+45,lean=3.5,side=5.6,twist=-5.7,slip=(-.037,.024),head=(23.125,24.354,0),**dict(lies_,tail=(-36.5,0)),left=v(.412,-.7785,.026),right=v(.5455,-.657,.040),finger=v(-.118,.019,-.0076),elbow=(.6,.1),rest=dict(right=(v(.919,-.701,.072),1.))),
 # The lamp: eyes on the lever, he sits back, the right arm goes out long and the finger comes down from above.
 'to the lamp':dict(at=P,faces=S+4,lean=14,side=-6,head=(26,8,0),**lies_,left=desk(-.04,-.05),right=desk(.10,-.03),elbow=(.6,.6)),
 'above the lever':press(.06),'at the lever':press(.01),'lamp':press(0.),
 'shove':dict(at=P,faces=196,lean=8,side=6,head=(62,2,0),left=v(.53,-1.02,-.04),right=v(.48,-.775,.026),elbow=(.5,.3),squash=-.06,**dict(lies_,tail=(0,0))),
 # Half way round, his face to us, paws on his thighs: a hand's width back from the desk, the tail
 # upright at his back, or it would go through the desk's edge. about: the same on the way to the keys.
 'front':round_(((P[0]+W[0])/2,-.985),250),
 'window':dict(at=W,faces=365,lean=34,side=8,twist=-17,slip=(.060,.005),head=(-60,-34,0),left=v(1.545,-.77,.076),right=v(1.545,-.947,.076),elbow=(.7,.7),**stands),
 # The close picture: nearer to the sill, both forearms on it, his chin just above them.
 'sill':dict(at=(1.25,-.92),faces=356,lean=24,head=(-24,-20,0),left=v(1.60,-.885,.076),right=v(1.585,-.985,.076),elbow=(.9,.9),**stands,rest=dict(left=(v(1.44,-.74,.06),1.),right=(v(1.44,-1.10,.06),1.))),
 'about':round_((W[0]*.6+K[0]*.4,-.985),245),
 'asleep':dict(types,at=K,faces=126,lean=34,head=(64,26,24),skull=at(690,312,1.20),left=at(530,449,1.20),right=at(610,436,1.27),elbow=(.9,.9))}
    for p in D.values():p['rest']={**free,**(p.get('rest') or {})}
    return D
POSE=poses()
AT={'over the lever':CUES['press']['hooks']-.2,'lamp':CUES['press']['touches'],'pulled':CUES['press']['lifts']}
def named(n,shape='wide'):
    """A pose by its name. At the lever, and for any second of the film ('22.08'), as he really is then."""
    t=AT.get(n,float(n) if n[0].isdigit() else None);return poses(shape)[n] if t is None else act(t,shape)
def lever(t,shape='wide'):
    """How far the lamp's lever leans, in degrees."""
    import moves,press
    return press.lever(t,moves.moves(shape)[1].hook)
def writing(shape,i=0):
    """The pencil on one of his dots."""
    tip=on_page(shape,*dots(shape)[i],.0125);return dict(poses(shape)['write'],pencil=tip,left=hold(tip))
# A pose as a row of numbers and back.
FIELDS=[('at',2),('faces',1),('lean',1),('side',1),('head',3),('left',3),('right',3),('elbow',2),('tail',2),('hang',1),('squash',1),('lift',1),('seat',1),('reach',1),('slip',2),('tip',3),('restL',3),('muchL',1),('restR',3),('muchR',1),('twist',1),('finger',3),('rise',9),('sweep',1),('legs',4),('low',1)]
def row(p):
    p={**REST,**p};r=p['rest'];p['restL'],p['muchL'],p['restR'],p['muchR']=*r['left'],*r['right'];p['tip']=p['pencil']-p['left'] if p['pencil'] is not None else v(-.045,.03,-.035)
    return np.concatenate([np.atleast_1d(np.asarray(p[n],float)) for n,_ in FIELDS])
def pose(r):
    p={};i=0
    for n,k in FIELDS:p[n]=r[i:i+k].copy() if k>1 else float(r[i]);i+=k
    p['rest']=dict(left=(p.pop('restL'),p.pop('muchL')),right=(p.pop('restR'),p.pop('muchR')));p['pencil']=p['left']+p.pop('tip');return p
def through(T,Y,t):
    """One smooth way through all rows, flat where a number turns round or stands still."""
    i=int(np.clip(np.searchsorted(T,t,side='right')-1,0,len(T)-2));h=np.diff(T);d=np.diff(Y,axis=0)/h[:,None]
    def slope(k):
        if k in(0,len(T)-1):return np.zeros(Y.shape[1])
        a,b=d[k-1],d[k];w1,w2=2*h[k]+h[k-1],h[k]+2*h[k-1]
        with np.errstate(divide='ignore',invalid='ignore'):m=(w1+w2)/(w1/a+w2/b)
        return np.where(a*b>0,m,0.)
    u=min(1,max(0,(t-T[i])/h[i]));m0,m1=slope(i)*h[i],slope(i+1)*h[i];return (2*u**3-3*u*u+1)*Y[i]+(u**3-2*u*u+u)*m0+(3*u*u-2*u**3)*Y[i+1]+(u**3-u*u)*m1
WAY={}
def way(shape):
    if shape in WAY:return WAY[shape]
    D=poses(shape);c=CUES;one,two=c['scoot'];L=c['leaf'];turn=lambda n,**k:{**D[n],**k}
    keys=[(0,D['tap']),(c['looksOver'],D['tap']),(one['start']-.15,D['over']),(one['start'],D['pull']),((one['start']+one['end'])/2,D['slide']),(one['end'],turn('page',lean=12)),(one['sits'],D['page']),
     (c['room']['leave']+.5,D['page']),(c['room']['leave']+1.2,dict(D['aside'],**{k:D['page'][k] for k in('left','pencil','elbow')},rest=D['page']['rest'])),(c['room']['leave']+1.8,D['aside']),(c['paws']['right'][0]-.1,D['aside']),(L['takes'],D['leaf']),(L['lift'],D['leaf']),((L['lift']+L['settle'])/2,D['half leaf']),(L['settle'],D['turned leaf']),(L['smooths'][1],D['smooth']),(c['paper'][0]-.25,D['ready']),(c['paper'][0],D['write']),(c['lifts'][0],D['write']),(c['lifts'][0]+.3,D['ready'])]
    for i,(a,b,_) in enumerate(c['circles']):
        w=writing(shape,i);high=dict(w,left=w['left']+up*.03,pencil=w['pencil']+up*.03);keys+=[(c['dots'][i]-.25,high),(c['dots'][i],w),(b,w)]+([(b+.2,high)] if i<2 else [])
    held=keys[-1][1];a,b=c['laid']
    keys+=[(a+.1,dict(held,left=held['left']+up*.03,pencil=held['pencil']+up*.03,right=D['write']['right']+up*.03)),(b,D['lay']),(b+.1,D['lay']),(c['paws']['left'][1],D['aside'])]
    # Bang, and he sits towards the lamp, eyes on the page. Then the lamp: eyes, head, chest, paw. Off, and only now to the window.
    look=lambda h,n:tuple(np.array(D['window']['head'])+(h,n,0))
    f=c['flashes'][0]['at'];keys+=[(f+.12,D['aside']),(WAITS,D['glance']),(c['looksRound'],D['glance']),(c['reach'][0],turn('glance',head=D['lamp']['head'])),(c['lampOff']-.18,D['above the lever']),(c['lampOff']-.06,D['at the lever']),(c['lampOff'],D['lamp']),(c['lampOff']+.05,turn('lamp',right=D['lamp']['right']-up*.005)),(c['press']['lifts'],D['lamp']),(two['start']-.5,D['above the lever']),(two['start'],D['shove']),((two['start']+two['end'])/2,D['front']),(two['end'],turn('window',lean=30,head=look(8,14),squash=-.03,left=D['window']['left']+v(-.075,0,.02),right=D['window']['right']+v(-.075,0,.02))),(two['sits'],turn('window',head=look(4,6))),
     (two['sits']+.35,D['window']),(c['flashes'][2]['at'],turn('window',head=look(2,4))),(c['flashes'][2]['at']+.4,turn('window',head=look(1,-6),squash=.03)),(29.5,turn('window',head=look(1,8))),(c['looksUp']-.1,turn('window',head=look(1,10))),(c['looksUp']+.4,D['window'])]
    for f in c['flashes'][3:]:keys+=[(f['at']-.05,D['window']),(f['at']+.25,turn('window',head=look(1,-4-3*f['size']),squash=.02*f['size'])),(f['at']+1.1,D['window'])]
    keys+=[(c['back'],D['window']),((c['back']+c['turned'])/2,D['about']),(c['turned'],turn('keys',lean=16,left=D['keys']['left']+up*.05,right=D['keys']['right']+up*.05)),(c['keys'],D['keys']),(c['digit']['start']-.2,turn('keys',right=D['keys']['right']+up*.05)),(c['digit']['start'],D['keys']),(c['digit']['lands'],D['keys']),(c['digit']['lands']+.3,turn('keys',head=(2,-8,0),squash=.04)),(c['nod'],D['keys']),(c['nod']+.5,turn('keys',lean=2,tail=(16,20),head=(2,6,0))),(c['looksDown'],turn('keys',lean=2,tail=(16,20))),(c['looksDown']+.6,turn('over',lean=4,left=D['keys']['left'],right=D['keys']['right'],tail=(16,20))),(c['end']+1,turn('over',lean=4,left=D['keys']['left'],right=D['keys']['right'],tail=(16,20)))]
    T=np.array([k[0] for k in keys],float);assert (np.diff(T)>1e-6).all(),[a for a,b in zip(T,T[1:]) if b-a<=1e-6]
    WAY[shape]=T,np.stack([row(k[1]) for k in keys]);return WAY[shape]
# Both times he turns round he rolls back from the desk and in again: seconds and the stool's Y, eased.
ROLLS=[[(CUES['scoot'][1]['start']-.1,P[1]),(CUES['scoot'][1]['start']+.25,-.985),(CUES['scoot'][1]['start']+.5,-.985),(CUES['scoot'][1]['end'],-.92)],
       [(CUES['back'],-.965),(CUES['back']+.2,-.985),(CUES['pulls'][1]-.25,-.985),(CUES['pulls'][1],-.91)]]
def closer(t):
    """0 at P, 1 at Q: the stool goes closer to the pad and back while the camera flies and he is out of the picture."""
    a,b=CUES['room']['leave']+1.2,CUES['flashes'][0]['at']+.12;return ease(a,a+.6,t)*(1-ease(b,WAITS,t))
def rolled(t,y):
    for K in ROLLS:
        if K[0][0]<=t<=K[-1][0]:
            for (a,p),(b,q) in zip(K,K[1:]):
                if a<=t<=b:return p+(q-p)*ease(a,b,t)
    return y
def act(t,shape='wide'):
    """What he does: the movements of moves.py, and between them the poses of base()."""
    import moves
    p=base(t,shape);m=moves.move(t,shape)
    if m is None:return p
    m['lies']=p['lies'];return m
def base(t,shape='wide'):
    c=CUES;p=pose(through(*way(shape),t));p['side']=p.get('side',0);p['at'][1]=rolled(t,p['at'][1])
    if c['scoot'][0]['sits']<t<c['scoot'][1]['start']-.2:p['at']=P+(Q-P)*closer(t)
    a,b=c['laid']
    if c['close']<=t<c['back']:
        D=poses(shape);w,q=D['window'],pose(row(D['sill']));q['head']=q['head']+(p['head']-v(*w['head']))*v(.5,.6,1);q['squash']+=p['squash'];p=q
    # The leaf's corner and his paw are one, from the lift until it lies.
    if c['leaf']['lift']<t<c['leaf']['settle']:p['right']=corner_of(shape,scene(t)['leaf'])
    # Taps on the wood: up before the beat, down on it.
    for w in c['wood']:
        s=ease(w-.24,w-.10,t)*(1-ease(w-.08,w,t));p['left']=p['left']+up*.022*s;p['pencil']=p['pencil']+up*.040*s
    for x,y,n in c['circles']:
        if x<t<y:g=2*math.pi*n*(t-x)/(y-x);r=.0035*ease(x,x+.2,t)*(1-ease(y-.15,y,t));o=v(math.cos(g)*r,math.sin(g)*r,0);p['left']=p['left']+o;p['pencil']=p['pencil']+o
    p['lies']=(*lying(shape),ease(b-.15,b,t)) if t>a else None
    # While he turns round, both times, the tail is up at his back: the desk's edge is close behind it.
    for a,b in((c['scoot'][1]['start'],c['scoot'][1]['end']),(c['back'],c['turned'])):
        s=ease(a-.06,a+.08,t)*(1-ease(b-.12,b+.2,t));p['hang']+=(-1-p['hang'])*s;p['rise']=p['rise']+(np.array(CARRIED)-p['rise'])*s
    # The stool stands: the body swings on a little, the tail comes last.
    for i,q in enumerate(c['scoot']):
        s=t-q['end']
        if s>0:p['lean']+=9*math.sin(s*9)*math.exp(-s/.2);p['side']+=(6,-6)[i]*math.sin(s*9)*math.exp(-s/.2);p['tail'][0]+=-34*math.sin(max(0,s-.12)*8)*math.exp(-max(0,s-.12)/.3)
    # Breath, and the tail that is never quite still.
    p['squash']+=.010*math.sin(2*math.pi*t/3.2);p['tail']=p['tail']+v(3*math.sin(t*1.9)+16*math.sin((t-c['wags'])*9)*ease(c['wags'],c['wags']+.2,t)*(1-ease(c['back']-.3,c['back'],t)),2*math.sin(t*1.3));return p
COLORS=dict(rose=(1.,.35,.52),green=(.36,1.,.55),gold=(1.,.76,.32))
def scene(t):
    """Leaf 0 to 1, dots (how far each is drawn), lamp, tube, burst (level, colour, size, seen), pressed word."""
    c=CUES;f=(0.,'gold',1.,False,0.)
    for b in c['flashes']:
        s=t-b['at']
        if s>=0:h=b.get('hold',.25);f=(ease(0,.06,s+.03)*(1 if s<h else math.exp(-(s-h)/.55)),b['color'],b['size'],b.get('seen',False),s)
    w=c['word'];d=[ease(x,y,t) for x,y,_ in c['circles']]
    return dict(leaf=ease(c['leaf']['lift'],c['leaf']['settle'],t),dots=d,lamp=float(t<c['lampOff']),tube='film' if t<c['lampOff'] else 'year' if t>=c['keys'] else 'dark',year=2027 if t>c['digit']['lands'] else 2026,burst=f,word=ease(w['first'],w['clear'],t)*(1-ease(w['fading'],w['gone'],t)))
