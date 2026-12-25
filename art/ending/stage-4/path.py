"""The way of the camera, second by second, for every shape of screen. One place for the room (camera 1),
one above the pad (camera 2), one close to him at the window (camera 3).
   camera(t,w,h) gives {pos, heading (from the back wall's normal to the right), pitch (down), degrees;
   R (right, up, ahead as rows), f, ox, oy, at}: a point p is seen at ox+f*(d.right)/(d.ahead),
   oy-f*(d.up)/(d.ahead), d=p-pos, in pixels of a w by h picture. It never rolls.
While pos is the eye of room.py the picture is a plain cut out of the painting: k, x, y.
On the way between room and pad the pad leads: its middle and its size go evenly from one picture to
the other, and the camera swings over it."""
import json,math
import numpy as np
from room import room,cues,eye,right,up,ahead,f as FOCUS,cx,horizon,heading,page,here,unit,dots
CUES=cues()
def ease(a,b,t):
    u=min(1.,max(0.,(t-a)/(b-a)));return u*u*(3-2*u)
mix=lambda a,b,u:a+(b-a)*u
TALL=1.01                               # narrower than this the screen counts as upright
# What has to be in the picture, in the painting's units (left, top, right, bottom), and where
# the rest of the screen goes: -.5 all of it left or up, .5 right or down.
FRAMES={
 'tube':((299,138,499,302),(299,138,499,302),(0,0),(0,0)),
 'room':((-105,-105,1400,745),(-20,-100,1130,760),(0,-.12),(0,0)),
 'over':((-125,-60,1290,745),(-22,-60,1020,760),(-.05,-.12),(0,0)),
 'click':((-110,-62,1060,672),(-20,-60,930,690),(.05,-.10),(0,-.02)),
 'burst':((-60,-365,1490,690),(0,-440,1300,690),(-.06,-.10),(0,-.03)),
 'turned':((-40,-70,1150,700),(20,-70,1010,760),(0,-.1),(0,0)),
 'year':((10,60,940,592),(70,60,850,640),(0,0),(0,.02)),
 'rest':((-79,23,1027,645),(18,60,858,684),(0,0),(0,0))}
def frame(name,a):
    """The cut of the painting for a screen of this shape: middle and width."""
    wide,tall,s1,s2=FRAMES[name];(x0,y0,x1,y1),(sx,sy)=(tall,s2) if a<TALL else (wide,s1)
    W=max(x1-x0,(y1-y0)*a);H=W/a;return np.array([(x0+x1)/2+sx*(W-(x1-x0)),(y0+y1)/2+sy*(H-(y1-y0)),W])
def between(p,q,u):
    """An even zoom: the size goes in equal steps, the middle follows it."""
    if u<=0:return p
    if u>=1:return q
    W=p[2]*(q[2]/p[2])**u;far=(W-p[2])/(q[2]-p[2]) if abs(q[2]-p[2])>1e-6 else u
    return np.array([*mix(p[:2],q[:2],far),W])
def even(a,b,t,on=.28,off=.62):     # glides() in landing's room.ts
    """An even speed between a soft start and a soft stop; on and off are their shares of the time."""
    u=min(1.,max(0.,(t-a)/(b-a)));i=lambda x:x**3-x**4/2
    return (on*i(min(u/on,1))+max(0,min(u,1-off)-on)+off*(.5-i(min(1,(1-u)/off))))/(1-on/2-off/2)
def shot(t,a):
    """Camera 1: which part of the painting."""
    c=CUES;g=lambda n:frame(n,a)
    if t<c['rise'][0]:
        u=ease(.35,c['room']['wide'],t);p=between(g('tube'),g('room'),u*(1.7-.7*u) if u<1 else 1)
        return between(p,g('over'),ease(c['scoot'][0]['start']-.1,c['room']['leave']+.3,t))
    if t<c['close']:
        p=g('click')*np.array([1,1,1/(1+.0157*ease(c['rise'][1]-.2,c['lampOff'],t))])   # closest at the click, as approved
        p=between(p,g('burst'),even(*c['aside'],t));return p*np.array([1,1,1/(1+.03*ease(c['window'],c['window']+3.6,t))])
    p=between(g('turned'),g('year'),ease(c['turned']-.5,c['digit']['lands']+.6,t))*np.array([1,1,1/(1+.08*ease(c['digit']['start']-.8,c['nod']+.2,t))])
    return between(g('burst')*np.array([1,1,.97]),between(p,g('rest'),ease(c['digit']['lands']+.6,c['page']['leave']+.4,t)),even(*c['along'],t,.36,.44))   # it starts as it left him at the window, and goes along with him
def last(w,h,shape):
    """The film's very last picture of the landing: one dot, from src/ending/landing/macro.ts."""
    phone=shape=='tall';r=min(w,h)*(.17 if phone else .135);return w*(.40 if phone else .44),h*(.50 if phone else .53),r/(10.4 if phone else 12.4)
def above(t,w,h):
    """Camera 2: scale (pixels for a page unit), the page's place in the middle of the picture, roll."""
    shape='tall' if w/h<TALL else 'wide';phone=shape=='tall';W,H=room['pad'][shape]['size'];c=CUES
    fit=min(w/(W*(1.16 if phone else 1.25)),h/(H*1.27));whole=fit*(1.071 if phone else 1.159);off=(-.005,.033) if phone else (-.015,.004)
    if t>=c['back']:
        sx,sy,k1=last(w,h,shape);d=dots(shape)[2];roll=-.074 if phone else -.108;k0=whole*(.93 if phone else .90);a=(W/2-(4 if phone else 12),H/2+(34 if phone else 10));b=(d[0]-(sx-w/2)/k1,d[1]-(sy-h/2)/k1)
        s=min(1,max(0,(t-c['page']['over']+1.5)/(c['page']['dot']+.7-c['page']['over']+1.5)));u=s*s*s*(s*(s*6-15)+10);k=k0*(k1/k0)**u;far=(1/k-1/k0)/(1/k1-1/k0)
        return k,mix(a[0],b[0],far),mix(a[1],b[1],far),mix(roll,0,u)
    # From the leaf's lift to the last dot one slow move, soft at both ends, quickest early on:
    # so the whole writing paw, the print and the three dots are in the picture from the first dot
    # on. Then to the left, where he lays the pencil on last year's leaf.
    # time, right of the page's middle, below it, size, roll
    n=c['near'];D=dots(shape);paw,ends,low=(172,325,60) if phone else (200,668,70)
    def fits(x0,x1,most,y):z=min(w/whole*.985/(x1-x0),most);return (x0+x1)/2-W/2,y,z
    side=fits(-150 if phone else -190,ends,.96,30 if phone else 16)
    K=[(c['room']['overhead'],0,0,.93,0),(c['leaf']['takes'],0,0,.97,0),(c['leaf']['lift'],0,0,.97,0),(n[1],*fits(D[0][0]-paw,ends,1.15,low),.006),(c['paws']['left'][1],*side,.002),(c['rise'][0],*side,.002)]
    if t>=c['rise'][1]:K=[(c['sink'][1],0,26,1.0,0),(c['close'],0,36,1.09,-.004)]
    K=np.array(K,float);i=int(np.clip(np.searchsorted(K[:,0],t,side='right')-1,0,len(K)-2));s=min(1.,max(0.,(t-K[i,0])/(K[i+1,0]-K[i,0])));u=1-(1-s)**4*(1+4*s) if K[i+1,0]==n[1] else ease(0,1,s);v=mix(K[i,1:],K[i+1,1:],u)
    k=whole*v[2];return k,W/2+v[0]-off[0]*0-w*(.515-.5)/k,H/2+v[1]-h*((.467 if phone else .496)-.5)/k,-(.074 if phone else .108)+v[3]
HIGH=1.1                                 # camera 2 above the pad, metres
def flight(t):
    """How far the camera is on its way from the room to the pad: size, swing."""
    c=CUES
    def way(a,b,back=False):
        s=lambda p,q:ease(mix(a,b,p),mix(a,b,q),t);return (1-s(.16,1),1-s(0,.52)) if back else (s(0,.84),s(.48,1))
    if t<c['rise'][0]:return way(c['room']['leave'],c['room']['overhead'])
    if t<c['sink'][0]:return way(*c['rise'],True)
    if t<c['back']:return way(*c['sink'])
    return way(c['page']['leave'],c['page']['over'])
def axes(head,pitch):
    """Right, up and ahead for a heading and how far it looks down."""
    s,c,S,K=math.sin(math.radians(head)),math.cos(math.radians(head)),math.sin(math.radians(pitch)),math.cos(math.radians(pitch))
    return np.array([[c,-s,0],[s*S,c*S,K],[s*K,c*K,-S]])
LEVEL=math.degrees(math.atan2(ahead[0],ahead[1]))
ONE=axes(LEVEL,0)
def spot(cam,p):
    d=np.asarray(p,float)-cam['pos'];q=(cam['R']@d.T).T if d.ndim>1 else cam['R']@d
    return np.stack([cam['ox']+cam['f']*q[...,0]/q[...,2],cam['oy']-cam['f']*q[...,1]/q[...,2]],-1)
def camera(t,w,h,close=True):
    c=CUES;a=w/h;shape='tall' if a<TALL else 'wide'
    if close and c['close']<=t<c['back']:return third(t,w,h)
    z,u=flight(t);x,y,W=shot(t,a);k=w/W;one=dict(pos=eye,R=ONE,heading=LEVEL,pitch=0.,f=k*FOCUS,ox=w/2+k*(cx-x),oy=h/2+k*(horizon-y),at='room',cut=(k,x,y),swing=0.,size=0.)
    if z<=0 and u<=0:return one
    p,ex,ey=page(shape);PW,PH=room['pad'][shape]['size'];mid=p+ex*PW/2+ey*PH/2;m=np.linalg.norm(ex)
    s,px,py,roll=above(t,w,h);turn=-room['pad'][shape]['turn']-math.degrees(roll)
    co,si=math.cos(roll),math.sin(roll);e2=np.array([co*(PW/2-px)-si*(PH/2-py),si*(PW/2-px)+co*(PH/2-py)])   # the pad's middle from the picture's, in page units
    top=mid+up*HIGH;q=mix(eye,top,.55)+up*.10;pos=(1-u)**2*eye+2*u*(1-u)*q+u*u*top;head,pitch=mix(LEVEL,turn,ease(.1,1,u)),90.*u;R=axes(head,pitch)
    def size(cam):
        """Pixels for a metre on the desk, there where the pad lies: the root of an area."""
        d=.001;o,i,j=spot(cam,np.stack([mid,mid+heading(0)*d,mid+heading(90)*d]));return math.sqrt(abs((i-o)[0]*(j-o)[1]-(i-o)[1]*(j-o)[0]))/d,o
    s1,o1=size(one);s2=s/m;S=s1*(s2/s1)**z;far=(1/S-1/s1)/(1/s2-1/s1) if abs(s2/s1-1)>1e-9 else z
    e=mix((o1-np.array([w/2,h/2]))/s1,e2*m,far);cam=dict(pos=pos,R=R,heading=head,pitch=pitch,f=1.,ox=0.,oy=0.,at='pad' if z>=1 and u>=1 else 'way',swing=u,size=z)
    n,_=size(cam);cam['f']=S/n;o=spot(cam,mid);cam['ox'],cam['oy']=np.array([w/2,h/2])+e*S-o;return cam
def third(t,w,h):
    """Close, at the window. The burst stands to the right above him, where he looks."""
    a=w/h;c=CUES;u=ease(c['close'],c['back'],t);T=room['close'];n=T['tall'] if a<TALL else T['wide'];pos=np.array(n['from'])+(np.array(n['to'])-n['from'])*.06*u;d=unit(np.array(n['to'])-pos)
    wide=2*math.tan(math.radians(n['open']/2));f=min(w/wide,h/(wide*n['least']));head,pitch=math.degrees(math.atan2(d[0],d[1])),-math.degrees(math.asin(d[2]));return dict(pos=pos,R=axes(head,pitch),heading=head,pitch=pitch,f=f,ox=w/2,oy=h/2,at='close',swing=0.,size=0.)
def corners(t,w,h):
    shape='tall' if w/h<TALL else 'wide';o,ex,ey=page(shape);W,H=room['pad'][shape]['size'];return spot(camera(t,w,h),np.stack([o,o+ex*W,o+ex*W+ey*H,o+ey*H]))
