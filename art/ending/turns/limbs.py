"""python limbs.py OUT FROM TO: what keeps the lamp off the desk, 60 times a second, from the movement itself: per picture a row of
[ax,ay,az,bx,by,bz,ra,rb] in metres, for the wide and the upright film. ../landing/bodies.py makes of it what the film loads."""
import sys,json,numpy as np,paint
def over(p):
    """How high a point is above the keys' tops, and whether it is over the keyboard, 0 to 1."""
    r=np.radians(1.78);d=p[:2]-[.7873,-.6019];u,v=d@[np.cos(r),np.sin(r)],d@[-np.sin(r),np.cos(r)];return p[2]-np.interp(v,[-.1,.1],[.022,.038]),np.clip((.232-abs(u))/.012,0,1)*np.clip((.112-abs(v))/.012,0,1)
soft=lambda x,w=.0012:w*np.log1p(np.exp(np.clip(x/w,-50,50)))
def lifted(p,h):
    """The grey right arm dips into the keyboard while it pulls the lever; the painted one lies on the keys. For the shadow its joints lie there too: h above the keys."""
    y,n=over(p);return p+np.array([0,0,n*soft(h-y)])
def clear(p,q,ra,rb,way=1.):
    """The far end of a body, raised so far that nothing of the body lies in the keys."""
    most=0.
    for i in range(1,21):
        k=i/20;y,n=over(p*(1-k)+q*k);most=max(most,n*soft(ra*(1-k)+rb*k+.0015-y)/max(k,.35))
    return q+np.array([0,0,most*way])
out,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);R=dict(start=a,rate=60)
for shape,size in(('wide',(1920,1080)),('tall',(1080,1920))):
    paint.size=size;rows=[]
    for i in range(int(round((b-a)*60))+1):
        g=paint.Body(a+i/60);at=lambda n:np.array(g.O[n][1])[:3,3];ax=lambda n:(lambda d:d/np.linalg.norm(d))(np.array(g.O[n][1])[:3,0]);o=[]
        def add(p,q,ra,rb):o.append([round(float(v),4) for v in(*p,*q,ra,rb)])
        for s,l in(('right',.026),('left',.026)):
            sh,e,p=at('arm %s shoulder'%s),at('arm %s elbow'%s),at('paw '+s)
            keys=s=='right' and 21.2<a+i/60<22.7
            if keys:e=lifted(e,.030);p=clear(e,lifted(p,.0235),.028,.022)
            add(sh,e,.040,.030);add(e,p,.028,.022);d=ax('paw '+s)
            if s=='right' and 'paw right fingertip' in g.O:
                f=at('paw right fingertip');k=at('paw right joint')
                if keys:k=clear(p,k,.02,.012);f=clear(k,f,.012,.009)
                add(p,p+(k-p)*.45,.026,.018);add(p+(k-p)*.45,k,.013,.012);add(k,f,.012,.009)
            else:
                m,f=p+d*l,p+d*.048
                if keys:m=clear(p,m,.022,.016);f=clear(m,f,.015,.011)
                add(p,m,.022,.016);add(m,f,.015,.011)
        add(at('head'),at('head'),.104,.104);add(at('head')*.45+at('nose')*.55,at('nose'),.045,.018);add(at('chest'),at('scarf'),.085,.070);rows.append(o)
    R[shape]=rows
json.dump(R,open(out,'w'),separators=(',',':'));print(len(R['wide']),'pictures',len(R['wide'][0]),'bodies')
