"""The shadow of the stool and of him on the floor: blender -b --factory-startup -P floor.py -- OUT night|lamp SECONDS… [samples=N]
From straight above, 2 x 2 m, the stool in the middle, X to the right, the back wall up. 255 is all the light there is
without the two of them, 0 is none of it; desk, walls and window keep their own shadows out of it, for they are in both.
night: the sky through the window and a little from all round. lamp: the bulb in its shade as well. Both go on from
surface to surface. Writes OUT/night-22.60.png, night-22.60-sky.png with the window alone (lamp-0.50-lamp.png: the bulb
alone), and OUT/night.json with the stool's place and feet, metres, and how far its legs are turned, degrees."""
import sys,os,json,zlib,struct,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy
from mathutils import Matrix,Vector
import blend,poses,lamp,room as R
WIDE,SIZE=2.,512
AIR=(.045,.06,.10)                      # what is there at night without the window, as in animate.py
def png(file,a):
    a=np.asarray(a,np.uint8);h,w=a.shape;k=lambda n,d:struct.pack('>I',len(d))+n+d+struct.pack('>I',zlib.crc32(n+d))
    open(file,'wb').write(b'\x89PNG\r\n\x1a\n'+k(b'IHDR',struct.pack('>IIBBBBB',w,h,8,0,0,0,0))+k(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in a),9))+k(b'IEND',b''))
def left(there,free,x,y):
    """How much of the light is left, 0 to 1; all of it where there was none, and behind the walls."""
    h,w=free.shape;m=WIDE/w;X=x+(np.arange(w)+.5-w/2)*m;Y=y+(h/2-np.arange(h)-.5)*m;k=np.where(free>free.max()*2e-3,np.clip(there/np.maximum(free,1e-9),0,1),1.)
    k[:,X>R.room['wall']['x']-1.5*m]=1;k[Y>-1.5*m]=1;return k
def main(out,kind,times,samples=128):
    s=blend.Stage('wide',town=False);c=s.scene;lamp.gpu(c);c.cycles.samples=samples;c.cycles.use_adaptive_sampling=False;c.cycles.use_denoising=True;c.cycles.max_bounces=6
    c.view_settings.view_transform='Raw';m=c.render.image_settings;m.file_format='OPEN_EXR';m.color_mode='RGB';m.color_depth='32';w=c.world.node_tree;air=next(k for k in w.nodes if k.type=='BACKGROUND') if w else None
    def world(q):
        if air:air.inputs[0].default_value=(*q,1);air.inputs[1].default_value=1
        else:c.world.color=q
    def light(name,kind,place,**k):
        l=bpy.data.lights.new(name,kind);o=bpy.data.objects.new(name,l);c.collection.objects.link(o)
        for a,b in k.items():setattr(l,a,b)
        o.matrix_world=place;return o
    # The sky: as bright from every side as it is seen through the opening, behind the bars.
    W=R.room['window'];X=R.room['wall']['x'];sky=light('sky','AREA',Matrix.Translation(((X+.085),(W['from']+W['to'])/2,(W['sill']+W['top'])/2))@Vector((-1,0,0)).to_track_quat('-Z','Y').to_matrix().to_4x4(),shape='RECTANGLE',size=W['from']-W['to'],size_y=W['top']-W['sill'],energy=3.5,color=(.45,.62,1.))
    v=np.asarray(R.things()['lamp bulb'][0]);mid=v.mean(0);bulb=light('bulb','POINT',Matrix.Translation(Vector(mid)),shadow_soft_size=float(np.linalg.norm(v-mid,axis=1).max()),energy=9,color=(1,.80,.55));bpy.data.objects['lamp bulb'].visible_shadow=False
    d=s.cam.data;d.type='ORTHO';d.sensor_fit='AUTO';d.ortho_scale=WIDE;d.shift_x=d.shift_y=0;s.size(SIZE,SIZE);S=[];J={'wide':WIDE,'feet':round(R.room['stool']['radius']*1.12,4),'moments':[]}
    def take(t,part):
        world(AIR if part=='air' else (0,0,0));sky.hide_render=part!='sky';bulb.hide_render=part!='lamp';f=os.path.abspath(f'{out}/raw-{kind}.exr');s.shot(f);i=bpy.data.images.load(f,check_existing=False);a=np.array(i.pixels[:],np.float32).reshape(SIZE,SIZE,-1)[::-1,:,:3]@np.array([.2126,.7152,.0722]);bpy.data.images.remove(i);os.remove(f);return a
    for t in times:
        p=poses.act(t)
        s.pose(p);s.lever(poses.lever(t));night=t>poses.CUES['lampOff'];s.open(t>poses.CUES['leaf']['settle'],t>poses.CUES['laid'][1]);x,y=map(float,p['at']);s.cam.matrix_world=Matrix.Translation((x,y,2.9))
        both=[o for o in s.scene.objects if o.type=='MESH' and (o.name.startswith('stool') or o.name in s.him)]
        for o in s.scene.objects:
            if o.type=='MESH':o.visible_camera=o.name=='floor'
        parts=['sky','air']+(['lamp'] if kind=='lamp' else []);I={}
        for q in parts:
            for there in(True,False):
                for o in both:o.hide_render=not there or (o.name.startswith('pencil') and night)
                I[q,there]=take(t,q)
        L,O=[sum(I[q,k] for q in parts) for k in(True,False)];k=left(L,O,x,y);one='lamp' if kind=='lamp' else 'sky'
        png(f'{out}/{kind}-{t:.2f}.png',k*255+.5);png(f'{out}/{kind}-{t:.2f}-{one}.png',left(I[one,True],I[one,False],x,y)*255+.5)
        n=SIZE//2;ring=slice(n-60,n+60);J['moments'].append(dict(t=t,stool=[round(x,4),round(y,4)],legs=round(float(p.get('stool',45))%90,1),share={q:round(float(I[q,False][ring,ring].mean()/O[ring,ring].mean()),3) for q in parts},darkest=round(float(k.min()),3),middle=round(float(k[ring,ring].mean()),3)));print('FLOOR',kind,t,J['moments'][-1],flush=True)
    json.dump(J,open(f'{out}/{kind}.json','w'),indent=1)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];n=[x for x in a if x.startswith('samples=')];a=[x for x in a if x not in n];os.makedirs(a[0],exist_ok=True);main(a[0],a[1],list(map(float,a[2:])),*[int(x[8:]) for x in n])
