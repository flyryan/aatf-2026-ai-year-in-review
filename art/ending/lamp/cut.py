# Cuts the pictures of the leaves, after film.sh:  python3 cut.py [study|figure|hook|push|film|lever|window ...]
# Needs opencv-python, numpy and avifenc. One time for all of them: a second of the closing. At 21.4 his paw lies on the
# desk, at 21.98 it is at the lever, at 22.08 the lamp goes out, at 22.8 it is home.
import cv2,numpy as np,glob,os,subprocess,json,sys
from clips import frames,ROOT,WORK
from clean import clean,foot,lean
T=WORK;OUT=ROOT+'public/ending/lamp/'
A=np.arange
rendered=[21.4,21.44,21.48,21.52,21.56,21.6,21.64,21.68,21.72,21.76,21.8,21.84,21.88,21.92,21.96]+[round(22+i/100,2) for i in range(13)]+[22.14,22.16,22.18,22.22,22.26,22.3,22.38,22.46,22.54,22.62,22.7,22.78]
times=rendered[:15]+[22,22.02,22.04,22.06,22.08,22.1,22.12,22.16,22.22,22.26,22.3,22.38,22.46,22.54,22.62,22.7,22.78];assert len(times)==32
def between(keys,s):return float(np.interp(s,[a for a,_ in keys],[b for _,b in keys]))
figure=[(21.4,610),(21.98,652),(22.04,658),(22.1,665),(22.14,669),(22.2,674),(22.3,680),(22.78,706)]
def tiles(ims,cols):
    h,w=ims[0].shape[:2];rows=-(-len(ims)//cols);a=np.zeros((rows*h,cols*w,3),np.uint8);a[:]=ims[-1][0,0]
    for i,im in enumerate(ims):a[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=im
    return a
def save(name,a,q):
    p=WORK+name+'.png';cv2.imwrite(p,a)
    subprocess.run(['avifenc','-q',str(q),'-s','3','-j','6','-y','420',p,OUT+name+'.avif'],check=True,stdout=subprocess.DEVNULL);os.remove(p)
    print(name,a.shape[1],'x',a.shape[0],round(os.path.getsize(OUT+name+'.avif')/1e3),'KB',round(a.shape[0]*a.shape[1]*4/1e6),'MB')
# From one picture to the next: how far each part moves, for the pictures in between. 128 is still, 1 is a quarter of a point.
def flows(ims,cols,k,most=31):
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);out=[]
    grey=[cv2.cvtColor(i,cv2.COLOR_BGR2GRAY) for i in ims]
    for a,b in zip(grey,grey[1:]+grey[-1:]):
        f=dis.calc(a,b,None);jump=abs(float(a.mean())-float(b.mean()))
        if jump>2.2:f=f*0
        f=cv2.GaussianBlur(f,(0,0),3);f=cv2.resize(f,(a.shape[1]//k,a.shape[0]//k),interpolation=cv2.INTER_AREA)
        out.append(np.clip(np.round(128+f*4),0,255).astype(np.uint8))
    x=tiles([np.dstack([f[...,0]]*3) for f in out],cols);y=tiles([np.dstack([f[...,1]]*3) for f in out],cols);h,w=out[0].shape[:2]
    n=len(ims);x[(n-1)//cols*h:,((n-1)%cols+1)*w:]=128;y[(n-1)//cols*h:,((n-1)%cols+1)*w:]=128
    return np.vstack([x,y])
only=sys.argv[1:]
# Everything between the two cuts: 90 to 640 of 960 across, the whole height.
wide=lambda im,w,h:cv2.resize(im[:,round(im.shape[1]*90/960):round(im.shape[1]*640/960)],(w,h),interpolation=cv2.INTER_AREA)
if not only or 'study' in only:
    want=[21,25,36,40,50,58,74,84];f=frames('study',want);save('study',tiles([wide(cv2.imread(f(n)),734,720) for n in want],4),58)
if not only or 'film' in only:
    g=sorted(glob.glob(T+'film/0*.jpg'));assert len(g)==len(rendered);ims=[wide(cv2.imread(g[rendered.index(s)]),480,472) for s in times]
    save('film',tiles(ims,8),56);save('film-moves',flows(ims,8,6),70)
if not only or 'figure' in only:
    want=[round(between(figure,s)) for s in times];f=frames('figure',want);ims=[wide(cv2.imread(f(n)),480,472) for n in want];save('figure',tiles(ims,8),54);save('figure-moves',flows(ims,8,6),70)
if not only or 'hook' in only:
    want=[round(275+(s-22.08)*60) for s in times];f=frames('hook',want);ims=[]
    for n in want:
        im=cv2.imread(f(n));x,y,v=foot(im,.5);im=clean(im,x,y,.5,lean(im,x,y,.5));M=np.float32([[1,0,483-x],[0,1,729-y]])
        # What came in from below is not him: another of the clip's drawings begins there.
        im=cv2.warpAffine(im,M,(im.shape[1],im.shape[0]),borderMode=cv2.BORDER_REPLICATE);ims.append(wide(im,480,472))
        if n==want[0]:save('hook-near',wide(im,1100,1080),60)
    save('hook',tiles(ims,8),56);save('hook-moves',flows(ims,8,6),70)
if not only or 'push' in only:
    want=list(range(530,626,7))+[626,632,637,642,646,650,654,658,664,672];print(len(want),'push');f=frames('push',want);ims=[]
    for n in want:
        im=cv2.imread(f(n));x,y,v=foot(im,1);im=clean(im,x,y,1,lean(im,x,y,1));M=np.float32([[1,0,166-x],[0,1,398-y]]);ims.append(cv2.warpAffine(im,M,(1280,720),borderMode=cv2.BORDER_REPLICATE))
    for kind,(x0,x1),(w,h) in (('wide',(86,712),(522,600)),('phone',(50,1040),(660,480))):
        t=[cv2.resize(im[:,x0:x1],(w,h),interpolation=cv2.INTER_AREA) for im in ims];save('push-'+kind,tiles(t,6),58);save('push-moves-'+kind,flows(t,6,6),70)
if not only or 'lever' in only:
    g=sorted(glob.glob(T+'lever/*.c.jpg'));ims=[cv2.resize(cv2.imread(p),(960,532),interpolation=cv2.INTER_AREA) for p in g];print(len(ims),'lever');save('lever',tiles(ims,4),56);save('lever-moves',flows(ims,4,8),70)
for kind,(w,h),pre in (('wide',(1024,576),'win-wide'),('phone',(880,640),'win-phone')):
    if not only or 'window' in only:
        g=[p for p in sorted(glob.glob(T+pre+'/*.jpg')) if 'sheet' not in p]
        if not g:continue
        # From just after the burst, 20 pictures.
        ims=[cv2.resize(cv2.imread(p),(w,h),interpolation=cv2.INTER_AREA) for p in g[1:33]][::1];pick=[ims[round(i*(len(ims)-1)/19)] for i in range(20)]
        save('window-'+kind,tiles(pick,4),54)
