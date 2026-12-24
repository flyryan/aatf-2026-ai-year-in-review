"""Skunky as a drawing of light, lifted from the film's own painting:
  python3 art/ending/snow/outline.py       (opencv-python, numpy, pillow, scikit-image, ImageMagick)

Reads public/may/typing-room.webp. Writes public/ending/snow/gold.webp, grey, in
three parts: at the left the ink of the painting as lines, 1.55 pixels to a unit;
at the right, half as fine, above when the line comes past (0 at the shoulder,
255 at the foot), below how far the fur has to grow from the shoulders, 3 units
to a step, from -60. The paws and arms are missing: they move, and the film's code draws
them. Units are those of the film's drawing, 1000 to the width of the painting."""
import re,subprocess,tempfile
from pathlib import Path
import cv2,numpy as np
from PIL import Image
from skimage.graph import MCP_Geometric
here=Path(__file__).resolve(); R=here.parents[3]
k=2.048; oy=528; box=(515,50,485,740); fine=1.55
room=np.array(Image.open(R/'public/may/typing-room.webp').convert('RGB')); H,W=room.shape[:2]
f=lambda p:np.round(np.array(p,float)*k+[0,oy]).astype(np.int32)
el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
body=eval(re.search(r'^body=(\[.*\])$',(here.parent/'sheets.py').read_text(),re.M).group(1))
head=[(711,372),(699,349),(679,345),(655,346),(643,330),(639,308),(614,308),(595,282),(587,253),(607,244),(630,220),(648,171),(671,143),(631,160),(648,130),(682,109),(646,110),(690,88),(738,95),(714,73),(752,75),(782,99),(786,75),(812,111),(846,108),(862,130),(854,160),(879,187),(862,187),(872,220),(877,264),(865,254),(853,300),(847,295),(841,322),(798,369)]
seat=[(668,747),(700,735),(900,712),(955,712),(975,725),(976,750),(968,772),(935,790),(860,800),(770,800),(700,787),(672,770)]
legs=[[(690,780),(726,790),(672,1012),(627,1012)],[(812,790),(855,790),(860,1012),(810,1012)],[(789,790),(816,790),(811,975),(780,955)],[(911,785),(949,775),(992,1012),(953,1012)]]
# His exact edge: the hand-drawn outline of sheets.py, tightened on the painting.
poly=np.zeros((H,W),np.uint8)
for p in (body,head): cv2.fillPoly(poly,[f(p)],255)
gc=np.full((H,W),cv2.GC_BGD,np.uint8); gc[cv2.dilate(poly,np.ones((17,17)))>0]=cv2.GC_PR_BGD; gc[poly>0]=cv2.GC_PR_FGD; gc[cv2.erode(poly,el(31))>0]=cv2.GC_FGD
x0,y0=f((515,50)); y1=f((0,775))[1]; bright=(255*(cv2.cvtColor(room,cv2.COLOR_RGB2BGR)/255.)**.55).astype(np.uint8)
cv2.setRNGSeed(1); g=gc[y0:y1,x0:].copy(); cv2.grabCut(bright[y0:y1,x0:].copy(),g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
m=((g==1)|(g==3)).astype(np.uint8)*255; m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))),cv2.MORPH_CLOSE,np.ones((9,9)))
him=np.zeros((H,W),np.uint8); him[y0:y1,x0:]=m
whole=him.copy(); cv2.fillPoly(whole,[f(seat)],255)
for p in legs: cv2.fillPoly(whole,[f(p)],255)
him[f((0,747))[1]:]=0
region=cv2.dilate(whole,el(17))
# The arms have an outline of their own: from the shoulder to the elbow it is open.
arm=np.zeros((H,W),np.uint8); cv2.fillPoly(arm,[f([(500,375),(684,375),(692,392),(706,412),(718,440),(722,470),(724,500),(724,545),(700,562),(640,560),(500,560)])],255); region[arm>0]=0
# Ink is what is darker than both its sides; on black fur the drawn circuits are lighter.
L=cv2.GaussianBlur(cv2.cvtColor((255*(room/255.)**.5).astype(np.uint8),cv2.COLOR_RGB2GRAY),(0,0),1.0).astype(np.float32)
dark=cv2.morphologyEx(L,cv2.MORPH_CLOSE,el(17))-L; light=L-cv2.morphologyEx(L,cv2.MORPH_OPEN,el(9))
ink=np.maximum(np.clip((dark-13)/26,0,1),.8*np.clip((light-9)/16,0,1)*(cv2.GaussianBlur(L,(0,0),9)<118)); ink[region==0]=0
n,lab,st,_=cv2.connectedComponentsWithStats((ink>.35).astype(np.uint8),connectivity=8); (a,b),(c,d)=f([(585,95),(760,345)]); ok=[]
for i in range(1,n):
    x,y,w,h,ar=st[i]; face=a<=x+w//2<c and b<=y+h//2<d
    if ar>(120 if face else 700) or (max(w,h)>70 and ar>150): ok.append(i)
ink*=cv2.dilate(np.isin(lab,ok).astype(np.uint8),np.ones((5,5)))
# Where the painting has no ink: his edge against the night, and that of the white fur.
hsv=cv2.cvtColor(room,cv2.COLOR_RGB2HSV)
white=((cv2.GaussianBlur(L,(0,0),2.2)>150)&(hsv[...,1]<95)&(cv2.erode(him,el(5))>0)&(hsv[...,2]>95)).astype(np.uint8)*255
white=cv2.morphologyEx(cv2.morphologyEx(white,cv2.MORPH_OPEN,el(7)),cv2.MORPH_CLOSE,el(5))
def edge(mask,least,wide,smooth):
    o=np.zeros((H,W),np.uint8); g=np.exp(-.5*(np.arange(-12,13)/smooth)**2); g/=g.sum()
    for c in cv2.findContours(mask,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0]:
        if len(c)<least: continue
        p=c[:,0].astype(np.float32); q=np.stack([np.convolve(np.r_[p[-12:,j],p[:,j],p[:12,j]],g,'valid') for j in (0,1)],1)
        cv2.polylines(o,[np.round(q*16).astype(np.int32)],True,255,wide,cv2.LINE_AA,4)
    return o.astype(np.float32)/255
near=cv2.GaussianBlur(cv2.dilate((ink>.4).astype(np.float32),el(19)),(0,0),2)
border=np.zeros((H,W),np.float32); border[:f((0,740))[1],:W-6]=1
ink=np.maximum(ink,np.maximum(edge(him,300,4,3)*.95,edge(white,160,3,3)*.62)*(1-near)*border*(region>0))
ink=cv2.GaussianBlur(ink.astype(np.float32),(0,0),.7)
bx,by,bw,bh=box; X,Y=f((bx,by)); cut=lambda x:x[Y:Y+int(round(bh*k)),X:X+int(round(bw*k))]
w,h=int(bw*fine)//2*2,int(bh*fine)//2*2; small=lambda x,s=1:cv2.resize(cut(x).astype(np.float32),(w//s,h//s),interpolation=cv2.INTER_AREA)
line=np.clip(small(ink),0,1); at=lambda x,y,s=1:(int((y-by)*fine/s),int((x-bx)*fine/s))
# When the pencil comes past: along the lines quickly, from one to the next slowly.
cost=1/(.13+np.clip(cv2.dilate(line,np.ones((2,2)))*1.3,0,1)**1.5)
d,_=MCP_Geometric(cost).find_costs([at(742,392),at(812,372)]); on=line>.3
even=np.searchsorted(np.sort(d[on]),d)/on.sum(); u=.55*np.clip(d/np.percentile(d[on],99.5),0,1)+.45*even; u=np.clip(u/u[on].max(),0,1).astype(np.float32)
u=np.where(cv2.dilate(line,np.ones((5,5)))>.12,cv2.erode(np.where(line>.12,u,1).astype(np.float32),np.ones((5,5))),cv2.GaussianBlur(u,(0,0),3))
u=cv2.resize(u,(w//2,h//2),interpolation=cv2.INTER_AREA)
# How far the fur has to grow, inside him, from a line across each shoulder. Beside
# the upper arm it sets out with the arm, up to 60 units before the shoulder.
inside=small(cv2.dilate(whole,el(5)),2)/255; far=np.full(inside.shape,1e9)
def grow(shoulder,elbow,wide,back):
    global far
    (sx,sy),(ex,ey)=shoulder,elbow; l=np.hypot(ex-sx,ey-sy); dx,dy=(ex-sx)/l,(ey-sy)/l
    for j in range(0,back+1,4):
        d,_=MCP_Geometric(np.where(inside>.5,1,3.)).find_costs([at(sx+dx*j-dy*o,sy+dy*j+dx*o,2) for o in np.linspace(-wide,wide,41)])
        far=np.minimum(far,d*2/fine-j)
grow((752,406),(690,505),46,60); grow((694,396),(660,410),24,0); far=cv2.GaussianBlur(far.astype(np.float32),(0,0),2)
print('fur has',round(float(far[inside>.5].max())),'units to go,',round(float(far[:int((545-by)*fine/2)][inside[:int((545-by)*fine/2)]>.5].max())),'in the wide picture')
out=np.hstack([line,np.vstack([u,np.clip((far+60)/3/255,0,1)])]); T=tempfile.mkdtemp()+'/gold.png'
Image.fromarray((out*255+.5).astype(np.uint8)).save(T); print(out.shape)
subprocess.run(['magick',T,'-quality','90',str(R/'public/ending/snow/gold.webp')],check=True)
