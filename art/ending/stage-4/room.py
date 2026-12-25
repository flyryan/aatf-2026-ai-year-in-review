"""The room of the closing scene in metres, from room.json. Plain numpy, so that Blender
(blend.py), the light (light.py) and the numbers for the film (export.py) read the same solids.
   parts(shape) gives {name:(corners,faces,smooth)}; shape is 'wide' or 'tall': the pad differs."""
import json,math,os
import numpy as np
here=os.path.dirname(os.path.abspath(__file__))
def cues():
    """The times of picture and sound. One file for everybody, art/ending/landing/cues.json."""
    return json.load(open(here+'/../landing/cues.json'))
room=json.load(open(here+'/room.json'))
C=room['camera'];f,cx,horizon=C['f'],C['cx'],C['horizon'];turned=math.radians(C['turned'])
eye=np.array([0.,-C['away'],C['above']])
right=np.array([math.cos(turned),-math.sin(turned),0.]);ahead=np.array([math.sin(turned),math.cos(turned),0.]);up=np.array([0.,0.,1.])
def seen(p):
    """Where camera 1 sees a point, in the painting's units."""
    d=np.asarray(p,float)-eye;z=d@ahead
    return np.stack([cx+f*(d@right)/z,horizon-f*(d@up)/z],-1)
def depth(p):return float((np.asarray(p,float)-eye)@ahead)
def ray(x,y):return right*((x-cx)/f)+ahead-up*((y-horizon)/f)
def on(x,y,z=0.):
    """The place on a level plane that camera 1 sees at (x,y)."""
    r=ray(x,y);return eye+r*((z-eye[2])/r[2])
def at(x,y,far):return eye+ray(x,y)*far
def on_plane(x,y,p,n):
    r=ray(x,y);return eye+r*(np.dot(p-eye,n)/np.dot(r,n))
unit=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def heading(a):
    """A direction in the plan: 0 to the window, 90 to the back wall."""
    a=math.radians(a);return np.array([math.cos(a),math.sin(a),0.])
def sky(across,high):
    """From the room towards a burst or the sun. across: from the back wall towards us."""
    e=math.radians(high);return heading(across)*math.cos(e)+up*math.sin(e)

# The pad: page units (x right, y down, as the film prints it) to metres and back.
def page(shape):
    p=room['pad'][shape];w,h=p['size'];k=p['wide']/w;ex=heading(p['turn'])*k;ey=heading(p['turn']-90)*k
    return np.array([*p['middle'],0.])-ex*w/2-ey*h/2,ex,ey
def on_page(shape,x,y,z=0.):
    o,ex,ey=page(shape);return o+ex*x+ey*y+up*z
def dots(shape):
    x,y,s=room['pad'][shape]['line'];k=s/127;return [(x+a*k,y+26-b*k) for a,b in((27,12),(82,11.2),(138.5,12.4))]
def word(shape):
    """The box of "faster." in page units."""
    x,y,s=room['pad'][shape]['line'];k=s/127;return x,y-95*k,x+397*k,y+8*k

BOX=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(corners8):return np.array(corners8,float),BOX
def block(lo,hi):
    (a,b,c),(d,e,g)=lo,hi;return box([(a,b,c),(d,b,c),(d,e,c),(a,e,c),(a,b,g),(d,b,g),(d,e,g),(a,e,g)])
def tube(points,r,n=12):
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

def shell():
    """Walls, floor, desk and the window in the side wall."""
    P={};D,L,W=room['desk'],room['wall'],room['window'];x,d=L['x'],L['deep'];lo,hi=W['to'],W['from'];z0,z1,r=W['sill'],W['top'],W['frame'];low,tall,near=-D['floor'],L['tall'],-3.2
    P['wall back']=block((-4,0,low),(x+d,.1,tall));P['floor']=block((-4,near,low-.05),(x+d,.1,low))
    # The side wall leaves the window open.
    for n,a,b in(('low',(near,low),(0,z0)),('high',(near,z1),(0,tall)),('near',(near,z0),(lo,z1)),('far',(hi,z0),(0,z1))):P['wall side '+n]=block((x,a[0],a[1]),(x+d,b[0],b[1]))
    m=x+d*.5
    P['window frame 0']=block((m,lo-.01,z0),(m+.025,lo+r,z1));P['window frame 1']=block((m,hi-r,z0),(m+.025,hi+.01,z1))
    P['window frame 2']=block((m,lo,z0-.01),(m+.025,hi,z0+r));P['window frame 3']=block((m,lo,z1-r),(m+.025,hi,z1+.01))
    for i,c in enumerate(W['up']):P['window post %d'%i]=block((m+.004,c-W['upWide']/2,z0),(m+.018,c+W['upWide']/2,z1))
    for i,c in enumerate(W['across']):P['window bar %d'%i]=block((m+.004,lo,c-W['acrossWide']/2),(m+.018,hi,c+W['acrossWide']/2))
    P['window board']=block((x-W['board'],lo-.05,z0-.028),(m,hi+.03,z0))
    P['desk']=block((D['from'],D['front'],-D['thick']),(x,0,0))
    P['desk rail']=block((D['from'],D['front']+.03,-.11),(D['legs'][1][0],D['front']+.05,-D['thick']))
    for i,(a,b) in enumerate(D['legs']):P['desk leg %d'%i]=block((a-.03,b-.03,low),(a+.03,b+.03,-D['thick']))
    return P
LEVER=room['lamp']['lever'];PIVOT=np.array(LEVER['pivot']);FLAT=np.array(LEVER['flat'])   # flat: the way along the desk that runs level in the painting; the lever tips in that plane
def tip(a):
    """The middle of the lever's round tip when it leans by a degrees, to the right positive."""
    a=np.radians(a);return PIVOT+LEVER['long']*(FLAT*np.sin(a)+up*np.cos(a))
def lever(a=LEVER['on']):
    """The lever on the lamp's foot: a stem that grows thicker towards its round tip."""
    d=tip(a)-PIVOT;n=np.linalg.norm(d);r=LEVER['thick'][-1][1]
    return lathe(PIVOT,d/n,n,LEVER['thick']+[(1+r*math.sin(b)/n,max(1e-4,r*math.cos(b))) for b in np.linspace(0,math.pi/2,7)[1:]],20)
def things():
    """Lamp, monitor and keys, where the painting has them."""
    P={};L=room['lamp'];foot=on(*L['foot']);far=depth(foot);k=far/f
    P['lamp foot']=lathe(foot,up,L['thick'],[(0,L['radius']*k),(.8,L['radius']*k*.985),(1,L['radius']*k*.93)],48)
    P['lamp neck']=tube([foot,foot+up*(L['foot'][1]-405)*k],11*k)
    for i,(a,b,r) in enumerate(L['bars']):
        off=ahead*(.006 if i%2 else -.006);P['lamp bar %d'%i]=tube([at(*a,far)+off,at(*b,far)+off],r*k)
    for i,(a,b,r) in enumerate(L['plates']):P['lamp plate %d'%i]=tube([at(*a,far),at(*b,far)],r*k*.9)
    for i,c in enumerate(L['cords']):P['lamp cord %d'%i]=tube([at(*p,far) for p in c],3*k,8)
    h=L['head'];a,b=at(*h['top'],far),at(*h['mouth'],far);d=unit(b-a);lean=h['lean'];axis=unit(d*math.sqrt(1-lean*lean)-ahead*lean)
    size=np.linalg.norm(b-a)/math.sqrt(1-lean*lean);P['lamp head']=lathe(a,axis,size,[(z,r*h['rim']*k) for z,r in h['profile']],48,False)
    P['lamp bulb']=ball(a+axis*size*.72,24*k)
    P['lamp collar']=tube([PIVOT*(1,1,0)+up*(L['thick']-.001),PIVOT],LEVER['collar'],24);P['lamp lever']=lever()
    M=room['monitor'];a,b=on(*M['foot'][0]),on(*M['foot'][1]);u=unit(b-a);v=np.array([-u[1],u[0],0.])
    if v[1]<0:v=-v
    o=a-v*.012;face=[on_plane(x,y,o,v) for x,y in M['face']];hole=[on_plane(x,y,o,v) for x,y in M['opening']]
    rear=[p+v*M['slab'] for p in face];deep=[p+v*M['recess']+(sum(hole)/4-p)*.06 for p in hole]
    q=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4+i,4+(i+1)%4,8+(i+1)%4,8+i) for i in range(4)]+[(i,12+i,12+(i+1)%4,(i+1)%4) for i in range(4)]+[(12,13,14,15)]
    P['monitor front']=(np.array(face+hole+deep+rear),q)
    n=14;v2=[]
    for i in range(n+1):
        for j in range(n+1):
            s,t=j/n,i/n;p=(deep[0]*(1-s)+deep[1]*s)*(1-t)+(deep[3]*(1-s)+deep[2]*s)*t
            v2.append(p-v*.016*(1-(2*s-1)**2)*(1-(2*t-1)**2))
    P['glass']=(np.array(v2),[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)])
    w=rear[1]-rear[0];hh=rear[0]-rear[3];z=v*(M['deep']-M['slab']);In=M['backIn']
    l1,l2=[on_plane(x,y,rear[3]+z,v) for x,y in M['rear']];bk=[l1,l1+w*(1-In),l2+w*(1-In),l2]
    mid=[rear[3]+w*.02+hh*.95+v*.01,rear[3]+w*.98+hh*.95+v*.01,rear[3]+w*.98+hh*.03+v*.01,rear[3]+w*.02+hh*.03+v*.01]
    P['monitor back']=(np.array(mid+bk),[(0,3,2,1),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)])
    top=min(face[2][2],face[3][2])+.012;e=.02;base=[a+u*e,b-u*e,b-u*e+v*(M['deep']-.05),a+u*e+v*(M['deep']-.05)]
    P['monitor base']=box(base+[p+up*top for p in base])
    K=room['keys'];a,b=on(*K['front'][0]),on(*K['front'][1]);u=unit(b-a);v=np.array([-u[1],u[0],0.])
    if v[1]<0:v=-v
    d=float((on(*K['left'])-a)@v);r=a+u*K['wide'];z1,z2=K['low'],K['high']
    P['keys']=box([a,r,r+v*d,a+v*d,a+up*z1,r+up*z1,r+v*d+up*z2,a+v*d+up*z2])
    return P
def pad(shape):
    """The pad, and last year's leaf open on its left."""
    w,h=room['pad'][shape]['size'];t=room['pad']['thick'];P={}
    q=lambda x0,y0,x1,y1,z0,z1:box([on_page(shape,x,y,z) for z in(z0,z1) for x,y in((x0,y1),(x1,y1),(x1,y0),(x0,y0))])
    P['pad cover']=q(-6,-4,w+10,h+8,0,.003);P['pad']=q(0,0,w,h,.003,t)
    P['leaf open']=q(-w,0,0,h,.0002,.004)
    return P
SMOOTH=('lamp','glass')
def parts(shape='wide'):
    P={**shell(),**things(),**pad(shape)};return {n:(v,q,n.startswith(SMOOTH)) for n,(v,q) in P.items()}
if __name__=='__main__':
    for n,(v,q,s) in parts().items():print(n,len(v),'lo',np.round(v.min(0),3),'hi',np.round(v.max(0),3))
