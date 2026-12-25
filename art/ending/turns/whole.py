"""whole.py OUT/whole.pkl, beside the recordings of the lever, for pack.py: finished pictures instead of a colour ratio. The head that comes at the click has two dark hooks of fur where the one before has none;
a ratio would have to lighten them fifty times over, and at the hooks' edges it isn't fine enough.
Needs the drawings, which lie outside the repository: LANDING_KEYS is their folder."""
import sys,pickle,numpy as np,cv2,record as R,paint
p=paint.press();n='head';a,b=p.paint(p.b,n,'like'),p.paint(p.b,n,'night');m=(b[...,3]<.5).astype(np.uint8);x=(a[...,:3]/np.maximum(b[...,3:],1e-3)).clip(0,1)
_,l=cv2.distanceTransformWithLabels(m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);y_,x_=np.nonzero(m==0);t=np.zeros((l.max()+1,3),np.float32);t[l[y_,x_]]=x[y_,x_];x=np.where(m[...,None]>0,t[l],x)
w=R.gain(None,R.Warm(p,n));g=cv2.resize(R.GAINS[w]['pixels'],(2048,2048),interpolation=cv2.INTER_LINEAR)
o={'%s>%s %s like'%(p.a,p.b,n):x,'%s>%s %s like warm'%(p.a,p.b,n):x*g};pickle.dump({k:(v.clip(0,1)*255+.5).astype(np.uint8) for k,v in o.items()},open(sys.argv[1],'wb'),4);print({k:v.shape for k,v in o.items()},float((x*g).max()))
