"""A stand-in for Skunky: his size and proportions, arms with elbows, tail, face and paws.
Left is red, right is blue. figure(pose) gives {name:(kind,matrix)}: kind is a unit body from
bodies(), the 4x4 matrix puts it into the room. Same names in every pose, so Blender can key them.

pose: at (x,y) of the stool; faces (0 to the window, 90 to the back wall); lean forward and side
(his left), degrees; head: turn (left is plus), nod (down is plus), tilt; left, right: where the
paws are, or None for hanging down; elbow: how far they stand out; tail: swing, curl; squash;
sweep: how far the tail lies round to his right, degrees, most of it near its root; rise: how
steeply each of the tail's nine pieces goes up, degrees; hang: -1 brings it close to his back; legs: how far the thighs turn, left and right
(left is plus), and how far the shins swing out, degrees; low: how much lower the right knee is;
twist: chest and shoulders turned on the hips (left is plus); finger: from the middle of the
right paw to the end of its stretched finger, metres, or nothing; reach: how much longer than
his own the right arm is, as it is painted at the lamp;
pencil: where its point is, or None."""
import math
import numpy as np
from room import room,heading,unit,up
S=room['stool']
TALL=1.06                               # everything of him, held at the stool's seat
UPPER,FORE=.145,.165                    # arm: shoulder to elbow, elbow to the middle of the paw
# As painted, read off the drawings: the tail's pieces, how thick it is, where it begins behind the hips.
PIECE=.0545;THICK=(.034,.046,.057,.065,.069,.069,.064,.053,.040,.022);ROOT=(.130,-.044);CLOSE=.086
LIES=(-46,-40,-20,2,14,14,6,-20,-48);STANDS=(18,40,80,104,90,48,-10,-62,-104)   # low to the right at the lamp; in an S at the window
TYPES=(9,54,84,97,89,65,12,-63,-97);SITS=(-37,-32,-21,10,34,50,51,14,-51)      # up behind him at the keyboard; low and round to his right at the page
CARRIED=(94,97,94,88,82,70,50,25,0)     # up against his back, while he turns round close to the desk
def turn(axis,deg):
    a=math.radians(deg);x,y,z=unit(axis);c,s=math.cos(a),math.sin(a);k=1-c
    return np.array([[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]])
def put(p,B,size):
    """Columns of B are the body's own axes, size its three measures."""
    m=np.eye(4);m[:3,:3]=B*np.asarray(size,float);m[:3,3]=p;return m
def along(a,b,r):
    """A unit limb (0 to 1 along its own z) from a to b."""
    a,b=np.asarray(a,float),np.asarray(b,float);d=b-a;n=np.linalg.norm(d)
    if n<1e-6:d=up*1e-6;n=1e-6
    z=d/n;x=unit(np.cross(z,up if abs(z@up)<.95 else heading(0)));return put(a,np.stack([x,np.cross(z,x),z],1),(r,r,n))
def bend(s,t,a,b,pole):
    """Shoulder, elbow, paw: two bones that reach for t. Also how much is missing."""
    d=t-s;n=np.linalg.norm(d);miss=max(0,n-(a+b)*.995)
    if miss:t=s+d/n*(a+b)*.995;d=t-s;n=np.linalg.norm(d)
    n=max(n,abs(a-b)+.01);c=np.clip((a*a+n*n-b*b)/(2*a*n),-1,1);e=unit(d);q=pole-e*(pole@e);q=unit(q) if np.linalg.norm(q)>1e-6 else unit(np.cross(e,up))
    return s+e*a*c+q*a*math.sqrt(max(0,1-c*c)),t,miss
REST=dict(lean=8,side=0,head=(0,0,0),left=None,right=None,elbow=(.5,.5),tail=(0,0),hang=0,squash=0,lift=0,pencil=None,seat=0,reach=0,slip=(0,0),rest=None,lies=None,twist=0,finger=(0,0,0),rise=LIES,sweep=0,legs=(0,0,0,0),low=0)
def figure(pose,missing=None):
    p={**REST,**pose};x,y=p['at'];F=heading(p['faces']);L=heading(p['faces']+90);O={}
    R=turn(L,p['lean'])@turn(F,-p['side']);u=R@up;f=R@F;l=R@L;q=1+p['squash'];w=1-p['squash']*.5
    floor=-room['desk']['floor'];lift=up*p['lift'];st=np.array([x,y,0.])+lift
    B=np.stack([F,L,up],1);T=np.stack([f,l,u],1)
    # Stool.
    O['stool seat']=('disc',put(st+up*(S['seat']-S['thick']),B,(S['radius'],S['radius'],S['thick'])))
    for i,a in enumerate((45,135,225,315)):
        h=heading(a);O['stool leg %d'%i]=('limb',along(st+h*S['radius']*.72+up*(S['seat']-S['thick']),st+h*S['radius']*1.12+up*floor,.013))
    # He is drawn in his own measure and grown at the end; what he reaches for is in the room's.
    O0=st+up*S['seat'];own=lambda q:None if q is None else O0+(np.asarray(q,float)-O0)/TALL;stool=set(O)
    # Hips, belly, chest. He sits a little behind the stool's middle; slip: over to its edge.
    H=st+F*(p['seat']-.01)+np.array([*p['slip'],0.])+up*(S['seat']+.078);N=H+u*.225*q
    O['hips']=('ball',put(H,B,(.112*w,.112*w,.085*q)));O['belly']=('ball',put(H+u*.085*q+f*.012,T,(.097*w,.100*w,.105*q)))
    if p['twist']:Q=turn(u,p['twist']);f,l=Q@f,Q@l;T=np.stack([f,l,u],1)
    O['chest']=('ball',put(H+u*.165*q+f*.004,T,(.078*w,.088*w,.085*q)))
    O['scarf']=('ball',put(N-u*.022,T,(.066,.072,.030)));O['scarf knot']=('ball',put(N-u*.012-f*.078,T,(.030,.052,.026)))
    # Head: he looks along g.
    a,b,c=p['head'];G=turn(up,a)@turn(L,p['lean']*.35)@np.stack([F,L,up],1);G=G@turn(np.array([0,1.,0]),b)@turn(np.array([1.,0,0]),c)
    g,s,v=G.T;D=N+u*.044+g*.026+v*.046 if p.get('skull') is None else own(p['skull'])
    O['head']=('ball',put(D,G,(.108,.103,.100)));O['snout']=('cone',put(D+g*.060-v*.026,np.stack([s,v,g],1),(.060,.050,.088)));O['nose']=('ball',put(D+g*.146-v*.022,G,(.017,.019,.015)))
    for n,k in(('left',1),('right',-1)):
        O['ear '+n]=('ball',put(D-g*.030+s*k*.082+v*.082,G,(.016,.034,.036)));O['eye '+n]=('ball',put(D+g*.083+s*k*.052+v*.020,G,(.018,.022,.026)))
    O['quiff']=('ball',put(D-g*.015+v*.096,G,(.105,.050,.032)));O['quiff back']=('ball',put(D-g*.100+v*.030,G,(.036,.046,.085)))
    # Arms.
    for n,k,t,e in(('left',1,p['left'],p['elbow'][0]),('right',-1,p['right'],p['elbow'][1])):
        sh=N-u*.045+l*k*.078+f*.010;t=sh+f*.10-u*.20+l*k*.03 if t is None else own(t)
        pole=unit(l*k*e-up*.6-f*.25);aim,much=p['rest'][n] if p['rest'] else (None,0)
        if much:pole=pole*(1-much)+unit(own(aim)-(sh+t)/2)*much
        far=1+(p['reach'] if k<0 else 0);el,pa,miss=bend(sh,t,UPPER*far,FORE*far,pole)
        if missing is not None and miss>.004:missing.append((n,round(miss,3)))
        d=unit(pa-el);O['arm '+n+' upper']=('limb',along(sh,el,.034));O['arm '+n+' fore']=('limb',along(el,pa,.029))
        O['arm '+n+' shoulder']=('ball',put(sh,T,(.043,.043,.043)));O['arm '+n+' elbow']=('ball',put(el,T,(.031,.031,.031)))
        # The thumb is on the inner side: left paw, right of its way; right paw, left of it.
        side=np.cross(up,d);side=unit(side) if np.linalg.norm(side)>.05 else l;up2=np.cross(d,side)
        O['paw '+n]=('ball',put(pa,np.stack([d,side,up2],1),(.045,.033,.024)));points=k<0 and np.linalg.norm(p['finger'])>.02;O['thumb '+n]=('ball',put(pa+(d*.006-side*k*.026-up2*.018 if points else d*.012-side*k*.034),np.stack([unit(d*.8-side*k*.6),unit(side*.8+d*k*.6),up2],1),(.026,.012,.012)))
    if np.linalg.norm(p['finger'])>.02:
        a=O['paw right'][1][:3,3];q3=np.asarray(p['finger'],float)/TALL;b=a+q3;c=a+q3*(.72,.72,.06);O['paw right knuckle']=('limb',along(a,c,.0145));O['paw right joint']=('ball',put(c,B,(.0135,)*3));O['paw right finger']=('limb',along(c,b,.0128));O['paw right fingertip']=('ball',put(b,B,(.0108,)*3))
    # Pencil: from its point back over the left paw, or, as far as lies says, where it lies.
    tip=own(p['pencil']);d=None if tip is None else unit(O['paw left'][1][:3,3]+up*.022-tip)
    if p['lies']:
        a,b,much=p['lies'];a=own(a);e=unit(own(b)-a)
        tip,d=(a,e) if tip is None else (tip+(a-tip)*much,unit(d+(e-d)*much))
    if tip is None:O['pencil']=O['pencil tip']=('limb',put(H-up*5,B,(1e-4,1e-4,1e-4)))
    else:O['pencil']=('limb',along(tip+d*.020,tip+d*.142,.0062));O['pencil tip']=('limb',along(tip+d*.022,tip,.0062))
    # Legs: over the stool's edge, feet on nothing; short below the knee, the foot drawn up.
    for j,(n,k) in enumerate((('left',1),('right',-1))):
        t,b=p['legs'][j],math.radians(p['legs'][2+j]);g,g2=heading(p['faces']+t),heading(p['faces']+t*1.6);l2=np.cross(up,g2);d=b+math.radians(13)
        h=H+L*k*.058;kn=h+g*.110+np.cross(up,g)*k*.024+up*(.004+.020*math.sin(b)-(p['low'] if k<0 else 0));fo=kn+(g2*math.sin(d)-up*math.cos(d))*.080
        a=math.radians(37)+b*.55;toe=g2*math.cos(a)+up*math.sin(a)
        O['leg '+n+' thigh']=('limb',along(h-up*.012,kn,.056));O['leg '+n+' knee']=('ball',put(kn,B,(.050,)*3));O['leg '+n+' shin']=('limb',along(kn,fo,.036))
        O['foot '+n]=('ball',put(fo+toe*.030-up*.004,np.stack([toe,l2,np.cross(toe,l2)],1),(.056,.032,.024)))
    # Tail: nine pieces of one length, rise says how steeply each of them goes up.
    sw,cu=p['tail'];g=max(0.,-p['hang']);tail=H-F*(ROOT[0]+(CLOSE-ROOT[0])*g)+up*ROOT[1]
    for i,r in enumerate(THICK):
        e=heading(p['faces']+180-sw*(i/9)**1.3+p['sweep']*(1-(1-i/9)**1.7))
        if i:a=math.radians(p['rise'][i-1]+cu*(i-1)/8);tail=tail+(e*math.cos(a)+up*math.sin(a))*PIECE
        O['tail %d'%i]=('ball',put(tail,B,(r,)*3))
    for n,(kind,m) in O.items():
        if n not in stool:m[:3,:3]*=TALL;m[:3,3]=O0+(m[:3,3]-O0)*TALL
    return O
def bodies():
    """The unit bodies: corners, faces, all round."""
    def lathe(profile,n=28):
        v=[];q=[]
        for z,r in profile:v+=[(r*math.cos(a),r*math.sin(a),z) for a in np.arange(n)*2*math.pi/n]
        for i in range(len(profile)-1):
            for k in range(n):a,b=i*n+k,i*n+(k+1)%n;q.append((a,b,b+n,a+n))
        q.append(tuple(range(n))[::-1]);q.append(tuple(range((len(profile)-1)*n,len(profile)*n)));return np.array(v),q
    m=18;return {'ball':lathe([(-math.cos(math.pi*i/m),max(1e-4,math.sin(math.pi*i/m))) for i in range(m+1)]),'limb':lathe([(0,1),(1,.86)]),
        'cone':lathe([(0,1),(.35,.86),(.7,.60),(.92,.40),(1,.22)]),'disc':lathe([(0,.95),(.12,1),(.88,1),(1,.95)],40)}
