"""python slidenets.py: twins/slide.npz, the nets of the first move that the picture alone does not give: the tail through three drawings (5.72, 6.15, sit-page) and
the right arm through three (k-over, 5.72, sit-page). Both come from marks set by hand on the drawings; paint.slide() reads them.
Needs the drawings, which lie outside the repository: LANDING_KEYS is their folder."""
import cv2,numpy as np
from scipy.interpolate import RBFInterpolator
import twin,tailnet
here=twin.here
# The tail: both outlines and both borders of the white stripe walked from the root to the tip, between knots with the same number in every drawing.
N=36
LATE={24:24,26:28,28:32,29:35}
# knots: station number, point; r = dark side with the blue rim, s1 s2 = borders of the stripe, l = brown side
K={'5.72':dict(
 r=[(0,(1182,1365)),(3,(1255,1425)),(7,(1410,1390)),(11,(1520,1215)),(15,(1510,1060)),(19,(1510,940)),(21,(1545,907)),(24,(1590,950)),(29,(1597,1010))],
 a=[(0,(1172,1330)),(2,(1238,1323)),(5,(1310,1272)),(8,(1370,1195)),(11,(1386,1100)),(15,(1362,970)),(18,(1378,840)),(20,(1405,752)),(22,(1475,705)),(24,(1572,682)),(26,(1640,712)),(28,(1690,800)),(29,(1597,1010))],
 b=[(0,(1165,1300)),(2,(1212,1268)),(5,(1268,1222)),(8,(1290,1165)),(11,(1290,1040)),(15,(1282,900)),(18,(1290,778)),(20,(1330,690)),(22,(1420,632)),(24,(1540,615)),(26,(1640,672)),(28,(1700,800)),(29,(1597,1010))],
 l=[(0,(1165,1285)),(2,(1200,1240)),(5,(1245,1195)),(8,(1256,1150)),(11,(1238,1010)),(15,(1210,860)),(18,(1222,755)),(20,(1290,635)),(22,(1405,580)),(24,(1540,606)),(26,(1655,685)),(28,(1710,850)),(29,(1597,1010))]),
 '6.15':dict(
 r=[(0,(885,1432)),(3,(985,1498)),(7,(1140,1548)),(11,(1310,1543)),(15,(1465,1490)),(19,(1610,1435)),(21,(1690,1400)),(24,(1765,1300)),(29,(1895,1118))],
 a=[(0,(888,1375)),(2,(958,1382)),(5,(1065,1390)),(8,(1180,1398)),(11,(1290,1383)),(15,(1440,1347)),(18,(1570,1325)),(20,(1630,1285)),(22,(1690,1225)),(24,(1745,1172)),(26,(1800,1140)),(28,(1862,1118)),(29,(1895,1118))],
 b=[(0,(905,1325)),(2,(963,1330)),(5,(1068,1322)),(8,(1175,1296)),(11,(1290,1270)),(15,(1440,1265)),(18,(1560,1268)),(20,(1625,1245)),(22,(1685,1208)),(24,(1740,1165)),(26,(1797,1134)),(28,(1862,1113)),(29,(1895,1118))],
 l=[(0,(915,1312)),(2,(965,1303)),(5,(1070,1276)),(8,(1175,1235)),(11,(1290,1218)),(15,(1440,1236)),(18,(1555,1256)),(20,(1620,1232)),(22,(1680,1180)),(24,(1735,1145)),(26,(1795,1122)),(28,(1862,1110)),(29,(1895,1118))]),
 'sit-page':dict(
 r=[(0,(1168,1437)),(3,(1265,1522)),(7,(1400,1570)),(11,(1540,1552)),(15,(1645,1500)),(19,(1712,1390)),(21,(1722,1335)),(24,(1775,1280)),(29,(1860,1275))],
 a=[(0,(1190,1370)),(2,(1235,1382)),(5,(1330,1415)),(8,(1430,1427)),(11,(1510,1400)),(15,(1590,1320)),(18,(1660,1215)),(20,(1695,1180)),(22,(1745,1172)),(24,(1795,1180)),(26,(1825,1212)),(28,(1848,1255)),(29,(1860,1275))],
 b=[(0,(1205,1342)),(2,(1252,1338)),(5,(1345,1352)),(8,(1420,1310)),(11,(1470,1265)),(15,(1530,1190)),(18,(1590,1130)),(20,(1650,1108)),(22,(1715,1105)),(24,(1785,1130)),(26,(1828,1185)),(28,(1853,1250)),(29,(1860,1275))],
 l=[(0,(1215,1322)),(2,(1262,1314)),(5,(1350,1305)),(8,(1405,1265)),(11,(1445,1215)),(15,(1495,1155)),(18,(1555,1100)),(20,(1625,1070)),(22,(1705,1078)),(24,(1790,1122)),(26,(1838,1178)),(28,(1860,1250)),(29,(1860,1275))])}
def contour(k):
    a=(twin.load(k,'tail')[...,3]>.5).astype(np.uint8);e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21));a=cv2.morphologyEx(cv2.copyMakeBorder(a,40,40,40,40,cv2.BORDER_CONSTANT),cv2.MORPH_OPEN,e)
    return max(cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float)-40
def soft(P,k=1.):
    g=np.exp(-.5*(np.arange(-5,6)/k)**2);g/=g.sum();Q=np.concatenate([2*P[:1]-P[5:0:-1],P,2*P[-1:]-P[-2:-7:-1]]);return np.stack([(g[:,None]*Q[i:i+11]).sum(0) for i in range(len(P))])
def curve(k,e,o=None):
    n,P=zip(*[(LATE.get(i,i),p) for i,p in K[k][e]]);P=np.array(P,float);u=np.arange(N)
    if o is not None and e in 'rl':                       # along the outline itself
        ix=[int(((o-p)**2).sum(1).argmin()) for p in P];L=len(o);R=[]
        for i in range(len(n)-1):
            w=(ix[i+1]-ix[i])%L;s=1
            if w>L/2:w,s=L-w,-1
            for v in range(n[i],n[i+1]):R.append(o[(ix[i]+s*int(round(w*(v-n[i])/(n[i+1]-n[i]))))%L])
        R.append(P[-1]);R=np.array(R)
    else:
        # through the knots by a cubic with the slopes between the neighbours
        m=np.gradient(P,np.array(n,float),axis=0);R=[]
        for x in u:
            i=min(np.searchsorted(n,x,side='right')-1,len(n)-2);h=n[i+1]-n[i];f=(x-n[i])/h;R.append((2*f**3-3*f*f+1)*P[i]+(f**3-2*f*f+f)*h*m[i]+(-2*f**3+3*f*f)*P[i+1]+(f**3-f*f)*h*m[i+1])
        R=np.array(R)
    Q=soft(R);Q[0],Q[-1]=R[0],R[-1];return Q
def stations(k):
    o=contour(k);return np.stack([curve(k,e,o) for e in 'rabl'],1)
# The three tails as nets.
T={k:stations(k)+np.array(twin.SHIFT.get((k,'tail'),(0,0))) for k in('5.72','6.15','sit-page')};T={k:tailnet.net(v,30) for k,v in T.items()}
for k,v in T.items():x,y=v[1:]-v[:-1],v[:,1:]-v[:,:-1];s=x[:,:-1,0]*y[:-1,:,1]-x[:,:-1,1]*y[:-1,:,0];print('tail',k,v.shape,'turned over',int(min((s>0).sum(),(s<0).sum())),'of',s.size)
# The right arm. Each mark: where it lies in 5.72, in k-over and in sit-page.
# the paw's outline from the wrist over ring, middle and first finger and the thumb to the crease: knots, and how many steps between them
O=[((205,1040),(700,865),(680,866)),((172,1100),(640,848),(610,863)),((100,1155),(588,822),(545,853)),((85,1200),(578,822),(520,856)),((118,1251),(565,824),(506,860)),((143,1248),(557,828),(499,864)),((168,1263),(520,838),(455,893)),((191,1250),(500,862),(462,911)),((210,1256),(483,888),(470,921)),((234,1235),(500,901),(490,926)),((231,1200),(540,883),(505,921)),((240,1173),(583,900),(562,906)),((300,1186),(545,906),(530,914)),((325,1164),(529,928),(514,936)),((313,1141),(560,942),(540,946)),((281,1130),(645,939),(616,932)),((330,1095),(700,954),(665,946))]
STRAIGHT={('sit-page',i) for i in(9,10,11,12)}
def walk(k,j):
    a=twin.load(k,'arm-far')[...,3]>.5;o=max(cv2.findContours(a.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float);P=np.array([v[j] for v in O],float);L=len(o);ix=[int(((o-p)**2).sum(1).argmin()) for p in P];R=[]
    for i in range(len(P)-1):
        n=max(2,int(round(np.linalg.norm(np.array(O[i][0],float)-O[i+1][0])/11)))
        if (k,i) in STRAIGHT:R+=[P[i]+(P[i+1]-P[i])*v/n for v in range(n)];continue
        w=(ix[i+1]-ix[i])%L;s=1
        if w>L/2:w,s=L-w,-1
        R+=[o[(ix[i]+s*int(round(w*v/n)))%L] for v in range(n)]
    R=np.array(R+[P[-1]]);d=np.gradient(R,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];return R,np.stack([d[:,1],-d[:,0]],1)
W_=[walk(k,j) for j,k in enumerate(('5.72','k-over','sit-page'))];sg=[1 if (twin.load(k,'arm-far')[...,3][tuple((w[0]+w[1]*6)[3].astype(int)[::-1])]<.5) else -1 for w,k in zip(W_,('5.72','k-over','sit-page'))];print('outward',sg)
M=[tuple(tuple(w[0][i]) for w in W_) for i in range(len(W_[0][0]))]+[tuple(tuple(w[0][i]+w[1][i]*s*14) for w,s in zip(W_,sg)) for i in range(len(W_[0][0])) if not 17<=i<=99 or 1]
M+=[((181,1166),(567,850),(536,879)),((178,1190),(545,846),(510,882)),((180,1220),(520,850),(485,890)),((133,1171),(587,837),(540,863)),((126,1200),(572,832),(520,865)),((132,1230),(562,829),(508,866)),((203,1088),(668,880),(683,892)),((235,1045),(715,880),(735,896)),((230,1120),(618,892),(605,900)),((190,1145),(585,865),(560,880)),((262,1118),(652,930),(622,924)),((290,1160),(558,924),(538,930)),((212,1200),(530,866),(500,902)),((158,1205),(545,836),(505,874)),((106,1205),(578,828),(522,860)),
((205,1040),(700,865),(680,866)),((240,985),(760,865),(740,867)),((285,930),(820,865),(815,867)),((400,880),(872,866),(872,868)),((600,815),(905,880),(905,880)),((350,1085),(745,952),(715,958)),((400,1042),(795,952),(790,962)),((480,1035),(850,952),(850,962)),((600,990),(885,945),(885,955)),((720,950),(914,915),(914,915)),((300,1000),(780,905),(775,912)),((450,960),(850,908),(850,912))]
M=np.array(M,float);xs=np.arange(66,776,12.);ys=np.arange(792,1284,12.);g=np.stack(np.meshgrid(xs,ys),-1);R={'5.72':g}
for i,k in((1,'k-over'),(2,'sit-page')):R[k]=RBFInterpolator(M[:,0],M[:,i],kernel='thin_plate_spline',smoothing=60.)(g.reshape(-1,2)).reshape(g.shape);print(k,'marks off by',np.round(np.linalg.norm(RBFInterpolator(M[:,0],M[:,i],kernel='thin_plate_spline',smoothing=60.)(M[:,0])-M[:,i],axis=1).max(),1))
np.savez_compressed(here+'/twins/slide.npz',**{'tail '+k:v.astype(np.float32) for k,v in T.items()},**{'arm-far '+k:v.astype(np.float32) for k,v in R.items()})
