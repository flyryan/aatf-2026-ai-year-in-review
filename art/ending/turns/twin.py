"""python twin.py A B [layer ...]: which point of drawing B is which point of drawing A, for every layer the two share.
Starts from the landmarks in both points.json (and those in twins/A-B.json), then lets the picture itself pull the rest into place:
outline, lines and colours, coarse to fine, on a net that stays smooth. Writes twins/A-B.npz: per layer the net's corners in A and in B.
A drawing bent with it has the outline of the other one, so that from one picture to the next only the shape changes.
Needs the drawings, which lie outside the repository: LANDING_KEYS is their folder."""
import sys,os,json
here=os.path.dirname(os.path.abspath(__file__))
import numpy as np,cv2
import scipy.sparse as sp,scipy.sparse.linalg as sl
KEYS=os.environ.get('LANDING_KEYS',here+'/../../../working/ending/build/landing/keys')+'/'
USES={'curled':'','arm-far':'elbowR wristR knuckleR tipR pawR','leg-far':'kneeR','trunk':'neck shoulderL chest hipL hips','tail':' '.join('tail%d'%i for i in range(10)),'leg-near':'hipL kneeL ankleL footL','arm-near':'shoulderL elbowL wristL knuckleL tipL pawL',
 'ear-far':'earR','mane':'maneTip earL','mane-far':'maneFarTip earR','head':'nose eyeL eyeR earL chin','pupils':'eyeL eyeR','eye-opening':'eyeL eyeR','lids':'eyeL eyeR','muzzle':'nose chin','nose':'nose','quiff':'quiffTip crown','ear-near':'earL','scarf':'neck knot','end-lower':'knot endLower','end-side':'knot endSide','end-upper':'knot endUpper','knot':'knot'}
# 22.95 as it comes out of the profile: what lies beyond the bridge of the nose (far eye, its white patch, the far cheek) is a layer of
# its own, 'far', behind the head; 'head', 'lids' and 'pupils' keep the near side only. CUT is the edge of the bridge, from the forehead to the nose.
MOVE1=('k-tap','k-over','5.72','6.15','sit-page')
PROFILE='22.95p';EARLESS='23.40e';GOES='23.73p';BASE={PROFILE:'22.95',EARLESS:'23.40',GOES:'23.73'};NEAR=540
CUT=[(453,450),(450.5,457.5),(451,466),(454.5,478),(459,492),(461,505),(461.5,520),(463,540),(466,560),(469,580),(471.5,600),(473,620),(472.5,640),(467,654),(458,667.5),(447,675.5),(438,682)]
LIP=[(466,757),(470,763),(475,769),(482,775.5),(490,781),(498,785.5),(504,789.5)]     # below the nose: the mouth line, and beyond it the far lip ('lip')
# 23.73 on its way into the profile: the same cut on the other side of the bridge, along the outer edge of its dark line, from under the quiff to the nose.
CUT2=[(1290,300),(1308,320),(1327,338),(1339,350),(1350,365),(1357,382),(1363,400),(1367,418),(1370,436),(1370.5,455),(1372,475),(1375.5,492),(1381,506),(1390,518),(1402,526),(1415,532),(1430,537),(1445,541),(1460,547)]
def beyond(more=0,k=None):
    p=np.vstack([CUT2,[(1475,556),(1520,556),(1520,290)]]) if k==GOES else np.vstack([CUT,[(430,700),(432,725),(446,745)],LIP,[(506,800),(370,800),(370,430),(444,430)]]);m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4);return (cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*more+1,)*2)) if more else m).astype(np.float32)/255
NOSELESS=[(676,554),(668,564),(655,585),(655,605),(663,630),(600,640),(600,540)]        # the press drawing's nose, left out when the two heads are matched
WARTS={('k-over','arm-near'):[(682,943),(713,943),(699,964),(682,966)],('k-tap','head'):[(576,664),(589,669),(589,677),(576,674)],**{('k-over',n):[(594,703),(602,705),(610,709),(610,716),(594,714)] for n in('head','muzzle')}}
CHINS={'sit-page':[(769,760),(776,767),(783,774)],'k-over':[(765,752),(775,760),(783,769),(787,777)]}
SEAMS={('press','head'):[([(793,481.8),(800,481.5),(806.6,484),(811.6,494),(814,508),(814.8,524),(813.2,540),(809,551),(805,557)],3)],('sit-page','head'):[([(789,772),(812,762),(838,747),(850,742)],5),([(858,735),(885,724),(922,711)],8)],('k-over','head'):[([(791,770),(824,755),(851,741)],5),([(851,741),(880,727),(945,705),(960,702)],6)],
 ('sit-page','trunk'):[([(866,808),(890,797),(910,786),(945,770),(982,759)],12),([(964,770),(968,825),(976,850),(983,907)],8),([(873,817),(884,803)],6)],
 ('5.72','trunk'):[([(886,771),(899,758),(908,752)],13),([(917,756),(945,770),(955,773)],5),([(914,820),(914,846)],5),([(902,900),(910,893),(911,880)],9),([(848,862),(858,880),(870,908),(881,928)],7)],
 ('k-over','trunk'):[([(888,798),(910,787),(975,760)],10),([(968,775),(968,815),(976,850),(981,900)],7),([(778,877),(806,850),(815,841)],12),([(873,817),(884,803)],6)],
 ('24.36','arm-far'):[([(1454,807),(1457,811)],3),([(1462,816),(1469,821.5),(1477,825.5)],4),([(1504,825),(1505,826)],3),([(1523,823),(1524,824)],3)]}
SHADE=[(1441,801),(1447.5,813),(1457,823.5),(1469,829.5),(1484,830.5),(1500,832),(1512,832),(1523,828.5),(1537,822),(1552,819),(1551,815),(1535,818.5),(1526,824.5),(1515,829.5),(1504,828.5),(1492,825),(1480,826.5),(1470,822.5),(1461,816),(1453,807),(1449.5,800)]      # on 24.36's forearm: the shadow of the other paw, which leaves
TOPS={'5.72':[(0,-99),(759,-99),(760,790),(800,852),(2047,852)],'k-over':[(0,-99),(799,-99),(800,766),(840,836),(2047,836)],'sit-page':[(0,-99),(799,-99),(800,770),(840,840),(2047,840)],'6.15':[(0,-99),(809,-99),(810,770),(850,835),(2047,835)]}
# On the hanging paw of 21.30 the two back fingers show beside the first one, on its left. This is their part of the painting, cut along the first finger's line.
BACKS=[(526,790),(517.5,803.7),(505,815),(495,822.5),(486,834),(478.7,845),(471,860),(466,870),(466,884),(450,895),(430,880),(436,845),(465,795),(500,762),(530,742),(560,728),(586,722),(585,738.3),(568,743.7),(554,751.5),(543,762.5),(534,776)]      # its last part rounds the knuckle: the back of the paw runs into the finger in one curve
def backs(more=-3):
    """more: how far the part reaches over the line, in pixels."""
    m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.round(np.array(BACKS)*16).astype(np.int32)],255,cv2.LINE_AA,4);k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*abs(more)+1,)*2);return (cv2.dilate if more>0 else cv2.erode)(m,k).astype(np.float32)/255
PAWS=('flat','lifted','loose','flip','hook')                      # the press arm with another paw
NECK={'22.95':838,'23.22':838}
# In the turn's other drawings the stump ends under the scarf's upper edge: from there on the trunk's own neck shows. What lies above JAW stays.
JAW={'23.40':[(0,748),(862,752),(905,768),(950,776),(1000,777),(1040,776),(1085,772),(1110,768),(1135,758),(1170,744),(2047,744)],'23.58':[(0,722),(930,722),(1000,740),(1090,765),(1200,745),(1240,730),(1270,700),(2047,700)],'23.73':[(0,690),(900,690),(985,716),(1040,730),(1150,745),(2047,745)]}
SIDE={'23.40':[(0,1062),(740,1062),(775,1070),(810,1090),(2047,1090)]}         # (y, x): right of this the trunk under the scarf is shoulder, no neck
# 23.40e: 23.40 for its way to 23.58. The ear that goes away behind the skull is no part of the head there; SKULL is the skull's line under it.
SKULL=[(1080,259),(1110,268),(1138,281),(1168,303),(1194,333),(1212,366),(1222,402)]
# Move 1 (5.08 to 7.0): k-tap is only a head, on k-over's body; 6.15 only the near arm and the tail, on sit-page's. 5.72's head is k-over's, turned.
BODY={'k-tap':'k-over','6.15':'sit-page'};SHIFT={('6.15','tail'):(300.,0.)};HEADS=('ear-far','mane','head','pupils','muzzle','quiff','ear-near','eye-opening','lids')
def info(k):
    J=json.load(open(folder(k)+'points.json'))
    if k in BODY:B=json.load(open(folder(BODY[k])+'points.json'));B['points'].update(J['points']);J=dict(J,points=B['points'],order=B['order'])
    return J
def rigid(k):
    """How k-over's head lies in drawing k: turned and moved, nothing else."""
    a,b=[json.load(open(folder(x)+'points.json'))['points'] for x in('k-over',k)];N=['nose','eyeL','earL','earR','crown','chin','neck','quiffTip','maneTip'];a,b=[np.array([x[n] for n in N],float)@[1,1j] for x in(a,b)];u,v=a.mean(),b.mean();m=((a-u).conj()*(b-v)).sum();m/=abs(m);d=v-u*m;return np.float32([[m.real,-m.imag,d.real],[m.imag,m.real,d.imag]])
def folder(k):
    k=BASE.get(k,k);return KEYS+(k+'/' if k not in('press',*PAWS) else 'press/split/')
def points(k):
    p=info(k)['points']
    if k in('loose','flip','hook'):q=json.load(open(KEYS+'press/paws-flip.json'))[k];p.update(knuckleR=q['knuckleR'],tipR=q['tip'])
    elif k in PAWS:q=json.load(open(KEYS+'press/points.json'))['paws'][k];p.update(knuckleR=q['knuckleR'],tipR=q['tip'])
    return p
NOSES=json.load(open(here+'/twins/noses.json'))
def nose(k):
    m=np.zeros((800,800),np.uint8);p=np.array(NOSES[k],float);o=p.min(0)-20;cv2.fillPoly(m,[np.round((p-o)*4).astype(np.int32)],255);z=np.zeros((2048,2048),np.float32);w=cv2.resize(m,(200,200),interpolation=cv2.INTER_AREA).astype(np.float32)/255;x,y=np.round(o).astype(int);z[y:y+200,x:x+200]=w;return z
def read(k,n,light='night'):
    """A layer. The nose is one of its own: it stands in front of the far cheek, so what it hides is filled in under it."""
    if k==EARLESS:
        x=read(BASE[k],n,light)
        if n=='head':x=x.copy();y=np.arange(2048,dtype=np.float32)[:,None];x[...,3]*=1-np.clip((y-np.interp(np.arange(2048),*np.array(JAW['23.40'],float).T)[None])/5,0,1)*np.clip(np.maximum((np.arange(2048)[None]-1008)/14,(884-np.arange(2048)[None])/8),0,1)      # its outline is the trunk's, one line and no second one
        if n=='head':
            c=np.array(SKULL,float);u=np.linspace(0,len(c)-1,80);c=np.stack([np.interp(u,range(len(c)),c[:,i]) for i in(0,1)],1);g=np.exp(-.5*(np.arange(-15,16)/5)**2);g/=g.sum();q=np.pad(c,((15,15),(0,0)),mode='reflect',reflect_type='odd');c=np.stack([np.convolve(q[:,i],g,'valid') for i in(0,1)],1)
            m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.round(np.vstack([c,[(1330,402),(1330,150),(1130,150),(1100,240)]])*16).astype(np.int32)],255,cv2.LINE_AA,4);l=np.zeros_like(m);cv2.polylines(l,[np.round((c+np.array([-3.5,2.5]))*16).astype(np.int32)],False,255,9,cv2.LINE_AA,4);l=l[...,None]/np.float32(255);x=x.copy();r=(load('23.40','ear-near')[...,3]>.02)&(x[...,:3].mean(2)<.075)&(np.arange(2048)[None]<1235);r=cv2.dilate(r.astype(np.uint8),np.ones((5,5)))[...,None];w=((x[...,3]>.9)&(x[...,:3].mean(2)>.085)&(x[...,:3].mean(2)<.24))[...,None].astype(np.float32);z=cv2.GaussianBlur(x[...,:3]*w,(0,0),9)/np.maximum(cv2.GaussianBlur(w,(0,0),9)[...,None],1e-5);x[...,:3]=np.where(r>0,z,x[...,:3]);x[...,:3]=x[...,:3]*(1-l)+l*np.float32([.02,.014,.012]);x[...,3]*=1-m/np.float32(255)
        return x
    if k==GOES:
        b=BASE[k]
        if n=='lip':return None
        x=read(b,'head' if n=='far' else n,light)
        if n=='far':
            x=x.copy();x[...,:3]*=x[...,3:];o=read(b,'eye-opening')[...,3:]
            for m,c in((read(b,'muzzle'),x[...,3:].copy()),(read(b,'pupils'),o)):q=m[...,3:]*c;x[...,:3]=x[...,:3]*(1-q)+m[...,:3]*q
            x[...,:3]/=np.maximum(x[...,3:],1e-6);x[...,3]*=beyond(7,k)
        elif n in('head','muzzle'):x=x.copy();x[...,3]*=1-beyond(0,k)
        elif n in('lids','pupils','eye-opening'):x=x.copy();x[:,1330:]=0
        return x
    if k in BASE:
        b=BASE[k]
        if n in('far','lip'):
            x=read(b,'head').copy();x[...,:3]*=x[...,3:];o=read(b,'eye-opening')[...,3:]
            for m,c in((read(b,'muzzle'),x[...,3:].copy()),(read(b,'pupils'),o)):q=m[...,3:]*c;x[...,:3]=x[...,:3]*(1-q)+m[...,:3]*q
            x[...,:3]/=np.maximum(x[...,3:],1e-6);x[...,3]*=beyond(7);y=np.arange(2048);x[...,3]*=((y<722) if n=='far' else np.clip((y-742)/3,0,1))[:,None];return x
        x=read(b,n,light)
        if n in('head','muzzle'):x=x.copy();x[...,3]*=1-beyond()
        if n in('lids','pupils','eye-opening'):x=x.copy();x[:,:NEAR]=0
        return x
    if n=='nose' and k in MOVE1:return None
    x=load(k,'muzzle' if n=='nose' else n,light)
    if x is None or k not in NOSES:return x
    if n=='nose':x[...,3]*=nose(k);return x
    if n in('head','muzzle'):
        m=(cv2.dilate(nose(k),np.ones((5,5)))>.01).astype(np.uint8);ys,xs=np.nonzero(m);a,b,c,d=xs.min()-40,ys.min()-40,xs.max()+40,ys.max()+40;q=(x[b:d,a:c,:3]*255).clip(0,255).astype(np.uint8);hole=m[b:d,a:c]|(x[b:d,a:c,3]<.5).astype(np.uint8);fill=cv2.GaussianBlur(cv2.inpaint(q,hole,5,cv2.INPAINT_TELEA),(0,0),3).astype(np.float32)/255;w=cv2.GaussianBlur(m[b:d,a:c].astype(np.float32),(0,0),1)[...,None]*(m[b:d,a:c,None]>0);x[b:d,a:c,:3]=x[b:d,a:c,:3]*(1-w)+fill*w
    return x
def load(k,n,light='night'):
    """One layer as painted. Drawings of the press exist by the lamp too, on the same lines."""
    if k=='5.72' and n in HEADS:
        x=load('k-over',n);x[...,:3]*=x[...,3:];x=cv2.warpAffine(x,rigid(k),(2048,2048),flags=cv2.INTER_CUBIC).clip(0,1);x[...,:3]/=np.maximum(x[...,3:],1e-6)
        if n=='mane':x[...,3]*=np.clip((784-np.arange(2048,dtype=np.float32)[:,None])/8,0,1)      # its last lock ends under the knot
        return x
    if k in BODY and not os.path.exists(folder(k)+n+'.png'):return load(BODY[k],n)
    get=lambda f:cv2.imread(f,cv2.IMREAD_UNCHANGED);z='' if light=='lamp' else '-night'
    if k=='21.30' and n in('front','curled'):x=load(k,'arm-far',light);x[...,3]*=backs(3) if n=='curled' else 1-backs(-3);return x
    if k in PAWS:
        if n=='whole':a,b=load(k,'tip',light),load(k,'arm-far',light);q=b[...,3:]+a[...,3:]*(1-b[...,3:]);return np.dstack([(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(q,1e-6),q])      # the hooked finger with its last joint
        if n in('curled','tip'):
            x=get(KEYS+'press/paw-'+k+'-'+n+z+'.png');return None if x is None else x.astype(np.float32)/255      # the two other fingers, below the first one
        if n!='arm-far':return None
        a,b=[get(KEYS+'press/'+f+z+'.png').astype(np.float32)/255 for f in('arm','paw-'+k)];x=a.copy();q=b[...,3:]+a[...,3:]*(1-b[...,3:]);x[...,:3]=(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(q,1e-6);x[...,3:]=q
        if k=='flat':m=np.zeros(x.shape[:2],np.uint8);cv2.fillPoly(m,[(np.array([(438,676.5),(452,675.5),(457.5,675.5),(466,683),(460,695),(438,695)])*16).astype(np.int32)],255,cv2.LINE_AA,4);x[...,3]*=1-m/np.float32(255)      # a splinter under the wrist where arm and paw meet
        return x
    if k=='24.36' and n=='scarf':       # the pointed front and the band over it are one scarf; 'scarf-band' is the band alone
        a,b=[get(folder(k)+f+'.png').astype(np.float32)/255 for f in('scarf-tip','scarf')];q=b[...,3:]+a[...,3:]*(1-b[...,3:]);return np.dstack([(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(q,1e-6),q])
    f=folder(k)+('scarf' if n=='scarf-band' else n)+(z if k=='21.30' else '')+'.png'
    if n=='scarf-band' and k!='24.36':return None
    if light=='lamp' and k=='press':f=f.replace('/split/','/split-lamp/')
    x=get(f)
    if x is None:return None
    x=x.astype(np.float32)/255
    for l,r in SEAMS.get((k,n),()):                              # a cut between two layers left a dotted line in the painting: the colour beside it goes over it
        l=np.array(l,float);x0,y0=(l.min(0)-24).astype(int);x1,y1=(l.max(0)+24).astype(int);m=np.zeros((y1-y0,x1-x0),np.uint8);cv2.polylines(m,[np.round((l-[x0,y0])*16).astype(np.int32)],False,1,r,cv2.LINE_8,4)
        q=x[y0:y1,x0:x1];m[q[...,3]<.6]=0;c=cv2.inpaint((q[...,:3]*255).round().clip(0,255).astype(np.uint8),m,4,cv2.INPAINT_TELEA).astype(np.float32)/255;q[...,:3]=np.where(m[...,None]>0,c,q[...,:3])
    if (k,n) in WARTS:m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.int32(WARTS[k,n])],1);x[m>0,3]=0      # specks beside the outline
    if n=='head' and k in CHINS:                              # and white dots in the line under his chin
        m=np.zeros((2048,2048),np.uint8);cv2.polylines(m,[np.int32(CHINS[k])*16],False,255,5,cv2.LINE_AA,4);m=m[...,None]/np.float32(255);x[...,:3]=x[...,:3]*(1-m)+np.float32([.04,.03,.09])*m
    if n=='muzzle' and k=='press':x[...,3]*=cv2.erode(load(k,'head')[...,3],np.ones((3,3)))   # the far arm's outline was left in it
    if n=='arm-near' and k in TOPS:                             # the arm's upper end lies under the scarf; when he leans it must not come out as a line on his shoulder
        y=np.arange(2048,dtype=np.float32);x[...,3]*=np.clip((y[:,None]-np.interp(y,*np.array(TOPS[k],float).T)[None])/16,0,1)
    if n=='arm-far' and k=='24.36':
        m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.round(np.float64(SHADE)*16).astype(np.int32)],255,cv2.LINE_AA,4);x[...,:3]*=1+cv2.GaussianBlur(m,(0,0),.7)[...,None]/np.float32(255)*np.float32([.27,.48,.52])
    if n=='trunk' and k=='5.72':                                # what the scarf's edge left on the shoulder
        m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.int32([(734,872),(748,892),(836,806),(822,786)])],1);w=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)[...,None];c=cv2.inpaint((x[700:960,680:920,:3]*255).astype(np.uint8),m[700:960,680:920],5,cv2.INPAINT_TELEA);c=cv2.GaussianBlur(c,(0,0),4).astype(np.float32)/255;x[700:960,680:920,:3]=x[700:960,680:920,:3]*(1-w[700:960,680:920])+c*w[700:960,680:920]
    if n in('head','muzzle') and k=='24.36':                      # nor below the scarf's band, over the arm: cut along the middle of the band
        c,d=np.arange(2048,dtype=np.float32),np.arange(2048,dtype=np.float32)[:,None];x[...,3]*=np.clip((np.interp(c,[1000,1045,1150,1250,1330,1420],[652,670,705,747,780,795])[None]-d)/6,0,1)
    if n=='head' and k in NECK:                                 # the neck's stump must not look out beside the scarf when it moves
        y=np.arange(2048,dtype=np.float32)[:,None];x[...,3]*=np.clip((NECK[k]-y)/8,0,1)
    if k=='23.40' and n in('mane','mane-far'):x[504 if n=='mane' else 566:]=0           # its lowest tip lies behind the cheek and must not come out beside it
    if n=='head' and k=='23.40':
        # the jaw's line on the right was half hidden by the scarf: one stroke, running out towards the chin, and nothing below it
        c=np.array([(1076,771),(1088,767.5),(1105,761),(1125,752.5),(1150,743),(1168,735.5),(1186,726.5)]);w=np.array([.4,1.,3.,4.3,4.6,4.6,4.6]);u=np.linspace(0,6,97);q=np.stack([np.interp(u,range(7),c[:,i]) for i in(0,1)],1);w=np.interp(u,range(7),w);d=np.gradient(q,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];d=np.stack([-d[:,1],d[:,0]],1);draw=lambda p:(lambda m:(cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4),m)[1])(np.zeros((2048,2048),np.uint8))[...,None]/np.float32(255)
        l=draw(np.vstack([q-d*w[:,None],(q+d*w[:,None])[::-1]]));o=draw(np.vstack([q+d*w[:,None],[(1186,800),(1076,800)]]))[...,0];x[...,:3]=x[...,:3]*(1-l)+l*np.float32([.02,.014,.012]);x[...,3]=np.maximum(x[...,3]*(1-o),l[...,0])
    if k=='24.36' and n=='trunk':
        # his neck goes on upwards behind the head: while the head still leads, there would be a gap over the scarf
        m=np.zeros((2048,2048),np.uint8);l=m.copy();cv2.fillPoly(m,[np.round(np.float64([(1011,712),(1018,694),(1037,648),(1048,618),(1190,618),(1190,712)])*16).astype(np.int32)],255,cv2.LINE_AA,4);cv2.polylines(l,[np.round(np.float64([(1008,712),(1017,694),(1036,648),(1047,618)])*16).astype(np.int32)],False,255,8,cv2.LINE_AA,4);m,l=[v[...,None]/np.float32(255) for v in(m,l)]
        c=x[716,:,:3].copy();c[:1040]=c[1040];c=cv2.GaussianBlur(c[None],(0,0),9)[0][None];a=x[...,3:].copy();new=c*(1-l)+np.float32([.02,.014,.012])*l;w=np.maximum(m,l);q=a+w*(1-a);x[...,:3]=(x[...,:3]*a+new*w*(1-a))/np.maximum(q,1e-6);x[...,3:]=q
    if k=='24.36' and n=='mane-far':
        # its lowest lock runs out to a point: below it, behind the knot, there was only a stump
        c=np.array([(1012,600),(1019,622),(1027,640),(1040,658),(1058,676)],float);u=np.linspace(0,4,60);c=np.stack([np.interp(u,range(5),c[:,i]) for i in(0,1)],1);g=np.exp(-.5*(np.arange(-15,16)/6)**2);g/=g.sum();q=np.pad(c,((15,15),(0,0)),mode='reflect',reflect_type='odd');c=np.stack([np.convolve(q[:,i],g,'valid') for i in(0,1)],1)
        m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.round(np.vstack([c,[(1100,676),(1100,300),(700,300),(700,600)]])*16).astype(np.int32)],255,cv2.LINE_AA,4);l=np.zeros_like(m);cv2.polylines(l,[np.round((c[18:]+[1.5,-1.5])*16).astype(np.int32)],False,255,7,cv2.LINE_AA,4);m,l=[v[...,None]/np.float32(255) for v in(m,l)]
        r=x[600:676,1015:1080];dark=((r[...,:3].mean(2)<.28)&(np.arange(600,676)[:,None]>624)).astype(np.uint8);dark=cv2.dilate(dark,np.ones((5,5)));z=cv2.inpaint((r[...,:3]*255).clip(0,255).astype(np.uint8),dark,4,cv2.INPAINT_TELEA).astype(np.float32)/255;r[...,:3]=np.where(dark[...,None]>0,z,r[...,:3])
        x[...,3:]=np.maximum(x[...,3:]*m,l*(x[...,3:]>.02));x[...,:3]=x[...,:3]*(1-l)+np.float32([.02,.014,.012])*l
    if k=='24.36' and n=='head':y,X=np.mgrid[0:2048,0:2048].astype(np.float32);x[...,3]*=1-np.clip((y-651)/3,0,1)*np.clip((1062+(y-651)*1.15-X)/4+1,0,1)      # the stump's square corner under the scarf
    if n=='head' and k in JAW:
        # under the scarf the stump goes on with the trunk's own neck, clean, and ends 45 px further down
        c=cv2.GaussianBlur(cv2.dilate((load(k,'scarf')[...,3]>.05).astype(np.float32),np.ones((9,9))),(0,0),1.6);y=np.arange(2048,dtype=np.float32)[:,None];c=c*np.clip((y-np.interp(np.arange(2048),*np.array(JAW[k],float).T)[None])/5,0,1).astype(np.float32)
        T=load(k,'trunk');o=((c<.5)&(x[...,3]>.5)).astype(np.uint8);d=cv2.distanceTransform(1-o,cv2.DIST_L2,5);a=x[...,3]*(1-c)+T[...,3]*c*np.clip((45-d)/8,0,1)*(np.clip((np.interp(np.arange(2048),*np.array(SIDE[k],float).T)[:,None]-np.arange(2048)[None])/2,0,1) if k in SIDE else 1);x[...,:3]=(x[...,:3]*(x[...,3]*(1-c))[...,None]+T[...,:3]*(T[...,3]*c)[...,None])/np.maximum(x[...,3]*(1-c)+T[...,3]*c,1e-6)[...,None];x[...,3]=a
    return x
def box(a,m=0):ys,xs=np.nonzero(a>.02);return xs.min()-m,ys.min()-m,xs.max()+m,ys.max()+m
def similar(P,Q,V):
    """Moving least squares, turned and scaled but not sheared: where the points V go when P go to Q."""
    P,Q,V=[np.asarray(x,float) for x in(P,Q,V)]
    if len(P)==1:return V+Q[0]-P[0]
    W=1/(((V[:,None]-P)**2).sum(-1)+100);W/=W.sum(1,keepdims=True);p=W@P;q=W@Q;a=P[None]-p[:,None];b=Q[None]-q[:,None];mu=(W*(a**2).sum(-1)).sum(1)+1e-6
    c=(W*(a*b).sum(-1)).sum(1)/mu;s=(W*(a[...,0]*b[...,1]-a[...,1]*b[...,0])).sum(1)/mu;v=V-p;return q+np.stack([c*v[:,0]-s*v[:,1],s*v[:,0]+c*v[:,1]],1)
def feat(x,much,paint=1.):
    """What is compared: the outline and the painted colours."""
    a=x[...,3];c=cv2.cvtColor(x[...,:3],cv2.COLOR_BGR2LAB)/100;c=c*a[...,None]+(1-a[...,None])*np.float32([.5,0,0]);return np.dstack([a*much,c[...,0]*paint,c[...,1]*1.5*paint,c[...,2]*1.5*paint]).astype(np.float32)
def net(b,h):
    xs=np.arange(b[0],b[2]+h,h);ys=np.arange(b[1],b[3]+h,h);return xs,ys
def pull(A,B,xs,ys,D,h,s,lam,marks,rounds,outline,paint=1.):
    """Gauss-Newton on the net's displacements D (ny,nx,2) at picture scale s."""
    ny,nx=len(ys),len(xs);x0,y0=xs[0],ys[0];W,H=xs[-1]-x0,ys[-1]-y0
    gx,gy=np.meshgrid(np.arange(s/2,W,s),np.arange(s/2,H,s));px,py=gx+x0,gy+y0;sig=.6*s
    fa=cv2.GaussianBlur(feat(A,outline,paint),(0,0),sig);fb=cv2.GaussianBlur(feat(B,outline,paint),(0,0),sig);ga=cv2.remap(fa,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);bx=cv2.Sobel(fb,cv2.CV_32F,1,0,ksize=3)/8;by=cv2.Sobel(fb,cv2.CV_32F,0,1,ksize=3)/8
    u,v=gx/h,gy/h;i=np.clip(u.astype(int),0,nx-2);j=np.clip(v.astype(int),0,ny-2);u=u-i;v=v-j;n=gx.size;wt=np.stack([(1-u)*(1-v),u*(1-v),(1-u)*v,u*v],-1).reshape(n,4);ix=np.stack([j*nx+i,j*nx+i+1,(j+1)*nx+i,(j+1)*nx+i+1],-1).reshape(n,4);N=sp.csr_matrix((wt.ravel(),(np.repeat(np.arange(n),4),ix.ravel())),(n,nx*ny))
    R=[]
    def second(ny,nx):
        I=np.arange(nx*ny).reshape(ny,nx);T=[]
        for a,b,c in((I[:,:-2],I[:,1:-1],I[:,2:]),(I[:-2],I[1:-1],I[2:])):
            m=a.size;T.append(sp.csr_matrix((np.tile([1.,-2.,1.],(m,1)).ravel(),(np.repeat(np.arange(m),3),np.stack([a.ravel(),b.ravel(),c.ravel()],1).ravel())),(m,nx*ny)))
        a,b,c,d=I[:-1,:-1],I[:-1,1:],I[1:,:-1],I[1:,1:];m=a.size;T.append(sp.csr_matrix((np.tile([1.,-1.,-1.,1.],(m,1)).ravel()*1.4,(np.repeat(np.arange(m),4),np.stack([a.ravel(),b.ravel(),c.ravel(),d.ravel()],1).ravel())),(m,nx*ny)))
        return sp.vstack(T)
    S=second(ny,nx);S2=(S.T@S)*lam*(s*s)/(h*h)*n/(nx*ny)
    if len(marks):
        P,Q,k=marks;mu,mv=(P[:,0]-x0)/h,(P[:,1]-y0)/h;ok=(mu>=0)&(mv>=0)&(mu<nx-1)&(mv<ny-1);P,Q,k,mu,mv=P[ok],Q[ok],k[ok],mu[ok],mv[ok];mi,mj=mu.astype(int),mv.astype(int);mu-=mi;mv-=mj;m=len(P)
        M=sp.csr_matrix((np.stack([(1-mu)*(1-mv),mu*(1-mv),(1-mu)*mv,mu*mv],1).ravel(),(np.repeat(np.arange(m),4),np.stack([mj*nx+mi,mj*nx+mi+1,(mj+1)*nx+mi,(mj+1)*nx+mi+1],1).ravel())),(m,nx*ny)) if m else None
    else:M=None
    d=D.reshape(-1,2).copy()
    for r in range(rounds):
        q=N@d;mx,my=(px.ravel()+q[:,0]).reshape(gx.shape).astype(np.float32),(py.ravel()+q[:,1]).reshape(gx.shape).astype(np.float32);g=lambda f:cv2.remap(f,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(n,-1)
        e=g(fb)-ga.reshape(n,-1);ex,ey=g(bx),g(by);w=1/np.sqrt(e*e+.0025);see=np.maximum(ga.reshape(n,-1)[:,:1],g(fb)[:,:1])/outline;w=w*(.02+see)
        a11,a12,a22=(w*ex*ex).sum(1),(w*ex*ey).sum(1),(w*ey*ey).sum(1);b1,b2=(w*ex*e).sum(1),(w*ey*e).sum(1);lm=1e-4
        X=N.T@sp.diags(a11+lm)@N+S2;Y=N.T@sp.diags(a22+lm)@N+S2;Z=N.T@sp.diags(a12)@N;rx=-(N.T@b1)-S2@d[:,0];ry=-(N.T@b2)-S2@d[:,1]
        if M is not None:
            K=sp.diags(k*n/(nx*ny)*.02);t=Q-P-M@d;X=X+M.T@K@M;Y=Y+M.T@K@M;rx=rx+M.T@(K@t[:,0]);ry=ry+M.T@(K@t[:,1])
        z=sl.spsolve(sp.bmat([[X,Z],[Z,Y]],format='csc'),np.r_[rx,ry]);z=z.reshape(2,-1).T;top=np.abs(z).max();z*=min(1,3*s/max(top,1e-9));d=d+z
        if top<.02*s:break
    return d.reshape(ny,nx,2)
def through(xs,ys,D,h,size=2048):
    """The displacement at every pixel of the square."""
    X,Y=np.meshgrid(np.arange(size,dtype=np.float32),np.arange(size,dtype=np.float32));return cv2.remap(D.astype(np.float32),((X-xs[0])/h).astype(np.float32),((Y-ys[0])/h).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),X,Y
def walk(A,B,L,step=22):
    """Where a part shows its other side in the later drawing, no line of the one is a line of the other: there the outlines are walked in the
    same direction from mark to mark (L, once round), and what lies equally far along belongs together."""
    R=[]
    for x,i in((A,0),(B,1)):
        c=max(cv2.findContours((x[...,3]>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float);k=np.array([((c-m[i])**2).sum(1).argmin() for m in L]);N=len(c);far=max(np.sqrt(((c-m[i])**2).sum(1).min()) for m in L)
        if ((np.roll(k,-1)-k)%N).sum()>N*1.5:c=c[::-1];k=N-1-k
        if ((np.roll(k,-1)-k)%N).sum()!=N:print('   the marks of drawing',i+1,'do not go once round')
        R.append((c,k,N,far))
    print('   marks lie at most %.0f and %.0f px beside the outline'%(R[0][3],R[1][3]));P=[]
    for i in range(len(L)):
        g=[(k[(i+1)%len(L)]-k[i])%N for c,k,N,_ in R];m=max(1,int(round(max(g)/step)))
        for u in np.arange(m)/m:P.append([c[int(round(k[i]+u*h))%N] for (c,k,N,_),h in zip(R,g)])
    return P
def unfold(p,q,seen,least=.06):
    """No cell of a net may lie on its back: along every row and column the corners keep their order and at least a little distance. What
    turns away is pressed together evenly, as it is on a round body. seen says which corners carry paint."""
    h=p[0,1,0]-p[0,0,0];w0=np.where(seen,1.,.03);q=q.copy()
    def line(v,w):
        g=np.arange(len(v))*least*h;B=[]
        for x,m in zip(v-g,w):
            B.append([x,m,1])
            while len(B)>1 and B[-2][0]>B[-1][0]:b=B.pop();a=B[-1];a[0]=(a[0]*a[1]+b[0]*b[1])/(a[1]+b[1]);a[1]+=b[1];a[2]+=b[2]
        return np.concatenate([np.full(n,x) for x,m,n in B])+g
    for r in range(4):
        o=q.copy()
        for i in range(q.shape[0]):q[i,:,0]=line(q[i,:,0],w0[i])
        for j in range(q.shape[1]):q[:,j,1]=line(q[:,j,1],w0[:,j])
        if r<3:
            m=(np.abs(q-o).max(2)>.05*h).astype(np.float32);m=cv2.GaussianBlur(cv2.dilate(m,np.ones((3,3))),(0,0),1.)[...,None];d=q-p;q=p+d*(1-m)+cv2.GaussianBlur(d,(0,0),1.2)*m
    c=lambda u,v:u[...,0]*v[...,1]-u[...,1]*v[...,0]
    for r in range(60):                                       # cells that are sheared over keep giving way to their neighbours
        bad=np.minimum(c(q[:-1,1:]-q[:-1,:-1],q[1:,:-1]-q[:-1,:-1]),c(q[1:,1:]-q[1:,:-1],q[1:,1:]-q[:-1,1:]))/h/h<least*least*.9
        if not (bad&seen[:-1,:-1]).any():break
        m=np.zeros(q.shape[:2],np.float32)
        for i,j in((0,0),(0,1),(1,0),(1,1)):m[i:i+bad.shape[0],j:j+bad.shape[1]]=np.maximum(m[i:i+bad.shape[0],j:j+bad.shape[1]],bad)
        m=np.clip(cv2.GaussianBlur(cv2.dilate(m,np.ones((3,3))),(0,0),.8),0,1)[...,None];d=q-p;q=p+d*(1-m)+cv2.GaussianBlur(d,(0,0),1.)*m
    return q
def turned(p,q,seen,least=.003):
    """How many cells with paint are folded over or nearly."""
    h=p[0,1,0]-p[0,0,0];c=lambda u,v:u[...,0]*v[...,1]-u[...,1]*v[...,0];a=c(q[:-1,1:]-q[:-1,:-1],q[1:,:-1]-q[:-1,:-1])/h/h;b=c(q[1:,1:]-q[1:,:-1],q[1:,1:]-q[:-1,1:])/h/h;return int(((np.minimum(a,b)<least)&seen[:-1,:-1]).sum()),int(seen.sum())
def twin(ka,kb,n,PA,PB,own,fine=24,lam=.02):
    whole=lambda k:read(k,'front' if k=='21.30' and kb in PAWS and n=='arm-far' else 'whole' if k=='hook' and n=='arm-far' else n)      # first finger to first finger: the two others are layers of their own
    A,B=whole(ka),whole(kb)
    if A is None or B is None:return None
    if kb in BASE and n=='head':m=np.zeros((2048,2048),np.uint8);cv2.fillPoly(m,[np.array(NOSELESS,np.int32)],255,cv2.LINE_AA);A=A.copy();A[...,3]*=1-m/np.float32(255)
    b=list(box(A[...,3],36));bb=box(B[...,3],14);more=own.get(n,[])+(walk(A,B,own[n+' walk']) if n+' walk' in own else []);names=[k for k in USES[n].split() if PA.get(k) and PB.get(k) and not more];P=[PA[k] for k in names];Q=[PB[k] for k in names]
    P=np.array(P+[m[0] for m in more],float);Q=np.array(Q+[m[1] for m in more],float);k=np.array([1. if not more else 0.]*len(names)+[20.]*len(more));small=max(b[2]-b[0],b[3]-b[1])<330
    h=48
    for _ in range(14):                                       # the net has to reach round everything B shows as well
        e=np.array([[b[0],y] for y in np.linspace(b[1],b[3],9)]+[[b[2],y] for y in np.linspace(b[1],b[3],9)]+[[x,b[1]] for x in np.linspace(b[0],b[2],9)]+[[x,b[3]] for x in np.linspace(b[0],b[2],9)]);g=similar(P,Q,e);l,r,t,d=g[:9,0].max()>bb[0],g[9:18,0].min()<bb[2],g[18:27,1].max()>bb[1],g[27:,1].min()<bb[3]
        if not(l or r or t or d):break
        b=[b[0]-24*l,b[1]-24*t,b[2]+24*r,b[3]+24*d]
    xs,ys=net(b,h);V=np.stack(np.meshgrid(xs,ys),-1).reshape(-1,2);D=(similar(P,Q,V)-V).reshape(len(ys),len(xs),2)
    steps=((16,48,8),(8,48,4),(4,24,1),(2,24,1)) if not small else ((8,24,4),(4,24,1),(2,24,1))
    if n in('head','arm-far','arm-near','quiff','trunk'):steps+=((2,12,.6),)+(((2,12,.12),(2,8,.08)) if n=='head' else ())      # where little lies close together
    for s,hh,l in steps:
        if hh!=h:
            x2,y2=net(b,hh);G=np.stack(np.meshgrid(x2,y2),-1).astype(np.float32);D=cv2.remap(D.astype(np.float32),((G[...,0]-xs[0])/h).astype(np.float32),((G[...,1]-ys[0])/h).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(float);xs,ys,h=x2,y2,hh
        D=pull(A,B,xs,ys,D,h,s,lam*l*50,(P,Q,k*(1 if s>4 else .3 if hh>12 or n=='head' else .15)),14,2.5,.12 if n+' walk' in own and n!='tail' else 1.)
    if 'unfold' in own:
        p=np.stack(np.meshgrid(xs,ys),-1).astype(float);seen=cv2.remap(cv2.dilate(A[...,3],np.ones((9,9))),p[...,0].astype(np.float32),p[...,1].astype(np.float32),1)>.3;u=turned(p,p+D,seen);D=unfold(p,p+D,seen)-p;print('   turned over %d of %d, now %d'%(u+turned(p,p+D,seen)[:1]))
    d,X,Y=through(xs,ys,D,h);W=cv2.remap(np.dstack([B[...,:3]*B[...,3:],B[...,3]]),(X+d[...,0]).astype(np.float32),(Y+d[...,1]).astype(np.float32),cv2.INTER_LINEAR);a,w=A[...,3],W[...,3];iou=np.minimum(a,w).sum()/np.maximum(a,w).sum()
    # how far the outlines lie apart where they differ
    ea=(a>.5).astype(np.uint8);ew=(w>.5).astype(np.uint8);da=cv2.distanceTransform(1-cv2.morphologyEx(ea,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8)),cv2.DIST_L2,5);r=cv2.morphologyEx(ew,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0;off=da[r]
    J=np.gradient(D[...,0]/h,axis=(0,1)),np.gradient(D[...,1]/h,axis=(0,1));det=(1+J[0][1])*(1+J[1][0])-J[0][0]*J[1][1]
    print('%-12s %2d by %2d  same %.3f  outlines apart: middle %.1f, 95%% %.1f, most %.0f px  smallest area %.2f'%(n,len(xs),len(ys),iou,np.median(off),np.percentile(off,95),off.max(),det.min()),flush=True)
    return dict(xs=xs,ys=ys,D=D,W=W)
if __name__=='__main__':
    ka,kb=sys.argv[1:3];JA,JB=[dict(points=points(k),order=info(k).get('order',['arm-far'])) for k in(ka,kb)];f='%s/twins/%s-%s'%(here,ka,kb);own=json.load(open(f+'.json')) if os.path.exists(f+'.json') else {}
    only=sys.argv[3:];R=dict(np.load(f+'.npz')) if os.path.exists(f+'.npz') else {};show=[]
    for n in JA['order']+['nose','eye-opening','lids']+(['curled'] if kb in PAWS and kb not in('flat','lifted') else []):
        if n=='stool' or(only and n not in only):continue
        o=twin(ka,kb,n,JA['points'],JB['points'],own)
        if o is None:print(n,'only in one of them');continue
        for k in('xs','ys','D'):R[n+' '+k]=o[k].astype(np.float32)
        A=read(ka,'front' if ka=='21.30' and kb in PAWS and n=='arm-far' else n);a=A[...,3:];b=box(A[...,3],20);cut=lambda x,a:(x*1+(1-a)*np.float32([.55,.75,.55]))[max(0,b[1]):b[3],max(0,b[0]):b[2]];p=[cut(A[...,:3]*a,a),cut(o['W'][...,:3],o['W'][...,3:])];p.append(np.abs(p[0]-p[1])*1.5);p=np.hstack(p);z=420/p.shape[0];p=cv2.resize(p,None,fx=z,fy=z,interpolation=cv2.INTER_AREA);p=(p.clip(0,1)*255).astype(np.uint8);cv2.putText(p,n,(6,22),0,.7,(0,0,200),2);show.append(p)
    np.savez_compressed(f+'.npz',**R);w=2400;rows=[];row=[];x=0
    for p in show:
        if x+p.shape[1]>w and row:rows.append(np.pad(np.hstack(row),((0,0),(0,max(0,w-x)),(0,0)))[:,:w]);row=[];x=0
        row.append(p);x+=p.shape[1]
    rows.append(np.pad(np.hstack(row),((0,0),(0,max(0,w-x)),(0,0)))[:,:w]);cv2.imwrite(here+'/twins/look.jpg',np.vstack(rows),[1,88])      # each layer, the other drawing bent to it, and the difference
