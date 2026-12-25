# The closing's desk: the opening's desk picture without what stands on it. Only wood.
#   python3 art/ending/landing/desk.py [OUT]
# The light under each thing is carried on from the wood around it, and the grain is the
# picture's own, from a place where nothing stands.
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
root=Path(__file__).resolve().parents[3]
im=Image.open(root/'public/overture/desk.webp').convert('RGB');W,H=im.size
# What stands there, with its shadow, in the picture's own points; and how far away the
# grain comes from.
things=[
  ([(0,0),(1180,0),(1090,150),(930,270),(740,330),(600,310),(520,380),(470,560),(330,600),(230,690),(120,740),(0,790)],(520,440)),
  ([(1880,0),(2304,0),(2304,400),(2200,440),(2110,400),(1990,220),(1880,90)],(-560,30)),
  ([(0,870),(130,880),(190,930),(240,1090),(310,1296),(0,1296)],(420,0))]
a=np.asarray(im).astype(np.float32)
def blur(x,r):
  # Wide and soft, border included: three boxes.
  for axis in (0,1):
    for _ in range(3):
      p=np.pad(x,[(r+1,r) if i==axis else (0,0) for i in range(x.ndim)],mode='edge').cumsum(axis,dtype=np.float64)
      n=x.shape[axis];x=((np.take(p,range(2*r+1,2*r+1+n),axis)-np.take(p,range(0,n),axis))/(2*r+1)).astype(np.float32)
  return x
hard=Image.new('L',(W,H),0)
for shape,_ in things:ImageDraw.Draw(hard).polygon(shape,fill=255)
gone=np.asarray(hard).astype(np.float32)/255
# The light: solved from coarse to fine, each point the mean of its neighbours.
def light(size,start=None):
  w,h=size;s=np.asarray(im.filter(ImageFilter.GaussianBlur(W/w*.6)).resize(size,Image.BOX)).astype(np.float32);m=np.asarray(hard.filter(ImageFilter.MaxFilter(9)).resize(size,Image.BOX))>0
  x=s.copy();x[m]=start[m] if start is not None else s[~m].mean(0)
  for _ in range(900):
    p=np.pad(x,((1,1),(1,1),(0,0)),mode='edge');x[m]=((p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4)[m]
  return x
x=None
for k in (64,32,16,8):
  size=(W//k,H//k);start=None if x is None else np.stack([np.asarray(Image.fromarray(x[...,i]).resize(size,Image.BICUBIC)) for i in range(3)],-1);x=light(size,start)
smooth=np.stack([np.asarray(Image.fromarray(x[...,i]).resize((W,H),Image.BICUBIC)) for i in range(3)],-1);smooth=blur(smooth,9)
# The grain, as a factor on the light.
near=blur(a*(1-gone)[...,None],26)/np.maximum(blur((1-gone)[...,None],26),1e-3);grain=a/np.maximum(near,1)
out=a.copy()
for shape,(dx,dy) in things:
  m=Image.new('L',(W,H),0);ImageDraw.Draw(m).polygon(shape,fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255;m=np.maximum(np.clip(m*1.25-.1,0,1),0)[...,None]
  ys=np.abs(np.arange(H)+dy);ys=np.where(ys>=H,2*H-2-ys,ys);xs=np.arange(W)+dx;xs=np.abs(xs);xs=np.where(xs>=W,2*W-2-xs,xs)
  out=out*(1-m)+smooth*grain[ys][:,xs]*m
Image.fromarray(np.clip(out+.5,0,255).astype(np.uint8)).save(sys.argv[1] if len(sys.argv)>1 else root/'public/ending/landing/desk.webp',quality=82,method=6)
