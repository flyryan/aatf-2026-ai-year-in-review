"""The renders in the film's exposure: look.py RAW FIELD OUT.jpg wide|tall [DEPTH]   the four lights in one picture.
Every render is one white light. The weights are the film's own lights (rake.ts); the flat paper gets the colour that the film's
page has at that moment, and the light on it stays linear, as in a camera set for that moment."""
import sys,json,numpy as np,cv2
PAGE=np.array([.87,.74,.51])                          # the film's paper by its lamp, linear
NIGHT=np.array([.150,.215,.370]);SKY=np.array([.150,.205,.330]);GOLD=np.array([1.42,1.04,.47]);TUBE=np.array([.17,.33,.52])
hot=lambda c,warm:c*(1-warm)+warm
WHITE=np.ones(3)
MOMENTS=dict(lamp=dict(lamp=WHITE),night=dict(air=NIGHT*.72,sky=SKY*.46),burst=dict(air=NIGHT,sky=SKY,burst=hot(GOLD,.10)*1.159*1.55),dying=dict(air=NIGHT,sky=SKY,burst=hot(GOLD,.10)*.29*1.55),tube=dict(air=NIGHT,sky=SKY,tube=TUBE*.80))
srgb=lambda v:np.where(v<.0031308,12.92*v,1.055*np.clip(v,1e-9,None)**(1/2.4)-.055)
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
class Shot:
    def __init__(s,raw,field,shape,D):
        s.J=json.load(open(field+'/field.json'))[shape];b=s.J['box'];W,H=(710,431) if shape=='wide' else (410,560);p=np.load(f'{raw}/{shape}-place.npy');s.shape=shape;s.x,s.y=p[...,0],p[...,1];s.on=(s.x>14)&(s.x<W-14)&(s.y>14)&(s.y<H-14)
        s.inside=(s.x>b['x'])&(s.x<b['x']+b['w'])&(s.y>b['y'])&(s.y<b['y']+b['h']);s.flat=s.on&~s.inside&(s.y>b['y']-60)
        s.L={n:np.load(f'{raw}/{shape}-{n}-{D:.2f}.npy') for n in('lamp','sky','air','burst','tube')};s.L={n:v/np.median(v[s.flat]) for n,v in s.L.items()}
        q=s.J['texels'];f=np.fromfile(f'{field}/word-{shape}.f32',np.float32).reshape(s.J['h'],s.J['w']);s.map=lambda a,back=0:cv2.remap(a,((s.x-b['x'])*q-.5).astype(np.float32),((s.y-b['y'])*q-.5).astype(np.float32),cv2.INTER_LINEAR,borderValue=back);s.f=f;s.q=q
        i=cv2.imread(f'{field}/print-{shape}.png');s.ink=lin(cv2.remap(cv2.GaussianBlur(i,(0,0),1.1),(s.x*5-.5).astype(np.float32),(s.y*5-.5).astype(np.float32),cv2.INTER_LINEAR,borderValue=(255,255,255))[...,::-1]/255.)
    def light(s,name):
        """The light on the page, 1 on flat paper, for each colour."""
        m=MOMENTS[name];return sum(s.L[n][...,None]*c for n,c in m.items())/sum(m.values())
    def page(s,name):
        m=sum(MOMENTS[name].values());return PAGE*(1 if name=='lamp' else 1-np.exp(-1.5*m))
    def picture(s,name):
        v=s.page(name)*s.light(name);ink=s.ink;v=np.where(s.on[...,None],v*ink,v);return (srgb(np.clip(v,0,1))*255+.5).astype(np.uint8)[...,::-1]
if __name__=='__main__':
    from PIL import Image,ImageDraw,ImageFont
    raw,field,to,shape=sys.argv[1:5];s=Shot(raw,field,shape,float((sys.argv[5:] or [.06])[0]));f=ImageFont.truetype('public/fonts/Gotham-Bold.otf',30);T=[];back=(22,24,29)
    for n,l in dict(lamp='Lamp on',night='Just after the click, only the night sky',burst='Firework at its brightest',dying='Firework dying down').items():
        v=s.picture(n)[...,::-1];c=Image.new('RGB',(v.shape[1],v.shape[0]+56),back);c.paste(Image.fromarray(v),(0,56));ImageDraw.Draw(c).text((4,12),l,font=f,fill='#fff');T.append(np.array(c))
    g=np.full((T[0].shape[0],20,3),back,np.uint8);v=np.vstack([np.hstack([g,a,g,b,g]) for a,b in(T[:2],T[2:])]);Image.fromarray(np.vstack([v,np.full((20,v.shape[1],3),back,np.uint8)])).save(to,quality=92)
