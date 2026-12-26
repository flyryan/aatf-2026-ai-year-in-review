"""The painted room taken apart: who is where, and what was hidden behind.
   python art/ending/open/cut.py [page]     (needs numpy, opencv, pillow; `page`: only the page, its leaf and its wax)
Reads the pictures of bake.mjs and writes public/ending/open/ and src/ending/open/shape.json. The outlines of
wall, table, tube and keyboard were traced once, on paintings that are no longer there. What was cut along them
then lies in traced/ beside this file, and nothing writes to it. Each new sheet takes its outline from there, its
colours from the room wherever nothing stood before it, and what was hidden gets its light from beside it and its
grain from the traced sheet. The lamp's outline is lamp.png beside this file, drawn after the painting; to it belongs
the lever on its foot, turned off, whose tip stands above the foot's edge. He comes with his own outline.
Everything lies in the room's own units (src/ending/landing/room.ts).
The same bake gives the same files, byte for byte, however often this runs. It used to read its own last result,
and with each run the outlines grew softer and wider."""
import json,os,sys
import cv2,numpy as np
from PIL import Image
P='public/ending/open/';B=os.environ.get('OPEN_BAKE','working/ending/build/hall/bake/');T='art/ending/open/traced/';S='src/ending/open/shape.json'
k=2;order=['wall','table','lamp','tube','board','him'];made_of=lambda n:np.asarray(Image.open(B+n+'.png').convert('RGBA')).astype(np.float32)
traced=json.load(open(T+'shape.json'));now=json.load(open(B+'shape.json'))
def save(a,name,q,aq=92):Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8)).save(P+name+'.webp',quality=q,alpha_quality=aq,exact=True,method=6)
# Around the paint its own colours go on, so that no dark seam comes in and nothing bleeds.
def beyond(c,a,sizes=(1.5,4,10,30)):
    have=a>250;out=np.where(have[...,None],c,0).astype(np.float32);w=(a/255).astype(np.float32);cw=c*w[...,None]
    for s in sizes:
        d=cv2.GaussianBlur(w,(0,0),s);n=cv2.GaussianBlur(cw,(0,0),s)/np.maximum(d,1e-6)[...,None];new=~have&(d>.02);out[new]=n[new];have=have|new
    out[~have]=out[have].mean(0);return out
# What nobody knows between what is known, without an edge: from coarse to fine.
def between(im,known):
    if min(im.shape[:2])<4:return np.repeat(np.repeat((im*known[...,None]).sum((0,1),keepdims=True)/max(1e-6,known.sum()),im.shape[0],0),im.shape[1],1).astype(np.float32)
    z=((im.shape[1]+1)//2,(im.shape[0]+1)//2);a=cv2.resize(known,z,interpolation=cv2.INTER_AREA);b=cv2.resize(im*known[...,None],z,interpolation=cv2.INTER_AREA)/np.maximum(a,1e-6)[...,None]
    c=cv2.GaussianBlur(cv2.resize(between(b,np.minimum(1,a*4)),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_LINEAR),(0,0),1.5)
    return im*known[...,None]+c*(1-known[...,None])
def page(name,g):
    save(made_of(name+'-page'),name+'-page',86,90);save(made_of(name+'-leaf'),name+'-leaf',84,90)
    w=made_of(name+'-wax');save(np.dstack([beyond(w[...,:3],w[...,3]),w[...,3]]),name+'-wax',WAX[0],WAX[1])
WAX=(88,60)
# How bright page and leaf lie in the room, as a part of what they are from close by: a plane over the page.
def light(name,g):
    room=made_of(name+'-whole')[...,:3];x0,y0,_,_=g['box'];a,b,c,d,e,f=g['page'];rows=[];got=[]
    for key,q,left in(('page',3,g['gutter']),('leaf',1.5,g['left'])):
        im=made_of(name+'-'+key);im=cv2.GaussianBlur(im,(0,0),3*q)
        for X in np.arange(-left+30,(g['size'][0] if key=='page' else -g['gutter'])-20,18):
            for Y in np.arange(14,g['size'][1]-20,18):
                p=im[int((Y+g['edge'])*q),int((X+left)*q)];u,v=(a*X+c*Y+e-x0)*k,(b*X+d*Y+f-y0)*k
                if not(8<u<room.shape[1]-8 and 8<v<room.shape[0]-8) or p[3]<250 or p[:3].min()<110:continue
                n=room[int(v)-3:int(v)+4,int(u)-3:int(u)+4].reshape(-1,3);n=n[n.sum(1)>=np.median(n.sum(1))].mean(0);rows.append([1,X,Y]);got.append(n/p[:3])
    rows,got=np.array(rows,float),np.array(got)
    for _ in range(4):
        fit=np.linalg.lstsq(rows,got,rcond=None)[0];off=np.abs(rows@fit-got).max(1);keep=off<np.percentile(off,85);rows,got=rows[keep],got[keep]
    return [[round(float(v),6) for v in line] for line in fit]
# How much of each place the lamp covers: lamp.png begins at -100, -80 and has four pixels a unit.
def lamp(H,W,x0,y0):
    a=np.asarray(Image.open('art/ending/open/lamp.png').convert('L')).astype(np.float32);s=k/4
    return cv2.warpAffine(cv2.GaussianBlur(a,(0,0),.8),np.array([[s,0,(-100-x0)*k+(s-1)/2],[0,s,(-80-y0)*k+(s-1)/2]],float),(W,H),flags=cv2.INTER_LINEAR)
# How much of each place the lever covers as it stands at the end (art/ending/landing/lever.py).
def lever(H,W,x0,y0):
    x,y,w,h=json.load(open('art/ending/landing/lever.json'))['box'];a=np.asarray(Image.open('public/ending/landing/lever.webp'))[...,3].astype(np.float32)
    n,m=a.shape[1]//4,a.shape[0]//4;to=np.array([[w*k/n,0,(x-x0)*k],[0,h*k/m,(y-y0)*k]],float);to[:,2]+=[(to[0,0]-1)/2,(to[1,1]-1)/2]
    return cv2.warpAffine(cv2.GaussianBlur(a[m:2*m,2*n:3*n],(0,0),.7),to,(W,H),flags=cv2.INTER_AREA)
def sheets(name,g):
    lit=made_of(name+'-room')[...,:3];H,W=lit.shape[:2];x0,y0,_,_=g['box'];rects=traced[name];old={};full={}
    yy,xx=np.mgrid[0:H,0:W];X=x0+xx/k;Y=y0+yy/k
    for o in order[:5]:
        old[o]=np.asarray(Image.open(T+name+'-'+o+'.webp').convert('RGBA')).astype(np.float32)
        x,y,a,b=rects[o];im=cv2.resize(old[o],(round(a*k),round(b*k)),interpolation=cv2.INTER_CUBIC);l,t=round((x-x0)*k),round((y-y0)*k)
        full[o]=np.zeros((H,W,4),np.float32);h,w=min(H-t,im.shape[0]),min(W-l,im.shape[1]);full[o][t:t+h,l:l+w]=np.clip(im[:h,:w],0,255)
    alpha={o:full[o][...,3].copy() for o in order[:5]}
    alpha['lamp']=np.maximum(lamp(H,W,x0,y0),lever(H,W,x0,y0))
    # The table of the closing has no leg at the back and no bar between the legs.
    if name=='wide':alpha['table'][(X>225)&(X<998.5)&(Y>687.3+(X-212.3)*(424.7-687.3)/(999.8-212.3)+4)]=0
    # Nor thin rests of either.
    solid=cv2.morphologyEx((alpha['table']>127).astype(np.uint8),cv2.MORPH_OPEN,np.ones((13,13),np.uint8));alpha['table']*=cv2.dilate(solid,np.ones((9,9),np.uint8))
    made={};disc=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));grain=lambda v,s:np.clip((v+8)/(cv2.GaussianBlur(v,(0,0),s)+8),.8,1.25)
    for i,o in enumerate(order[:5]):
        over=np.maximum.reduce([alpha[q] for q in order[i+1:5]]) if i<4 else np.zeros((H,W),np.float32)
        thing=(over>5).astype(np.uint8);hidden=cv2.dilate(thing,disc(17 if o=='wall' else 9)).astype(np.float32)
        # Behind the things the light runs on from what is next to them, past the shadows that
        # they throw there, and the grain is that of the sheet as it was.
        near=cv2.dilate(thing,disc(29 if o=='wall' else 45)).astype(np.float32);known=(alpha[o]>250).astype(np.float32)*(1-near)
        # The old sheet of the table still has the line of the lamp's foot in its grain: there the wood goes on from both sides.
        own=full[o][...,:3]
        if o=='table':
            foot=(lamp(H,W,x0,y0)>127).astype(np.uint8);foot[Y<398]=0;ring=cv2.dilate(foot,disc(13))-cv2.erode(foot,disc(15))
            own=cv2.inpaint(np.clip(own+.5,0,255).astype(np.uint8),ring,9,cv2.INPAINT_TELEA).astype(np.float32)
        # The old wall had its window at the left: there the new one keeps only its light.
        if o=='wall':own=own+(cv2.GaussianBlur(own,(0,0),14)-own)*np.clip((-10-X)/20,0,1)[...,None]
        back=np.clip(between(lit,known)*grain(own,14),0,255)
        # The dark back edge of the table goes on behind the lamp: along it, row by row, from the wood on both sides.
        if o=='table':
            u=np.arange(W,dtype=np.float32);edge=(403.75-(x0+u/k+72)/6-y0)*k;v=np.arange(-8,21,dtype=np.float32)
            along=lambda im:cv2.remap(im,np.tile(u,(len(v),1)),edge[None]+v[:,None],cv2.INTER_LINEAR)
            free=along(cv2.dilate(thing,disc(15)).astype(np.float32)).max(0)<.01;strip=along(lit)
            for c in range(3):
                for row in strip[...,c]:row[~free]=np.interp(u[~free],u[free],cv2.GaussianBlur(row[free][None],(0,0),3)[0])
            w=Y*0+(Y-y0)*k-edge[None];s=cv2.remap(strip,np.tile(u,(H,1)),np.clip(w+8,0,len(v)-1).astype(np.float32),cv2.INTER_LINEAR)
            soft=(np.clip((w+8)/3,0,1)*np.clip((20-w)/8,0,1)*(X<150))[...,None].astype(np.float32);back=back*(1-soft)+s*soft
        # Under the television the shadow at its foot goes on for a few units before the light comes back:
        # else a line of bright wood runs along its lower edge. Only what is darker than the light goes on, and
        # nothing beside the keyboard, whose own line would come along.
        if o=='table':
            tube=(alpha['tube']>5).astype(np.uint8);deep=cv2.distanceTransform(cv2.dilate(tube,disc(9)),cv2.DIST_L2,5)
            on=beyond(lit,255*(alpha[o]>250)*(1-hidden),(1.5,3,6,12,30));apart=cv2.distanceTransform((alpha['board']<=5).astype(np.uint8),cv2.DIST_L2,5)
            keep=np.clip((30-deep)/18,0,1)*np.clip((apart-30)/16,0,1)*cv2.dilate(tube,disc(33));keep=keep*keep*(3-2*keep)
            keep=(keep*np.clip((back-on).mean(2)/10,0,1))[...,None].astype(np.float32);back=back*(1-keep)+on*keep
        m=np.clip(cv2.GaussianBlur(hidden,(0,0),3)*1.5,0,1)[...,None];made[o]=lit*(1-m)+back*m
    him=made_of(name+'-him');made['him'],alpha['him']=him[...,:3],him[...,3];out={}
    for o in order[1:]:
        a=alpha[o];ys,xs=np.where(a>5);p=round(10*k);l,r,t,b=max(0,xs.min()-p),min(W,xs.max()+p),max(0,ys.min()-p),min(H,ys.max()+p);kk=1.35 if o=='table' else 1.9
        z=(round((r-l)*kk/k),round((b-t)*kk/k));cut=lambda v:cv2.resize(v[t:b,l:r],z,interpolation=cv2.INTER_AREA);q=cut(a)
        save(np.dstack([beyond(cut(made[o]),q),q]),name+'-'+o,84 if o=='table' else 88)
        out[o]=[round(float(x0+l/k),2),round(float(y0+t/k),2),round(float((r-l)/k),2),round(float((b-t)/k),2)]
    pic=lambda im,kk:cv2.resize(im,(round(W/k*kk),round(H/k*kk)),interpolation=cv2.INTER_AREA)
    save(pic(made['wall'],1.35 if name=='wide' else .75),name+'-wall',84);save(pic(made_of(name+'-whole')[...,:3],.2),name+'-light',80)
    out['wall']=g['box'];return out
for name,g in now.items():
    page(name,g);g['lit']=light(name,g);g['sheets']=json.load(open(S))[name]['sheets'] if sys.argv[1:]==['page'] else sheets(name,g)
json.dump(now,open(S,'w'),separators=(',',':'))
