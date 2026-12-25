"""Line drawings from the marks of blend.py: python marks.py CLAY.png MARKS OUT.png [OUT-lines.png]
The marks are taken twice as large as the clay."""
import sys,cv2,numpy as np
def lines(marks,wide=1.6):
    a=cv2.imread(marks+'-body.png').astype(int);n=cv2.imread(marks+'-face.png').astype(float)/127.5-1
    e=np.zeros(a.shape[:2],np.float32);s=np.zeros_like(e)
    for ax in(0,1):
        d=(np.abs(np.diff(a,axis=ax)).max(-1)>1);k=(np.diff(n,axis=ax)**2).sum(-1)>.10
        i=(slice(0,-1),slice(None)) if ax==0 else (slice(None),slice(0,-1));e[i]=np.maximum(e[i],d);s[i]=np.maximum(s[i],k)
    r=lambda m,w:cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(w,w)))
    big=max(1,round(wide*2));return np.clip(r(e,big|1)+.6*r(s,max(1,big-2)|1),0,1)
def draw(clay,marks,out,plain=None,wide=None):
    c=cv2.imread(clay).astype(np.float32);h,w=c.shape[:2];l=cv2.resize(lines(marks,wide or max(1.,max(w,h)/1500)),(w,h),interpolation=cv2.INTER_AREA)[...,None]
    cv2.imwrite(out,(c*(1-l*.92)+l*.92*np.array([38,30,28],np.float32)).astype(np.uint8))
    if plain:cv2.imwrite(plain,(255*(1-l)).astype(np.uint8))
if __name__=='__main__':draw(*sys.argv[1:])
