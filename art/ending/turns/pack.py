"""pack.py OUT RECORD...: the browser's files for one stretch, out of what record.py wrote down for each shape and light: OUT.webp, all paints on one sheet
(and the tints), and OUT.bin, the nets and their ways. A net keeps only as many corners as it needs, and its ways are a few shapes with a number each per picture.
SPAN=A,B in front takes only the pictures from A to B. PLAN=1 only says how large the sheet would be, and what it would be if the stretch were cut in two.
OUT.bin: length of the head (uint32), the head (JSON, padded to 4), then int16 values; all of it packed with gzip. src/ending/landing/nets.ts reads it.
Needs the recordings, whole.pkl of whole.py beside them for the lever, and, for joined.py, two of the drawings: LANDING_KEYS is their folder."""
import sys,os,json,pickle,struct,zlib,gzip;import numpy as np,cv2
import paint,path
CAMERA=path.camera
out=sys.argv[1];R=[pickle.load(open(f,'rb')) for f in sys.argv[2:]];PLAN=os.environ.get('PLAN')
if os.environ.get('SPAN'):
    A_,B_=map(float,os.environ['SPAN'].split(','))
    for r in R:r['frames']=[f for f in r['frames'] if A_-1e-3<f['t']<B_+1e-3]
    R=[r for r in R if r['frames']]
import joined      # he begins and ends on the still paintings
for r in R:joined.fit(r)
NEAR,LOW=.25,.15                          # px of the largest canvas (2000 long): how far a net with fewer corners, and its ways put together again, may be off
GUTTER=4
def seen(r):
    """Pixels of the canvas for one of the drawing's, at every picture."""
    w,h=(1125,2000) if r['shape']=='tall' else (2000,1125);return np.array([CAMERA(f['t'],w,h)['f']/1211*f['seat'][2] if not CAMERA(f['t'],w,h)['size'] else 9. for f in r['frames']])
# How large a paint is seen, in pixels of the canvas for one of its own: where the camera flies, only what is in the picture counts, on screens of several shapes.
# The last number: how fine it should be there, one being a pixel for a pixel. On a screen near a square he is larger, and there he may be a little softer.
SCREENS={'wide':[(2000,1125,1.12),(2000,860,1.12),(2000,1500,.9),(2000,1960,.75)],'tall':[(1125,2000,1.12),(924,2000,1.12),(1500,2000,.9),(1960,2000,.75)]}
EYE=np.array([0,-1.637,.45]);_h=np.radians(35.64);AHEAD=np.array([np.sin(_h),np.cos(_h),0]);RIGHT=np.array([np.cos(_h),-np.sin(_h),0]);CAMS={};NEAR_={}
def plane(q,deep):return EYE+AHEAD*deep+RIGHT*((q[...,:1]-483)/1211*deep)-np.array([0,0,1.])*((q[...,1:]-44.6)/1211*deep)
def painted(r,h,n):
    """The corners of a net beside which there is paint."""
    if (h,n) not in NEAR_:
        p=r['paints'][h];u=r['nets'][n];a=cv2.integral((p['pixels'][...,3]>0).astype(np.uint8));X,Y=u[...,0]-p['box'][0],u[...,1]-p['box'][1];c=lambda v:np.stack([v[:-1,:-1],v[:-1,1:],v[1:,:-1],v[1:,1:]]);x0,x1=[np.clip(v,0,a.shape[1]-1).astype(int) for v in(np.floor(c(X).min(0)-1),np.ceil(c(X).max(0)+2))];y0,y1=[np.clip(v,0,a.shape[0]-1).astype(int) for v in(np.floor(c(Y).min(0)-1),np.ceil(c(Y).max(0)+2))]
        F=(a[y1,x1]-a[y0,x1]-a[y1,x0]+a[y0,x0])>0;m=np.zeros(u.shape[:2],bool);m[:-1,:-1]|=F;m[1:,:-1]|=F;m[:-1,1:]|=F;m[1:,1:]|=F;NEAR_[h,n]=m
    return NEAR_[h,n]
def large(r,f,e):
    x,y,k,deep=f['seat'];best=0.;q=None
    for w,h,much in SCREENS[r['shape']]:
        key=(round(f['t'],4),w,h)
        if key not in CAMS:CAMS[key]=CAMERA(f['t'],w,h)
        c=CAMS[key]
        if not c['size']:best=max(best,c['f']/1211*k*much);continue
        if q is None:q=e['pos'][painted(r,e['paint'],e['net'])].astype(float);O=np.array([x,y])+q*k;V=[plane(O+np.array(d)*k,deep) for d in((0,0),(1,0),(0,1))]
        if not len(q):continue
        a,b,d=[path.spot(c,v) for v in V];front=((V[0]-c['pos'])@c['R'].T)[:,2]>.03;m=np.sqrt(np.abs((b-a)[:,0]*(d-a)[:,1]-(b-a)[:,1]*(d-a)[:,0]));see=front&(a[:,0]>-.04*w)&(a[:,0]<1.04*w)&(a[:,1]>-.04*h)&(a[:,1]<1.04*h)
        if see.any():best=max(best,float(m[see].max())*much)
    return best
# 1. Pieces: the same paint on the same net, wherever it comes.
pieces={};order=[];big={};used={}
for i,r in enumerate(R):
    r['seen']=seen(r)
    for j,f in enumerate(r['frames']):
        n={}
        for e in f['calls']:
            k=('ink',) if 'ink' in e else (e['paint'],e['net'],R[i]['gains'][e['gain']]['name'] if 'gain' in e else None,bool(e.get('behind')),bool(e.get('clip')))
            n[k]=n.get(k,0)+1;k=k+(n[k],)
            if k not in pieces:pieces[k]=dict(uses=[],e=e,r=r);order.append(k)
            pieces[k]['uses'].append((i,j,e));e['piece']=k
            if 'ink' not in e:s=min(1.,large(r,f,e));big[e['paint']]=max(big.get(e['paint'],0),s);used.setdefault(e['paint'],[]).append((f['t'],s))
# 2. The sheet. Every paint as fine as it is ever seen, masks and tints coarse.
P={};G={}
for r in R:P.update(r['paints']);G.update({g['name']:g for g in r['gains'].values()})
def fine(p,s):d=1. if p['small'] else min(1.,max(.4,np.ceil(s*20)/20));return min(d,.25) if p['mask'] and p['name']=='?' else d
if PLAN:
    size=lambda h,v:(P[h]['pixels'].shape[0]*fine(P[h],v)+8)*(P[h]['pixels'].shape[1]*fine(P[h],v)+8)
    print('all of it: %.1f million, %d paints; at full size %.1f'%(sum(size(h,big[h]) for h in big)/1e6,len(big),sum(size(h,1.) for h in big)/1e6))
    for h in sorted(big,key=lambda h:-size(h,big[h]))[:24]:T_=[t for t,_ in used[h]];b=max(used[h],key=lambda v:v[1]);print('  %.2f million, %s, %.3f to %.3f, seen at %.2f (%.3f)'%(size(h,big[h])/1e6,P[h]['name'],min(T_),max(T_),big[h],b[0]))
    T_=sorted({f['t'] for r in R for f in r['frames']})
    for X in T_[::6]:
        a={h:max(s for t,s in v if t<=X+1e-3) for h,v in used.items() if any(t<=X+1e-3 for t,_ in v)};b={h:max(s for t,s in v if t>=X-1e-3) for h,v in used.items() if any(t>=X-1e-3 for t,_ in v)};print('  cut at %.4f: %.1f and %.1f million'%(X,sum(size(*v) for v in a.items())/1e6,sum(size(*v) for v in b.items())/1e6))
    sys.exit()
tiles=[]
for h,p in P.items():
    if h not in big:continue
    d=fine(p,big[h])
    x=p['pixels'].astype(np.float32);a=x[...,3:]/255;H,W_=max(2,round(x.shape[0]*d)),max(2,round(x.shape[1]*d))
    if (H,W_)!=x.shape[:2]:
        z=cv2.resize(np.dstack([x[...,:3]*a,a]),(W_,H),interpolation=cv2.INTER_AREA);x=np.dstack([z[...,:3]/np.maximum(z[...,3:],1e-3),z[...,3:]*255]).clip(0,255)
    tiles.append(dict(key=h,x=(x+.5).astype(np.uint8),d=(W_/p['pixels'].shape[1],H/p['pixels'].shape[0]),box=p['box'],name=p['name']))
F_=os.path.join(os.path.dirname(sys.argv[2]),'whole.pkl');WHOLE=pickle.load(open(F_,'rb')) if os.path.exists(F_) else {}      # whole.py: finished pictures there where a ratio isn't enough
for n,g in G.items():
    # only the part that is used
    u=np.vstack([k_['r']['nets'][k[1]].reshape(-1,2) for k,k_ in pieces.items() if k[0]!='ink' and k[2]==n]);p=[P[k[0]] for k in pieces if k[0]!='ink' and k[2]==n]
    if n in WHOLE:
        q=p[0];(x0,y0),(h,w)=q['box'],q['pixels'].shape[:2];t=next(t for t in tiles if t['key']==next(k for k in P if P[k] is q));H,W_=t['x'].shape[:2];v=cv2.resize(WHOLE[n][y0:y0+h,x0:x0+w],(W_,H),interpolation=cv2.INTER_AREA);assert all(z is q for z in p),n
        tiles.append(dict(key='tint '+n,x=np.dstack([v,np.full((H,W_),255,np.uint8)]),d=t['d'],box=q['box'],name=n));continue
    x0,y0=np.maximum(0,np.min([q['box'] for q in p],0)//g['fine']-1);x1,y1=np.max([[q['box'][0]+q['pixels'].shape[1],q['box'][1]+q['pixels'].shape[0]] for q in p],0)//g['fine']+2
    v=np.sqrt(g['pixels'][y0:y1,x0:x1].clip(0,4))/2;tiles.append(dict(key='tint '+n,x=(np.dstack([v,np.ones(v.shape[:2])])*255+.5).astype(np.uint8),d=(1/g['fine'],)*2,box=(int(x0*g['fine']),int(y0*g['fine'])),name=n))
# No side of a page may be longer than 4096, or some phones take none of it. So there may be two: what comes first on the one, what comes later on the other.
room_=lambda T:sum((t['x'].shape[0]+2*GUTTER)*(t['x'].shape[1]+2*GUTTER) for t in T)
def shelves(T,W):
    """The lowest place where a tile fits, the highest tiles first."""
    sky=np.zeros(W,int);put={}
    for t in sorted(T,key=lambda t:(-t['x'].shape[0],-t['x'].shape[1])):
        h,w=t['x'].shape[0]+2*GUTTER,t['x'].shape[1]+2*GUTTER
        c=[x for x in range(0,W-w+1,8)];m=[sky[x:x+w].max() for x in c];x=c[int(np.argmin(m))];y=min(m);put[t['key']]=(x,y);sky[x:x+w]=y+h
    return put,int(sky.max())
area=room_(tiles);W=4096 if area>6.4e6 else 2048;tiles.sort(key=lambda t:min([u for u,_ in used.get(t['key'],())],default=0.));pages=[tiles]
if shelves(tiles,W)[1]>4096:
    n=0
    while room_(tiles[:n])<area/2:n+=1
    pages=[tiles[:n],tiles[n:]]
at={};SHEETS=[];sheets=[]
for g,T in enumerate(pages):
    put,H=shelves(T,W);H=-(-H//8)*8;assert H<=4096,H;sheet=np.zeros((H,W,4),np.uint8)
    for t in T:
        x,y=put[t['key']];q=cv2.copyMakeBorder(t['x'],GUTTER,GUTTER,GUTTER,GUTTER,cv2.BORDER_REPLICATE);sheet[y:y+q.shape[0],x:x+q.shape[1]]=q;at[t['key']]=(t['d'],t['box'],(x+GUTTER,y+GUTTER),t['x'],g)
        # under what is clear lies the colour next to it, so that no edge gets a rim
    SHEETS.append([W,H]);sheets.append(sheet);print('page %d x %d, %.1f million, full to %d %%, %d paints and tints'%(W,H,W*H/1e6,100*room_(T)/W/H,len(T)))
from PIL import Image
if os.path.exists(out+'.bin'):os.remove(out+'.bin')      # never a new sheet beside old nets
for g,sheet in enumerate(sheets):Image.fromarray(sheet[...,[2,1,0,3]]).save(out+('-2' if g else '')+'.webp',quality=int(os.environ.get('QUALITY',88)),alpha_quality=96,method=6,exact=False)
# 3. The nets with fewer corners, and their ways.
def coarse(n,s):return np.unique(np.round(np.linspace(0,n-1,max(2,-(-(n-1)//s)+1))).astype(int))
def back(v,I,J,ny,nx):
    """From the few corners to all of them, as the triangles lie."""
    y=np.arange(ny);x=np.arange(nx);i=np.clip(np.searchsorted(I,y,'right')-1,0,len(I)-2);j=np.clip(np.searchsorted(J,x,'right')-1,0,len(J)-2);b=((y-I[i])/(I[i+1]-I[i]))[:,None];a=((x-J[j])/(J[j+1]-J[j]))[None]
    q=lambda di,dj:v[...,i+di,:,:][...,j+dj,:];A,B,C_,D=q(0,0),q(0,1),q(1,0),q(1,1);u=(a+b<=1)[...,None];a=np.broadcast_to(a,(ny,nx))[...,None];b=np.broadcast_to(b,(ny,nx))[...,None]
    return np.where(u,A*(1-a-b)+B*a+C_*b,D*(a+b-1)+C_*(1-a)+B*(1-b))
head=[];uvs=[];mean=[];basis=[];ways=[];index={};worst=[];spent=0
for k in order:
    p=pieces[k];U=p['uses'];scale=np.array([min(1.2,R[i]['seen'][j]) for i,j,_ in U])
    if k[0]=='ink':
        M=np.array([e['ink'] for _,_,e in U],np.float64);n=M.shape[1]//2;M=np.concatenate([M[:,:n],M[:,n:][:,::-1]],1);z=dict(ink=n);V=M.reshape(len(U),-1)
    else:
        u=p['r']['nets'][k[1]];pos=np.array([e['pos'] for _,_,e in U],np.float64);ny,nx=u.shape[:2];(dx,dy),(bx,by),(px,py),x,page=at[k[0]];X=(u[...,0]+.5-bx)*dx,(u[...,1]+.5-by)*dy;a=cv2.copyMakeBorder((x[...,3]>0).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT);S=cv2.integral(a)
        def filled(I,J):
            A=np.stack([np.stack([X[c][I][:,J][a_:a_-1 or None,b_:b_-1 or None] for a_ in(0,1) for b_ in(0,1)],-1) for c in(0,1)]);lo,hi=np.floor(A.min(-1)-1).astype(int),np.ceil(A.max(-1)+2).astype(int);h,w=a.shape;x0,x1=[np.clip(v+1,0,w) for v in(lo[0],hi[0])];y0,y1=[np.clip(v+1,0,h) for v in(lo[1],hi[1])];return (S[y1,x1]-S[y0,x1]-S[y1,x0]+S[y0,x0])>0
        pick=np.unique(np.linspace(0,len(U)-1,min(len(U),40)).astype(int));all_=filled(np.arange(ny),np.arange(nx));near=np.zeros((ny,nx),bool);near[:-1,:-1]|=all_;near[1:,:-1]|=all_;near[:-1,1:]|=all_;near[1:,1:]|=all_
        for s in(10,8,6,5,4,3,2,1):
            I,J=coarse(ny,s),coarse(nx,s)
            if s==1:break
            d=np.linalg.norm(back(pos[pick][:,I][:,:,J],I,J,ny,nx)-pos[pick],axis=-1)*scale[pick][:,None,None];d=d[:,near];dx_=np.linalg.norm(back(np.stack(X,-1)[I][:,J],I,J,ny,nx)-np.stack(X,-1),axis=-1)[near]
            if d.max()<NEAR*2 and np.percentile(d,99)<NEAR and dx_.max()<NEAR*2:break
        F=filled(I,J);N=np.zeros((len(I),len(J)),bool);N[:-1,:-1]|=F;N[1:,:-1]|=F;N[:-1,1:]|=F;N[1:,1:]|=F;V=pos[:,I][:,:,J][:,N].reshape(len(U),-1)
        q=np.round(np.stack(X,-1)[I][:,J][N]*8);assert np.abs(q).max()<32768;uvs.append(q.astype(np.int32));z=dict(size=[len(I),len(J)],cells=np.packbits(F).tobytes().hex(),box=[int(px),int(py),x.shape[1],x.shape[0]])
        if page:z['page']=page
        if k[2]:
            (gx,gy),(cx,cy),(qx,qy),_,tp=at['tint '+k[2]]
            if tp:z['tone']=tp
            if k[2] in WHOLE:z['whole']=1
            z['tint']=[round(v,6) for v in(gx/dx,gy/dy,qx+(bx-cx)*gx,qy+(by-cy)*gy)]
        if k[3]:z['behind']=1
    m=V.mean(0);m=np.round(m*8)/8;Q=V-m;A,s,B=np.linalg.svd(Q*scale[:,None],full_matrices=False);r=0
    while r<len(s) and np.abs((Q*scale[:,None])-(A[:,:r]*s[:r])@B[:r]).max()>LOW:r+=1
    c=(A[:,:r]*s[:r])/scale[:,None];big_=np.abs(c).max(0) if r else np.zeros(0);c=c/np.maximum(big_,1e-9);b=B[:r]*big_[:,None];q=.06/max(.3,scale.max());bi=np.round(b/q).astype(np.int32);assert np.abs(bi).max(initial=0)<32768 and np.abs(m*8).max()<32768,(k,np.abs(bi).max(initial=0),np.abs(m*8).max())
    ci=np.round(c*32767).astype(np.int16);e=np.abs((m+(ci/32767)@(bi*q)-V)*scale[:,None]).max();worst.append(e);z.update(n=V.shape[1]//2,ways=r,step=round(q,6),rows=len(U));index[k]=len(head)
    for v,(i,j,e) in enumerate(U):e['row']=v
    head.append(z);mean.append(np.round(m*8).astype(np.int16));basis.append(bi.astype(np.int16));ways.append(ci)
# 4. Picture by picture: which pieces, one over the other.
streams=[];uses=[]
for r in R:
    n=[]
    for f in r['frames']:
        n.append(len(f['calls']))
        for e in f['calls']:uses.append((index[e['piece']],e['row'],round(255*e.get('share',1.)),round(255*e.get('much',0.)),e.get('cut',0),e.get('clip',0)))
    streams.append({'shape':r['shape'],'light':r['light'],'from':round(r['frames'][0]['t'],4),'many':n,'seat':[[round(float(v),4) for v in f['seat']] for f in r['frames']]})
delta=lambda v:np.diff(v.astype(np.int32),axis=0,prepend=v[:1]*0).astype(np.int16)      # may run over; adding up runs back
data=[np.concatenate([delta(v).ravel() for v in uvs]) if uvs else np.zeros(0,np.int16),np.concatenate([delta(v.reshape(-1,2)).ravel() for v in mean]),np.concatenate([delta(w.reshape(-1,2)).ravel() for v in basis for w in v] or [np.zeros(0,np.int16)]),np.concatenate([delta(v).ravel() for v in ways]),np.array(uses,np.int16).T.ravel()]
J=json.dumps(dict(sheets=SHEETS,pieces=head,streams=streams,lengths=[len(v) for v in data]),separators=(',',':')).encode();J+=b' '*(-len(J)%4);raw=struct.pack('<I',len(J))+J+b''.join(v.astype('<i2').tobytes() for v in data);open(out+'.bin','wb').write(gzip.compress(raw,9,mtime=0))
print('pieces',len(head),'corners',sum(z['n'] for z in head),'ways: middle %d, most %d'%(np.median([z['ways'] for z in head]),max(z['ways'] for z in head)),'off by at most %.2f px'%max(worst),'corners in a picture: most',max(sum(head[index[e['piece']]]['n'] for e in f['calls']) for r in R for f in r['frames']),'pieces',max(len(f['calls']) for r in R for f in r['frames']),'masks',max(e.get('clip',0) for r in R for f in r['frames'] for e in f['calls']))
print('bin %.0f KB, packed %.0f KB (parts %s KB); sheets %s KB'%(len(raw)/1e3,len(zlib.compress(raw,9))/1e3,[round(len(zlib.compress(v.tobytes(),9))/1e3) for v in data],[round(os.path.getsize(out+n+'.webp')/1e3) for n in('','-2')[:len(sheets)]]))
