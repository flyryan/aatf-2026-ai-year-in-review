"""Cut the pose at the window into what the scene moves: him, his eye and its
lid, the light from outside, and how much of each spot goes with head, tail,
ear and scarf.   python art/ending/landing/passes.py  (needs numpy, opencv, scipy)"""
import cv2,numpy as np
from scipy import ndimage as nd
L='working/ending/build/landing/masters/';P='public/ending/landing/'
N=2048
def rd(n):
    im=cv2.imread(L+n+'.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    return im if im.shape[0]==N else cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA)
him,eyes,shut,lit,edge=[rd(n) for n in('sill-ear-4','sill-eyes-1','sill-blink-1','sill-lit-4','sill-rim-2')]
A=him[...,3];Y,X=np.mgrid[0:N,0:N].astype(np.float32)/N
blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
lum=lambda x:x[...,0]*.114+x[...,1]*.587+x[...,2]*.299
step=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def save(name,im,q): cv2.imwrite(P+name+'.webp',(np.clip(im,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
# The eye: where the empty drawing differs from the finished one.
near=(X>.22)&(X<.42)&(Y>.24)&(Y<.45)
def biggest(m):
    lab,n=nd.label(m);return lab==1+np.argmax(nd.sum(m,lab,range(1,n+1)))
iris=biggest(nd.binary_closing((blur(np.abs(him[...,:3]-eyes[...,:3]).mean(2),1.5)>.06)&near,iterations=6))
iris=nd.binary_fill_holes(iris);ys,xs=np.nonzero(iris)
(cx,cy),(w,h),a=cv2.fitEllipse(cv2.convexHull(np.stack([xs,ys],1).astype(np.int32)));disc=np.zeros((N,N),np.float32);cv2.ellipse(disc,((cx,cy),(w+4,h+4),a),1,-1)
print('iris',[round(float(v),4) for v in(cx/N,cy/N,w/N,h/N,a)])
# The opening: neutral or blue in the empty drawing, where the fur is cream.
warm=eyes[...,2]-eyes[...,0];white=nd.binary_erosion(nd.binary_closing(((lum(eyes)>.45)&(warm<.035)|(lum(eyes)>.80)&(warm<.075)&(np.ptp(eyes[...,:3],2)<.10))&near,iterations=3),iterations=2);lab,n=nd.label(white)
hole=nd.binary_fill_holes(nd.binary_dilation(lab==np.bincount(lab[iris&(lab>0)]).argmax(),iterations=4)).astype(np.float32)
ys,xs=np.nonzero(hole);print('open',xs.min()/N,ys.min()/N,xs.max()/N,ys.max()/N)
lid=(blur(np.abs(him[...,:3]-shut[...,:3]).mean(2),2)>.02)&near
lid=biggest(nd.binary_dilation(nd.binary_opening(lid,iterations=2),iterations=9)).astype(np.float32)
ys,xs=np.nonzero(lid);print('lid',xs.min()/N,ys.min()/N,xs.max()/N,ys.max()/N)
x0,y0,x1,y1=[int(v*N) for v in(.21875,.234375,.421875,.4453125)];print('cut',x0/N,y0/N,x1/N,y1/N)
save('eye-map',np.stack([blur(lid,3),blur(disc,1.2),blur(hole,1)],2)[y0:y1,x0:x1],101)
save('eyes',eyes[y0:y1,x0:x1,:3],93);save('lids',shut[y0:y1,x0:x1,:3],93)
# Light: how much of the painted key light every spot gets, and the edges that
# are brighter in the edge drawing than the dark drawing would be.
ratio=(lum(lit)+.03)/(lum(him)+.03);W=(nd.binary_erosion(A>.98,iterations=7)&(lum(him)>.10)&~nd.binary_dilation(lid>.5,iterations=6)).astype(np.float32)
# Under the lid there is no fur to read it from: there it comes from around the eye.
key=sum(k*blur(ratio*W,s) for k,s in((1,4),(.02,24),(.0004,80)))/(sum(k*blur(W,s) for k,s in((1,4),(.02,24),(.0004,80)))+1e-7);lo,hi=np.percentile(key[A>.9],[3,97]);key=np.clip((key-lo)/(hi-lo),0,1)
dark=np.median((lum(edge)/np.maximum(lum(him),.02))[(A>.9)&(lum(him)>.6)]);print('key',lo,hi,'dark',dark)
rim=np.clip((lum(edge)-(dark+.10)*lum(him)-.05)/.50,0,1)*A*(1-np.clip(blur(hole,5),0,1))
# What moves with what. Soft everywhere, so that no line ever breaks.
tail=np.zeros((N,N),np.uint8);cv2.fillPoly(tail,[(np.array([(.60,.42),(.625,.50),(.655,.545),(.665,.62),(.62,.66),(.63,.75),(.66,.84),(.70,1),(1,1),(1,.2),(.7,.24)])*N).astype(np.int32)],255)
tail=blur(tail/255.,34)*step(.90,.42,Y)
head=step(.045,-.075,Y-(.565-.10*(X-.2)))*(1-np.clip(blur(tail,20)*1.4,0,1))
def spot(x,y,rx,ry): return 1-step(.45,1,np.hypot((X-x)/rx,(Y-y)/ry))
ear=spot(.575,.285,.085,.105)*step(.500,.545,X+.10*(Y-.29));ends=spot(.62,.585,.095,.115)*step(.535,.60,X)
small=lambda m:cv2.resize(m.astype(np.float32),(512,512),interpolation=cv2.INTER_AREA)
save('parts',np.dstack([small(tail),small(ear),small(head)]),101)
save('key',np.dstack([blur(ends.astype(np.float32),2),rim,key]),90)
# Colour under the clear edge, so that no dark rim appears when it is scaled.
solid=A>.6;idx=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True)
rgb=np.where(solid[...,None],him[...,:3],him[...,:3][idx[0],idx[1]])
save('him',np.dstack([rgb,A]),92)
sky=cv2.imread(L+'window-night-2.png');cv2.imwrite(P+'window.webp',cv2.resize(sky,(N,N),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,90])
# The glass of the window (green) and of that the open sky over the roofs
# (red), read off the painting by hand on a grid of 1932.
K=N*2/1932
quads=[[(264,-9),(806,-9),(806,198),(264,127)],[(855,-9),(1348,-9),(1348,272),(855,207)],[(1397,-9),(1692,-9),(1692,320),(1397,278)],
 [(264,183),(806,252),(806,1657),(264,1697)],[(855,258),(1350,322),(1350,1612),(855,1647)],[(1397,328),(1672,365),(1672,1588),(1397,1607)]]
roofs=[(0,1300),(375,1300),(378,1285),(390,1285),(392,1300),(406,1300),(407,1405),(569,1400),(570,1265),(690,1270),(691,1400),(871,1400),(872,1290),(930,1290),(932,1392),(979,1385),(980,1328),(1040,1328),(1042,1385),(1102,1385),(1103,1232),(1211,1232),(1212,1400),(1274,1400),(1275,1300),(1310,1300),(1312,1390),(1427,1380),(1428,1290),(1440,1265),(1475,1265),(1476,1290),(1544,1290),(1545,1103),(1573,1098),(1573,1075),(1588,1075),(1588,1098),(1932,1096),(1932,1932),(0,1932)]
glass=np.zeros((2*N,2*N),np.uint8);town=glass.copy()
for q in quads: cv2.fillPoly(glass,[np.round(np.array(q)*K).astype(np.int32)],255)
cv2.fillPoly(town,[np.round(np.array(roofs)*K).astype(np.int32)],255)
glass=cv2.GaussianBlur(cv2.resize(glass,(N,N),interpolation=cv2.INTER_AREA),(0,0),1.1)
town=cv2.GaussianBlur(cv2.resize(town,(N,N),interpolation=cv2.INTER_AREA),(0,0),2.2)
cv2.imwrite(P+'panes.webp',np.dstack([0*glass,glass,(glass/255*(255-town.astype(np.float32))).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,90])
