"""Lays the study's pictures (light.py, small.py) into one sheet: three in the colours of each part."""
import gzip,numpy as np,subprocess,os,sys
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))+'/';D=ROOT+'working/ending/lamp/light/';O=ROOT+'public/ending/lamp/';Q=sys.argv[1] if len(sys.argv)>1 else '80'
for n,o in(('wide','wide'),('tall','phone')):
    out=[x if n=='wide' else np.asarray(Image.fromarray(x).resize((1000,1352),Image.LANCZOS)) for x in np.load(gzip.open(D+f'light-{n}.gz'))]
    c,h,w=np.shape(out);q=np.zeros((3*h,2*w,3),np.uint8)
    for i in range(18):k=i//3;q[k//2*h:k//2*h+h,k%2*w:k%2*w+w,i%3]=out[i]
    p=D+'l.png';Image.fromarray(q).save(p);f=O+f'light-{o}.avif';subprocess.run(['avifenc','-q',Q,'-s','3','-j','6','-y','444',p,f],check=True,stdout=subprocess.DEVNULL);subprocess.run(['avifdec',f,p],check=True,stdout=subprocess.DEVNULL)
    b=np.asarray(Image.open(p).convert('RGB'));os.remove(p);print(f,os.path.getsize(f)//1000,'KB',q.shape,'error %.4f'%(np.abs(b.astype(float)-q).mean()*.8/255),q.shape[0]*q.shape[1]*4//10**6,'MB')
