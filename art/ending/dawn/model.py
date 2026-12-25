"""The room of the dawn in metres, from room.json. Plain numpy, so that Blender
(bake.py) and the check over the painting (overlay.py) read the same solids.
   parts() gives {name:(corners,faces,smooth)}"""
import json,math,os
import numpy as np
here=os.path.dirname(os.path.abspath(__file__))
room=json.load(open(here+'/room.json'))
cam=room['camera'];f,cx,horizon,above=cam['f'],cam['cx'],cam['horizon'],cam['above']
turned=math.radians(cam['turned'])
right=np.array([math.cos(turned),-math.sin(turned),0.]);ahead=np.array([math.sin(turned),math.cos(turned),0.]);up=np.array([0.,0.,1.])
def ray(x,y):return right*((x-cx)/f)+ahead-up*((y-horizon)/f)
# The wall is as far away as the painted back edge of the desk says.
_b=[p for p in room['back'] if -300<p[0]<600]
_far=[above*f/(y-horizon)*ray(x,y)[1] for x,y in _b]
away=float(np.average(_far,weights=[1,2,2][:len(_far)] if len(_far)==3 else None))
eye=np.array([0.,-away,above])
def on(x,y,z=0.):
    """The place on a level plane that is seen at (x,y)."""
    r=ray(x,y);return eye+r*((z-above)/r[2])
def at(x,y,depth):return eye+ray(x,y)*depth
def depth(p):return float(np.dot(np.asarray(p)-eye,ahead))
def seen(p):
    d=np.asarray(p,float)-eye;z=d@ahead
    return np.stack([cx+f*(d@right)/z,horizon-f*(d@up)/z],-1)
def on_plane(x,y,p,n):
    r=ray(x,y);return eye+r*(np.dot(p-eye,n)/np.dot(r,n))
unit=lambda v:np.asarray(v)/np.linalg.norm(v)

def box(corners8):
    return np.array(corners8),[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def block(lo,hi):
    (a,b,c),(d,e,g)=lo,hi;return box([(a,b,c),(d,b,c),(d,e,c),(a,e,c),(a,b,g),(d,b,g),(d,e,g),(a,e,g)])
def tube(points,r,n=12):
    """A round bar along points, closed at both ends."""
    points=np.array(points,float);v=[];q=[]
    for i,p in enumerate(points):
        d=unit(points[min(i+1,len(points)-1)]-points[max(i-1,0)]);s=unit(np.cross(d,ahead if abs(d@ahead)<.9 else up));t=np.cross(d,s)
        v+=[p+r*(math.cos(a)*s+math.sin(a)*t) for a in np.arange(n)*2*math.pi/n]
    for i in range(len(points)-1):
        for k in range(n):a,b=i*n+k,i*n+(k+1)%n;q.append((a,b,b+n,a+n))
    q.append(tuple(range(n))[::-1]);q.append(tuple(range((len(points)-1)*n,len(points)*n)))
    return np.array(v),q
def ball(p,r,n=10):
    v=[];q=[]
    for i in range(n+1):
        for k in range(n*2):
            a,b=math.pi*i/n,math.pi*k/n;v.append(p+r*np.array([math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)]))
    for i in range(n):
        for k in range(n*2):
            a=i*n*2+k;b=i*n*2+(k+1)%(n*2);q.append((a,a+n*2,b+n*2,b))
    return np.array(v),q
def lathe(top,axis,length,profile,n=40,closed=True):
    s=unit(np.cross(axis,up if abs(axis@up)<.99 else ahead));t=np.cross(axis,s);v=[];q=[]
    for z,r in profile:v+=[top+axis*z*length+r*(math.cos(a)*s+math.sin(a)*t) for a in np.arange(n)*2*math.pi/n]
    for i in range(len(profile)-1):
        for k in range(n):a,b=i*n+k,i*n+(k+1)%n;q.append((a,b,b+n,a+n))
    q.append(tuple(range(n)))
    if closed:q.append(tuple(range((len(profile)-1)*n,len(profile)*n))[::-1])
    return np.array(v),q
def inside(poly,x,y):
    a=np.zeros(x.shape,bool);n=len(poly)
    for i in range(n):
        (x1,y1),(x2,y2)=poly[i],poly[(i+1)%n]
        if y1==y2:continue
        a^=((y1>y)!=(y2>y))&(x<(x2-x1)*(y-y1)/(y2-y1)+x1)
    return a
def border(poly,x,y):
    d=np.full(x.shape,1e9)
    for i in range(len(poly)):
        p,q=np.array(poly[i],float),np.array(poly[(i+1)%len(poly)],float);e=q-p
        u=np.clip(((x-p[0])*e[0]+(y-p[1])*e[1])/max(e@e,1e-9),0,1);d=np.minimum(d,np.hypot(x-p[0]-u*e[0],y-p[1]-u*e[1]))
    return d
def pillow(poly,far,thick,step=3.5):
    """A body with exactly this outline: round like a cushion, on both sides."""
    P=np.array(poly,float);x0,y0=P.min(0)-step;x1,y1=P.max(0)+step
    X,Y=np.meshgrid(np.arange(x0,x1+step,step),np.arange(y0,y1+step,step))
    d=np.where(inside(poly,X,Y),border(poly,X,Y),0.);R=np.percentile(d[d>0],97)
    h=thick*R*np.sqrt(np.clip(1-(1-np.clip(d/R,0,1))**2,0,1))
    for _ in range(3):  # an animal has no ridge
        e=np.pad(h,1);h=np.where(d>0,(e[1:-1,1:-1]*2+e[:-2,1:-1]+e[2:,1:-1]+e[1:-1,:-2]+e[1:-1,2:])/6,0)
    near=d>0;grow=near.copy();e=np.pad(near,1)
    for a in(-1,0,1):
        for b in(-1,0,1):grow|=e[1+a:e.shape[0]-1+a,1+b:e.shape[1]-1+b]
    v=[];q=[];index={}
    H,W=X.shape
    for side in(0,1):
        for i in range(H):
            for j in range(W):
                if grow[i,j]:
                    if side and h[i,j]==0:index[1,i,j]=index[0,i,j];continue
                    index[side,i,j]=len(v);v.append(at(X[i,j],Y[i,j],far+(1 if side else -1)*h[i,j]*far/f))
    for side in(0,1):
        for i in range(H-1):
            for j in range(W-1):
                k=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
                if all(grow[a] for a in k) and any(near[a] for a in k):
                    t=[index[(side,)+a] for a in k];q.append(tuple(t if not side else t[::-1]))
    return np.array(v),q

# Where the painted back edge of the desk runs: the wall stands on it.
back=np.array([on(x,y) for x,y in room['back']]);front=np.array([on(x,y) for x,y in room['front']])
corner=back[-1]
def on_wall(x):
    """The foot of the back wall under x."""
    b=room['back'];i=next(i for i in range(len(b)-1) if b[i+1][0]>x);(x0,y0),(x1,y1)=b[i],b[i+1];return on(x,y0+(y1-y0)*(x-x0)/(x1-x0))
def parts(upright=False):
    """All solids. He sits a little differently in the upright painting, from the hips down."""
    P={};put=lambda name,m,smooth=False:P.__setitem__(name,(m[0],m[1],smooth))
    tall=3.;edge=list(back);n=len(edge)
    v=np.concatenate([edge,np.array(edge)+up*tall]);v[:n,2]=-room['floor'];put('wall',(v,[(i,i+1,n+i+1,n+i) for i in range(n-1)]))
    m=len(front);top=np.concatenate([back,front[::-1]]);low=top-up*room['board']
    # The top as a strip of quads between the two edges.
    v=np.concatenate([top,low]);N=len(top)
    put('desk',(v,[tuple(range(N))[::-1],tuple(range(N,2*N))]+[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)]))
    z=-room['floor'];put('floor',(np.array([[-4,-5,z],[4,-5,z],[4,.4,z],[-4,.4,z]],float),[(0,1,2,3)]))
    # Lamp. It stands in a plane that faces us.
    L=room['lamp'];foot=on(*L['foot']);far=depth(foot);k=far/f
    put('lamp foot',lathe(foot,up,L['thick'],[(0,L['radius']*k),(.8,L['radius']*k*.985),(1,L['radius']*k*.93)],48),True)
    put('lamp neck',tube([foot,foot+up*(L['foot'][1]-405)*k],11*k))
    for i,(a,b,r) in enumerate(L['bars']):
        off=ahead*(.006 if i%2 else -.006);put('lamp bar %d'%i,tube([at(*a,far)+off,at(*b,far)+off],r*k),True)
    for i,(a,b,r) in enumerate(L['plates']):put('lamp plate %d'%i,tube([at(*a,far),at(*b,far)],r*k*.9),True)
    for i,c in enumerate(L['cords']):put('lamp cord %d'%i,tube([at(*p,far) for p in c],3*k,8),True)
    h=L['head'];a,b=at(*h['top'],far),at(*h['mouth'],far);d=unit(b-a);lean=h['lean'];axis=unit(d*math.sqrt(1-lean*lean)-ahead*lean)
    size=np.linalg.norm(b-a)/math.sqrt(1-lean*lean);put('lamp head',lathe(a,axis,size,[(z,r*h['rim']*k) for z,r in h['profile']],48,False),True)
    put('lamp bulb',ball(a+axis*size*.72,24*k),True)
    # Its lever, as he left it at night: off.
    p=on(*L['lever']['pivot'],L['thick']);l=depth(p)/f;tip=at(*L['lever']['tip'],l*f);rod=p-tip;size=np.linalg.norm(rod)
    put('lamp lever',lathe(tip,rod/size,size,[(0,3.4*l),(.10,5.2*l),(.32,5.2*l),(1,2.2*l)],24),True);put('lamp collar',tube([p-up*3*l,p+up*l],9.5*l,24))
    # Monitor.
    M=room['monitor'];a,b=on(*M['foot'][0]),on(*M['foot'][1]);u=unit(b-a);v=np.array([-u[1],u[0],0.])
    if v[1]<0:v=-v
    o=a-v*.012;face=[on_plane(x,y,o,v) for x,y in M['face']];hole=[on_plane(x,y,o,v) for x,y in M['opening']]
    rear=[p+v*M['slab'] for p in face]
    # Front with its opening, and the walls of the opening.
    deep=[p+v*M['recess']+(sum(hole)/4-p)*.06 for p in hole]
    q=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4+i,4+(i+1)%4,8+(i+1)%4,8+i) for i in range(4)]+[(i,12+i,12+(i+1)%4,(i+1)%4) for i in range(4)]+[(12,13,14,15)]
    put('monitor front',(np.array(face+hole+deep+rear),q))
    n=14;c=sum(deep)/4;v2=[];
    for i in range(n+1):
        for j in range(n+1):
            s,t=j/n,i/n;p=(deep[0]*(1-s)+deep[1]*s)*(1-t)+(deep[3]*(1-s)+deep[2]*s)*t
            v2.append(p-v*.016*(1-(2*s-1)**2)*(1-(2*t-1)**2))
    put('glass',(np.array(v2),[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]),True)
    w=rear[1]-rear[0];hh=rear[0]-rear[3];z=v*(M['deep']-M['slab']);In=M['backIn']
    l1,l2=[on_plane(x,y,rear[3]+z,v) for x,y in M['rear']]
    bk=[l1,l1+w*(1-In),l2+w*(1-In),l2]
    mid=[rear[3]+w*.02+hh*.95+v*.01,rear[3]+w*.98+hh*.95+v*.01,rear[3]+w*.98+hh*.03+v*.01,rear[3]+w*.02+hh*.03+v*.01]
    put('monitor back',(np.array(mid+bk),[(0,3,2,1),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]))
    top=min(face[2][2],face[3][2])+.012;e=.02
    base=[a+u*e,b-u*e,b-u*e+v*(M['deep']-.05),a+u*e+v*(M['deep']-.05)]
    put('monitor base',box(base+[p+up*top for p in base]))
    # Keyboard.
    K=room['keys'];a,b=on(*K['front'][0]),on(*K['front'][1]);u=unit(b-a);v=np.array([-u[1],u[0],0.])
    if v[1]<0:v=-v
    d=float((on(*K['left'])-a)@v);r=a+u*K['wide'];z1,z2=K['low'],K['high']
    put('keys',box([a,r,r+v*d,a+v*d,a+up*z1,r+up*z1,r+v*d+up*z2,a+v*d+up*z2]))
    for name,p in room['him'].items():put('him '+name,pillow(room['upright'].get(name,p['line']) if upright else p['line'],p['at'],p['thick']),True)
    return P
def window(upright=False):
    """The right wall with its window: behind his back, as in the rest of the film. Low light finds its
    way to the page only between his head and the monitor, so the window begins near the corner. The
    lower bar across is as high as it is because its shadow lies on the three dots."""
    w=room['window'];P={};z0,z1,d,r=w['sill'],w['top'],w['deep'],w['frame'];x=corner[0];m,o=x+d*.5,x+d*.5+.025;lo,hi=w['to'],w['from'];b,f=corner[1]+.3,-3.6
    put=lambda n,y0,z0,x0,y1,z1,x1:P.__setitem__(n,block((x0,y0,z0),(x1,y1,z1)))
    put('side low',f,-room['floor'],x,b,z0,x+d);put('side high',f,z1,x,b,3.,x+d);put('side near',f,z0,x,lo,z1,x+d);put('side far',hi,z0,x,b,z1,x+d)
    put('window frame 0',lo-.01,z0,m,lo+r,z1,o);put('window frame 1',hi-r,z0,m,hi+.01,z1,o);put('window frame 2',lo,z0-.01,m,hi,z0+r,o);put('window frame 3',lo,z1-r,m,hi,z1+.01,o)
    put('window sill',lo-.03,z0-.02,x-w['board'],hi+.03,z0+.002,m)
    for i,(c,t) in enumerate(w['up']):put('window up %d'%i,c-t/2,z0,m+.004,c+t/2,z1,m+.018)
    for i,(c,t) in enumerate(w['across']):
        put('window across %d'%i,lo,c-t/2,m+.004,hi,c+t/2,m+.018)
    return P
def panes():
    """Where one looks out, as the eye sees it: one shape for each pane."""
    w=room['window'];m=corner[0]+w['deep']*.5;out=[]
    cuts=lambda a,b,bars:list(zip([a]+[c+t/2 for c,t in sorted(bars)],[c-t/2 for c,t in sorted(bars)]+[b]))
    for y0,y1 in cuts(w['to']+w['frame'],w['from']-w['frame'],w['up']):
        for z0,z1 in cuts(w['sill']+w['frame'],w['top']-w['frame'],w['across']):out.append([seen((m,y,z)) for y,z in((y0,z0),(y1,z0),(y1,z1),(y0,z1))])
    return out
def sun(share,upright=False):
    """Where the sun stands in its short way: 0 as it comes in, 1 where it stays. The cotangent of its
    height goes evenly, so the shadow of a bar goes evenly over the desk."""
    s=room['sun'];(a,b),(c,d)=s['across'],s['height']['tall' if upright else 'wide'];cot=lambda v:1/math.tan(math.radians(v))
    return a+(b-a)*share,math.degrees(math.atan(1/(cot(c)+(cot(d)-cot(c))*share)))
def towards(across,height):
    """The way the light flies. across: how far it comes from the corner's side, in degrees from the
    back wall; height: the sun over the horizon."""
    a=math.radians(across);e=math.radians(height)
    return np.array([-math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),-math.sin(e)])
if __name__=='__main__':
    print('wall away',round(away,3),'corner',np.round(corner,3))
    for x,y in room['back']:print(x,y,np.round(on(x,y),3))
    print('desk deep',[round(float(-p[1]),3) for p in front])
    for n,(v,q,s) in parts().items():print(n,len(v),len(q),'lo',np.round(v.min(0),2),'hi',np.round(v.max(0),2))
