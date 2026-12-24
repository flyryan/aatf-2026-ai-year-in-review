"""The painted room taken apart: who is where, and what was hidden behind.
   python art/ending/open/cut.py [preview.jpg]     (needs numpy, opencv, pillow)
   python art/ending/open/cut.py page              only the page and its wax, when nothing else changed
   python art/ending/open/cut.py him               and he himself, on his old outline below the seat
   python art/ending/open/cut.py room              the landing painted its room anew: the sheets as they are take it over
Reads the landing's plates and the pictures of bake.mjs, writes public/ending/open/. Five of those plates
(wide-room-2, wide-desk-2, wide-wall-1, plate-desk-1, plate-wall-1) are no longer there: what was cut
from them is in public/ending/open/, and only the three short ways still run. Everything lies in the
room's own units (src/ending/landing/room.ts: world)."""
import cv2,sys,json,numpy as np
from PIL import Image
L='working/ending/build/landing/masters/';P='public/ending/open/';B='working/ending/build/hall/bake/'
k=2
def page(name,g):
    Image.open(B+name+'-page.png').save(P+name+'-page.webp',quality=86,alpha_quality=90,exact=True,method=6)
    for key in('wax','through'):Image.open(B+name+'-'+key+'.png').convert('RGB').save(P+name+'-'+key+'.webp',quality=82,method=6)
def keep(shape):json.dump(shape,open('src/ending/open/shape.json','w'),separators=(',',':'))
only=sys.argv[1] if sys.argv[1:] in(['page'],['him'],['room']) else None
was=json.load(open('src/ending/open/shape.json')) if only else {}
# Traced on wide-room-2 at 1500 by 844.
U=lambda pts:np.array([(-303.8+x*1684/1500,-116.1+y*902.7/844) for x,y in pts],float)
monitor=U([(409,285),(410,274),(418,262),(451,240),(460,221),(462,208),(470,199),(488,193),(560,189),(640,187),(725,188),(742,189),(750,195),(754,215),(760,300),(762,360),(763,420),(762,440),(756,447),(738,452),(735,464),(727,469),(708,470),(700,467),(600,487),(547,499),(545,504),(532,508),(518,507),(509,503),(441,470),(438,452),(428,442),(424,415),(421,403),(414,395),(411,370),(409,330)])
cord=U([(403,453),(408,438),(425,426),(427,432),(414,441),(409,455)])
keys=U([(515,541),(516,527),(523,520),(829,449),(841,447),(849,451),(933,491),(938,500),(936,512),(929,518),(628,617),(618,620),(607,617),(534,568),(522,562),(520,548)])
shade=U([(434,90),(437,80),(441,76),(439,70),(444,65),(450,64),(454,70),(462,67),(470,69),(478,80),(489,95),(512,98),(535,112),(547,130),(546,139),(535,150),(505,172),(478,186),(455,190),(445,187),(438,172),(436,155),(438,135),(444,120),(438,104)])
foot=U([(302,526),(304,514),(314,502),(340,493),(354,490),(352,482),(380,482),(379,490),(400,493),(430,499),(447,511),(450,523),(447,532),(430,541),(400,548),(370,550),(340,547),(315,541),(302,533)])
arms=[U([(404,112),(428,115),(442,108),(446,118),(434,128),(430,136),(421,148),(415,150),(371,213),(372,220),(362,224),(331,268),(336,273),(332,281),(326,282),(318,287),(311,288),(303,283),(289,269),(285,258),(286,247),(295,239),(305,236),(314,237),(391,134),(392,128),(400,117)]),
      U([(303,280),(330,278),(365,372),(366,379),(391,433),(396,440),(388,466),(396,472),(395,480),(384,483),(354,484),(355,470),(353,452)])]
ropes=[(U([(395,122),(393,102),(397,82),(411,64),(430,57),(447,64)]),6),(U([(353,464),(344,480),(335,497)]),7),(U([(161,491),(172,484),(187,482),(200,486),(215,500),(232,512),(250,515),(280,511),(312,514)]),8)]
deskwide=[U(p) for p in ([(-9,520),(847,379),(1251,448),(1252,474),(1212,487),(1212,850),(1162,850),(1162,504),(459,752),(459,850),(-9,850)],[(922,583),(964,570),(966,716),(942,723),(922,713)],[(953,598),(1164,674),(1164,713),(953,629)])]
# His far ear is left out, as in the landing (room.py there).
body=U([(905,175),(925,176),(945,184),(960,196),(967,203),(966,190),(969,175),(975,188),(985,203.9),(993.9,214.2),(998.3,215.7),(1002.8,218.9),(1008.1,223),(1014.7,230.1),(1019.7,238),(1025.6,247.9),(1030.9,255.9),(1032.5,259.1),(1034.9,265.1),(1039.8,273.1),(1046.1,280),(1056,284),(1043,287),(1047,300),(1050,330),(1054,357),(1044,353),(1041,349),(1037,370),(1031,386),(1030,392),(1040,385),(1062,378),(1091,372),(1085,388),(1068,406),(1061,409),(1073,418),(1087,440),(1073,445),(1058,446),(1054,446),(1061,464),(1067,478),(1064,479),(1074,508),(1083,530),(1096,562),(1105,612),
 (1111,590),(1108,563),(1100,535),(1093,500),(1091,465),(1095,435),(1102,417),(1104,428),(1112,400),(1127,378),(1147,366),(1146,374),(1165,360),(1190,353),(1212,353),(1231,357),(1222,364),(1245,368),(1270,382),(1290,405),(1303,430),(1310,455),(1308,493),(1302,482),(1298,498),(1288,518),(1275,535),(1257,545),(1263,530),(1264,512),(1256,500),(1243,496),(1230,502),(1221,518),(1221,545),(1224,570),(1226,583),(1232,564),(1235,585),(1232,610),(1223,635),(1208,662),(1204,670),(1213,676),(1200,691),(1180,706),(1155,718),(1135,723),(1122,725),
 (1131,731),(1138,742),(1139,765),(1135,780),(1121,795),(1100,807),(1070,818),(1030,826),(980,826),(940,820),(910,811),(886,799),(871,785),(866,772),
 (857,781),(855,796),(847,807),(835,811),(824,809),(800,798),(775,781),(762,778),(749,771),(743,761),(743,752),(742,743),(749,733),(762,726),(776,724),(789,729),(801,737),(812,745),(819,750),(819,725),(823,705),(832,688),(828,684),(837,675),(849,664),(843,662),(860,651),(880,643),(892,640),(904,627),(916,622),(915,618),(917,605),(916,592),(900,606),(889,619),(880,617),(873,623),(865,617),(858,621),(852,618),(829,614),(799,601),(779,589),(754,574),(737,571),(721,561),(711,551),(700,552),(691,552),(686,546),(686,540),(690,533),(689,525),(696,514),(712,510),(722,504),(733,503),(744,509),(750,512),(758,511),(769,521),(777,535),(800,541),(840,546),(852,545),(867,528),(850,527),(835,527),(805,527),(796,524),(793,515),(797,508),(807,506),(812,504),(806,501),(795,503),(785,504),(774,503),(771,497),(777,489),(787,479),(800,471),(820,470),(838,477),(852,485),(868,486),(881,485),(883,484),(887,466),(882,453),(883,445),(892,436),(894,434),(875,435),(854,431),(843,420),(842,412),(840,397),(832,398),(818,394),(805,383),(802,374),(794,365),(790,354),(792,344),(799,337),(812,336),(823,332),(831,320),(837,295),(845,272),(856,254),(867,242),(860,245),(845,255),(831,261),(834,250),(841,235),(854,220),(869,210),(844,212),(847,206),(860,196),(880,188),(900,186),(916,190)])
T=lambda pts:np.array([(-.1+x*1000.8/1050,-259.1+y*1271.1/1400*1.0) for x,y in pts],float)
desktall=[T([(-9,714),(680,605),(1060,670),(1060,756),(216,1046),(221,1400),(107,1400),(107,1164),(-9,1206)])]
# The cord as it comes over the edge of the desk since there is a window, in the room's units, and
# the foot of the right leg, below which the painting fades.
cord2=np.array([(-68,403),(-62,398.2),(-52,395.4),(-43,397),(-34,401.6),(-25,409),(-16,417.4),(-8,423.6),(0,427.8),(8,430.2),(18,431.2),(28,432.8),(36,433),(44,432.6)],float)
leg=np.array([(1002.5,728),(1028.5,738),(1057,727)],float)
# What nobody knows between what is known, without an edge: from coarse to fine.
def between(im,known):
    if min(im.shape[:2])<4:return np.repeat(np.repeat((im*known[...,None]).sum((0,1),keepdims=True)/max(1e-6,known.sum()),im.shape[0],0),im.shape[1],1).astype(np.float32)
    z=((im.shape[1]+1)//2,(im.shape[0]+1)//2);a=cv2.resize(known,z,interpolation=cv2.INTER_AREA);b=cv2.resize(im*known[...,None],z,interpolation=cv2.INTER_AREA)/np.maximum(a,1e-6)[...,None]
    c=cv2.GaussianBlur(cv2.resize(between(b,np.minimum(1,a*4)),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_LINEAR),(0,0),1.5)
    return im*known[...,None]+c*(1-known[...,None])
# Every sheet keeps its outline. Its colours come from the new room wherever nothing stood before
# it, and what was hidden gets the new light.
def anew(name,lit,fill,px,x0,y0,W,H):
    order=['wall','table','lamp','tube','board','him'];rects=was[name]['sheets'];old={};full={}
    yy,xx=np.mgrid[0:H,0:W];X=x0+xx/k;Y=y0+yy/k
    for o in order:
        old[o]=np.asarray(Image.open(P+name+'-'+o+'.webp').convert('RGBA')).astype(np.float32)
        x,y,a,b=rects[o];l,t=round((x-x0)*k),round((y-y0)*k);z=(min(W-l,round(a*k)),min(H-t,round(b*k)))
        full[o]=np.zeros((H,W,4),np.float32);full[o][t:t+z[1],l:l+z[0]]=np.clip(cv2.resize(old[o],z,interpolation=cv2.INTER_CUBIC),0,255)
    alpha={o:full[o][...,3].copy() for o in order};cord=np.zeros((H,W),np.uint8)
    if name=='wide':
        cv2.polylines(cord,[px(cord2)],False,255,round(7.4*k),cv2.LINE_AA,4)
        near=(X<48)&(Y>376);alpha['lamp'][near]=np.maximum(cord,fill(foot))[near]
        below=(X>994)&(Y>np.interp(X,leg[:,0],leg[:,1]));alpha['table'][below]=0
    small=(W//4,H//4);soft=lambda v:cv2.GaussianBlur(cv2.resize(v,small,interpolation=cv2.INTER_AREA),(0,0),16)
    made={}
    for i,o in enumerate(order):
        over=np.maximum.reduce([alpha[q] for q in order[i+1:]]) if i<5 else np.zeros((H,W),np.float32)
        hidden=cv2.dilate((over>5).astype(np.uint8),np.ones((9,9))).astype(np.float32)
        own=(alpha[o]>250).astype(np.float32)*(1-hidden)
        # The light of the wall is taken from the wall, not from the window in it.
        if o=='wall' and name=='wide':own[(X<-40)&(Y<np.interp(X,[-304,-40],[415,392]))]=0
        n=np.repeat(own[...,None],3,2);g=(soft(lit*n)+1.2*soft(n)+.01)/(soft(full[o][...,2::-1]*n)+1.2*soft(n)+.01)
        back=np.clip(full[o][...,2::-1]*cv2.resize(np.clip(g,.3,1.9),(W,H),interpolation=cv2.INTER_LINEAR),0,255)
        m=np.clip(cv2.GaussianBlur(hidden,(0,0),2)*1.6,0,1)[...,None];c=lit*(1-m)+back*m
        # Along the outlines of the things, and behind what is as thin as the lamp's arm, the wall runs
        # on from what is next to it. Upright, a floor begins below.
        if o=='wall':
            disc=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));thing=(over>5).astype(np.uint8)
            rim=(cv2.dilate(thing,disc(17))-cv2.erode(thing,disc(41))).astype(np.float32)
            rim=np.maximum(rim,cv2.dilate((alpha['lamp']>5).astype(np.uint8),disc(17)).astype(np.float32))
            if name=='wide':rim[(X<-40)&(Y<np.interp(X,[-304,-40],[437,392]))]=0
            m=np.clip(cv2.GaussianBlur(rim,(0,0),2)*1.5,0,1)[...,None]
            if name=='tall':m=m*np.clip((735-Y)/40,0,1)[...,None]
            c=c*(1-m)+between(c,1-rim)*m
        # Where the cord lay with its shadow, wood from just below.
        if o=='table' and name=='wide':
            d=round(30*k);w=np.zeros((H,W),np.uint8);cv2.polylines(w,[px(cord2+[-1,6])],False,255,round(24*k),cv2.LINE_AA,4);w[(X>46)]=0
            w=cv2.GaussianBlur(w,(0,0),5).astype(np.float32)[...,None]/255*(alpha['table']>250)[...,None];c=c*(1-w)+np.roll(lit,-d,0)*w
        made[o]=c
    sheets={}
    for o in order[1:]:
        x,y,a,b=rects[o];l,t=round((x-x0)*k),round((y-y0)*k);h,w=old[o].shape[:2];r,e=min(W,l+round(a*k)),min(H,t+round(b*k))
        cut=lambda v:cv2.resize(v[t:e,l:r],(w,h),interpolation=cv2.INTER_AREA)
        q=old[o][...,3]
        if name=='wide' and o in('lamp','table'):q=np.where(cut((np.abs(alpha[o]-full[o][...,3])>0).astype(np.float32))>0,cut(alpha[o]),q)
        c=cut(made[o]);fat=(q>250).astype(np.float32)[...,None];n=cv2.GaussianBlur(c*fat,(0,0),6);d=cv2.GaussianBlur(np.repeat(fat,3,2),(0,0),6);c=np.where(fat>.5,c,n/np.maximum(d,1e-3))
        # What has become empty at the left goes.
        first=max(0,np.where(q.max(0)>5)[0][0]-round(10*w/a));q,c=q[:,first:],c[:,first:];x,a=x+first*a/w,a-first*a/w
        Image.fromarray(np.clip(np.dstack([c[...,::-1],q])+.5,0,255).astype(np.uint8),'RGBA').save(P+name+'-'+o+'.webp',quality=84 if o=='table' else 88,alpha_quality=92,exact=True,method=6)
        sheets[o]=[round(x,2),y,round(a,2),b]
    f=1.35 if name=='wide' else .75;pic=lambda im,kk:Image.fromarray(cv2.resize(np.clip(im+.5,0,255).astype(np.uint8),(round(W/k*kk),round(H/k*kk)),interpolation=cv2.INTER_AREA)[...,::-1])
    pic(made['wall'],f).save(P+name+'-wall.webp',quality=84,method=6);pic(lit,.2).save(P+name+'-light.webp',quality=80,method=6)
    sheets['wall']=rects['wall'];return sheets
sets={'wide':dict(box=(-303.8,-116.1,1684,902.7),room=('room-wide-1.png',(-303.8,-116.1,1684,902.7)),bare=('wide-room-2.png',(-303.8,-116.1,1684,902.7)),desk=('wide-desk-2.png',(-303.8,-116.1,1684,902.7)),wall=('wide-wall-1.png',(-303.8,-116.1,1684,902.7)),table=deskwide),
 'tall':dict(box=(0,-257.8,1000,1269.5),room=('../../../../../public/may/typing-room.webp',(0,-257.8,1000,1269.5)),bare=('plate-room-1.png',(-.1,-259.1,1000.8,1271.1)),desk=('plate-desk-1.png',(-.1,-259.1,1000.8,1271.1)),wall=('plate-wall-1.png',(-.1,-259.1,1000.8,1271.1)),table=desktall)}
shown=[];shape={}
for name,s in sets.items():
    x0,y0,w,h=s['box'];W,H=round(w*k),round(h*k)
    def get(key):
        f,r=s[key];im=cv2.imread(L+f);ih,iw=im.shape[:2]
        if iw>W*1.3:im=cv2.resize(im,(round(r[2]*k),round(r[3]*k)),interpolation=cv2.INTER_AREA);ih,iw=im.shape[:2]
        return cv2.warpAffine(im,np.float32([[r[2]/iw*k,0,(r[0]-x0)*k],[0,r[3]/ih*k,(r[1]-y0)*k]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    px=lambda q:np.round((q-[x0,y0])*k*16).astype(np.int32)
    def fill(*polys):
        m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[px(q) for q in polys],255,cv2.LINE_AA,4);return m
    lit=cv2.imread(B+name+'-room.png').astype(np.float32);lit=cv2.resize(lit,(W,H),interpolation=cv2.INTER_AREA) if lit.shape[:2]!=(H,W) else lit
    sheets={}
    def sheet(key,im,a,kk,q):
        a=a.astype(np.float32)/255;ys,xs=np.where(a>.02);p=round(10*k)
        l,r,t,b=max(0,xs.min()-p),min(W,xs.max()+p),max(0,ys.min()-p),min(H,ys.max()+p)
        a=a[t:b,l:r];c=im[t:b,l:r]
        # Around the paint its own colours go on, so that no dark seam comes in.
        fat=(a>.98).astype(np.float32)[...,None];n=cv2.GaussianBlur(c*fat,(0,0),7);d=cv2.GaussianBlur(np.repeat(fat,3,2),(0,0),7);c=np.where(fat>.5,c,n/np.maximum(d,1e-3))
        z=(max(1,round((r-l)*kk/k)),max(1,round((b-t)*kk/k)))
        rgba=np.dstack([cv2.resize(c.astype(np.float32),z,interpolation=cv2.INTER_AREA)[...,::-1],cv2.resize(a,z,interpolation=cv2.INTER_AREA)*255])
        Image.fromarray(np.clip(rgba+.5,0,255).astype(np.uint8),'RGBA').save(P+name+'-'+key+'.webp',quality=q,alpha_quality=92,exact=True,method=6)
        sheets[key]=[round(x0+l/k,2),round(y0+t/k,2),round((r-l)/k,2),round((b-t)/k,2)]
        g=np.array([60,170,90],np.float32);u=rgba[...,3:]/255;v=(rgba[...,:3]*u+g*(1-u))[...,::-1].astype(np.uint8);shown.append(cv2.resize(v,(max(1,round(v.shape[1]*400/v.shape[0])),400),interpolation=cv2.INTER_AREA))
    if only:
        g=json.load(open(B+'shape.json'))[name];g['sheets']=sheets=was[name]['sheets'];shape[name]=g;page(name,g)
        if only=='room':g['sheets']=anew(name,lit,fill,px,x0,y0,W,H)
        if only=='him':
            l,t,ww,hh=[round(v*k) for v in(sheets['him'][0]-x0,sheets['him'][1]-y0,*sheets['him'][2:])];him=np.zeros((H,W),np.uint8)
            him[t:t+hh,l:l+ww]=cv2.resize(np.asarray(Image.open(P+name+'-him.webp').convert('RGBA'))[...,3],(ww,hh),interpolation=cv2.INTER_LINEAR)
            seat=round((748-y0)*k);him[:seat]=fill(body)[:seat];sheet('him',lit,him,1.9,88)
        continue
    if any(cv2.imread(L+v[0]) is None for v in s.values() if isinstance(v,tuple) and isinstance(v[0],str)):sys.exit('The plates are gone, see above: page or him')
    room,bare,desk,wall=[get(n) for n in('room','bare','desk','wall')]
    # The lamp: brass and ink inside its outline, air between its two arms.
    warm=(bare[...,2]>bare[...,0]+14)|(bare.max(2)<46)
    a=fill(*arms);a[~warm]=0;a=cv2.morphologyEx(cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((2,2))),cv2.MORPH_CLOSE,np.ones((3,3)))
    lamp=np.maximum(a,fill(shade,foot))
    for q,r in ropes:cv2.polylines(lamp,[px(q)],False,255,round(r*1.1*k),cv2.LINE_AA,4)
    tube=np.maximum(fill(monitor),fill(cord));board=fill(keys)
    # He and his stool: what the bare room does not have.
    d=cv2.GaussianBlur(np.abs(room-bare).max(2),(0,0),1.2);m=(d>9).astype(np.uint8)*255
    yy,xx=np.mgrid[0:H,0:W];X=x0+xx/k;Y=y0+yy/k
    m[(X<455)|((X<520)&(Y<430))]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    n,lab,st,_=cv2.connectedComponentsWithStats(m);m=((lab>0)&(lab==1+np.argmax(st[1:,4]))).astype(np.uint8)*255
    # Holes that are really open are large: between arm and tail, under the stool.
    inv=255-m;n,lab,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if st[i,4]<2600*k*k/4 :m[lab==i]=255
    # Traced by hand down to the seat. The legs of the stool from the pictures.
    m[Y<748]=0;him=np.maximum(fill(body),np.clip((cv2.GaussianBlur(m,(0,0),1.3).astype(np.float32)-60)*1.5,0,255).astype(np.uint8))
    table=fill(*s['table'])
    masks={'lamp':lamp,'tube':tube,'board':board,'table':table,'him':him}
    # The plates take the light of the finished painting, spread softly from
    # where both can be seen.
    def match(plate,hidden,lo=.8,hi=1.12):
        free=(1-np.clip(cv2.dilate(hidden,np.ones((15,15))).astype(np.float32)/255,0,1))[...,None]
        s1=70*k/4;sm=lambda v:cv2.GaussianBlur(cv2.resize(v,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),s1)
        for sig in(1,):
            a=sm(room*free);b=sm(plate*free);c=sm(np.repeat(free,3,2))
            far=cv2.GaussianBlur(cv2.resize(free[...,0],(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),s1)[...,None]
            g=np.clip((a+1.5*c+.02)/(b+1.5*c+.02),lo,hi)
        return plate*cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)
    top=np.maximum.reduce([lamp,tube,board,him])
    wall2=match(wall,np.maximum(top,table))
    desk2=match(desk,top)
    # The painter gave the empty table other legs: those of the bare room stay.
    if name=='wide':
        low=np.clip((Y-(380+(X-600)*-.33+150))/14,0,1)[...,None]*(X>560)[...,None];desk2=desk2*(1-low)+bare*low
    bare2=match(bare,him,.7,1.4)
    # Now in the light of the landing, as bake.mjs drew it. What it shows is taken
    # as it is; what stood behind something gets the same light.
    def relight(plate,hidden):
        free=(1-cv2.dilate(hidden,np.ones((9,9))).astype(np.float32)/255)[...,None]
        sm=lambda v:cv2.GaussianBlur(cv2.resize(v,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),16)
        g=(sm(lit*free)+1.2*sm(np.repeat(free,3,2))+.01)/(sm(room*free)+1.2*sm(np.repeat(free,3,2))+.01)
        h=cv2.GaussianBlur(hidden,(0,0),2).astype(np.float32)[...,None]/255
        out=np.clip(plate*cv2.resize(np.clip(g,.3,1.9),(W,H),interpolation=cv2.INTER_LINEAR),0,255)
        m=np.clip(h*1.6,0,1);return lit*(1-m)+out*m
    wall3=relight(wall2,np.maximum(top,table));table3=relight(desk2,top);things=relight(bare2,him)
    sheet('table',table3,table,1.35,84);sheet('lamp',things,lamp,1.9,88);sheet('tube',things,tube,1.9,88);sheet('board',things,board,1.9,88);sheet('him',lit,him,1.9,88)
    full=lambda im,kk,key,q:Image.fromarray(cv2.resize(np.clip(im,0,255).astype(np.uint8),(round(w*kk),round(h*kk)),interpolation=cv2.INTER_AREA)[...,::-1]).save(P+name+'-'+key+'.webp',quality=q,method=6)
    full(wall3,.75,'wall',82);full(lit,.2,'light',80);sheets['wall']=[x0,y0,w,h]
    shown.append(cv2.resize(np.clip(wall3,0,255).astype(np.uint8),(round(w*400/h),400)))
    g=json.load(open(B+'shape.json'))[name];g['sheets']=sheets;shape[name]=g
    page(name,g)
keep(shape)
if len(sys.argv)>1 and not only:
    a,b=shown[:6],shown[6:];r=[np.hstack(a),np.hstack(b)];ww=max(q.shape[1] for q in r)
    cv2.imwrite(sys.argv[1],np.vstack([np.pad(q,((0,0),(0,ww-q.shape[1]),(0,0))) for q in r]))
