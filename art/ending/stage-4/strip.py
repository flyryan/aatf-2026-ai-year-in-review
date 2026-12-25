"""Pictures of animate.py on one sheet with their seconds: python strip.py FOLDER LETTER OUT.jpg COLUMNS HEIGHT FROM TO STEP"""
import sys,cv2,glob,os,numpy as np
d,l,out,cols,high,a,b,step=sys.argv[1:];cols,high=int(cols),int(high);a,b,step=float(a),float(b),float(step);f=[]
for t in np.arange(a,b+1e-6,step):
    n=f'{d}/{l}-{t:05.2f}.jpg'
    if not os.path.exists(n):continue
    i=cv2.imread(n);i=cv2.resize(i,(round(i.shape[1]*high/i.shape[0]),high),interpolation=cv2.INTER_AREA)
    for c,w in(((0,0,0),3),((255,255,255),1)):cv2.putText(i,f'{t:.1f}',(6,18),0,.55,c,w,cv2.LINE_AA)
    f.append(cv2.copyMakeBorder(i,1,1,1,1,cv2.BORDER_CONSTANT))
f+=[np.zeros_like(f[0])]*(-len(f)%cols);cv2.imwrite(out,np.vstack([np.hstack(f[i:i+cols]) for i in range(0,len(f),cols)]),[1,80])
