"""seat.py OUT.json: where the front of the stool's seat is while he moves, in metres, as few straight pieces as keep it within .2 mm. src/ending/landing/ground.ts reads it."""
import sys,json;import numpy as np
import paint,moves
def few(T,S,near=2e-4):
    keep=[0,len(T)-1]
    while True:
        i=sorted(keep);e=np.abs(S-np.stack([np.interp(T,T[i],S[i,c]) for c in range(S.shape[1])],1)).max(1)
        if e.max()<near:return i
        keep.append(int(e.argmax()))
out=[]
for a,b in((5,8),(20.2,25),(38.4,41)):
    T=np.arange(round(a*60),round(b*60))/60;W,L=[np.array([moves.body(moves.move(t,s))['stool seat'][1][:3,3][:2] for t in T]) for s in('wide','tall')];print(a,'wide against upright',np.abs(W-L).max(),'from',W[0],'to',W[-1]);i=few(T,W);out.append([[round(float(T[k]),4),round(float(W[k,0]),4),round(float(W[k,1]),4)] for k in i])
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'));print([len(o) for o in out])
