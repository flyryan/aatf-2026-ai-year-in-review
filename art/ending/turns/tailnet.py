"""python tailnet.py A B: tail and trunk by cross sections. The tail's net from cross sections instead of from the picture, for a pair whose white stripe goes from one side to the other.
twins/A-B.json holds 'tail stations': [[A right, stripe, stripe, left], [B the same]] from the root to the tip. Writes 'tail p' and 'tail q' into twins/A-B.npz, which twin.py has made before."""
import sys,os,json
here=os.path.dirname(os.path.abspath(__file__))
import numpy as np
def soft(P,k):
    g=np.exp(-.5*(np.arange(-6,7)/k)**2);g/=g.sum();Q=np.concatenate([2*P[:1]-P[6:0:-1],P,2*P[-1:]-P[-2:-8:-1]]);return np.stack([sum(g[j]*Q[i+j] for j in range(13)) for i in range(len(P))])
def dense(P,m):
    n=len(P);Q=np.concatenate([2*P[:1]-P[1:2],P,2*P[-1:]-P[-2:-1]]);o=[]
    for x in np.linspace(0,n-1,(n-1)*m+1):i=min(int(x),n-2);f=x-i;a,b,c,d=Q[i:i+4];o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(o)
def net(P,margin,m=4,cols=(2,4,5,6,4,2)):
    P=np.array(P,float);tip=P[-1,0].copy();P[1:-1]=soft(P,.8)[1:-1];along=P[-1].mean(0)-P[-3].mean(0);along/=np.linalg.norm(along);side=P[-3,3]-P[-3,0];side-=along*(side@along);side/=np.linalg.norm(side)
    P[-1]=[tip+side*v for v in(-5,-2,2,5)];back=P[0].mean(0)-P[2].mean(0);back/=np.linalg.norm(back);P=np.concatenate([P[:1]+back*45,P,P[-1:]+along*12]);D=dense(P,m)
    w=D[:,3]-D[:,0];l=np.linalg.norm(w,axis=1);w/=np.maximum(l,1e-6)[:,None];g=np.minimum(margin,l*.35+6)[:,None];E=[D[:,0]-w*g]+[D[:,i] for i in range(4)]+[D[:,3]+w*g]
    C=[]
    for i,(a,b) in enumerate(zip(E,E[1:])):
        for u in np.arange(cols[i])/cols[i]:C.append(a+(b-a)*u)
    C.append(E[-1]);return np.stack(C,1)
def sheet(P,margin=26,m=2,cols=(3,2,4,10,8,3)):
    P=np.array(P,float);D=dense(np.concatenate([2*P[:1]-P[1:2],P,2*P[-1:]-P[-2:-1]]),m);E=[D[:,0]-[margin,0]]+[D[:,i] for i in range(5)]+[D[:,4]+[margin,0]];C=[]
    for i,(a,b) in enumerate(zip(E,E[1:])):
        for u in np.arange(cols[i])/cols[i]:C.append(a+(b-a)*u)
    C.append(E[-1]);return np.stack(C,1)
if __name__=='__main__':
    f='%s/twins/%s-%s'%(here,sys.argv[1],sys.argv[2]);J=json.load(open(f+'.json'));R=dict(np.load(f+'.npz'))
    for part,make in(('tail',lambda P:net(P,30)),('trunk',sheet)):
        if part+' stations' not in J:continue
        a,b=J[part+' stations'];[R.pop(part+' '+k,None) for k in('xs','ys','D')];p,q=make(a),make(b)
        for n,v in(('A',p),('B',q)):x,y=v[1:]-v[:-1],v[:,1:]-v[:,:-1];s=x[:,:-1,0]*y[:-1,:,1]-x[:,:-1,1]*y[:-1,:,0];print(part,n,v.shape,'cells turned over',int(min((s>0).sum(),(s<0).sum())),'of',s.size)
        R[part+' p']=p.astype(np.float32);R[part+' q']=q.astype(np.float32)
    np.savez_compressed(f+'.npz',**R)
