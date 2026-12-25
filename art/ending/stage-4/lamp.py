"""The lamp's light and what he takes away from it: blender -b --factory-startup -P lamp.py -- OUT NAMES…
NAMES: still:POSE (the room with its shadows), light:POSE (white room, only the lamp: open, him, arm),
rest:POSE (the room in its colours, only the lamp, its light going on from surface to surface: open, him), wide by default;
tall/still:POSE for the upright pad. POSE can be a second of the film: light:22.00. The bulb is a glowing ball as large as the painted one, inside its shade.
lit.py makes shadow pictures out of light:."""
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy
import blend,poses,path,figure,room as R
ROOM=(-760,-350,2320,1305)              # one pixel is one unit of the painting; its corner lies here
ARM=('arm right','paw right','thumb right')
def gpu(c):
    c.render.engine='CYCLES';q=bpy.context.preferences.addons['cycles'].preferences
    for kind in('OPTIX','CUDA'):
        try:
            q.compute_device_type=kind;q.get_devices()
            for d in q.devices:d.use=d.type==kind
            c.cycles.device='GPU';return
        except TypeError:continue
def main(out,name):
    shape,_,name=name.rpartition('/');shape=shape or 'wide';kind,_,n=name.partition(':');file=f"{out}/{'' if shape=='wide' else shape+'-'}{kind}-{n.replace(' ','-')}"
    s=blend.Stage(shape,town=kind=='still');p=poses.writing(shape,int(n[-1])-1) if n.startswith('write ') else poses.named(n,shape);late=float(n)>poses.CUES['laid'][1] if n[0].isdigit() else n not in('tap','over','pull','slide','page');down=late and not n.startswith('write')
    s.pose(dict(p,lies=(*poses.lying(shape),1.)) if down else p);s.show(dots=3 if late else 0,word=not late);s.open(late,down);s.lever(poses.lever(float(n),shape) if n[0].isdigit() else R.LEVER['on']);c=s.scene;gpu(c)
    v=np.asarray(R.things()['lamp bulb'][0]);mid=v.mean(0);l=bpy.data.lights.new('bulb','POINT');l.shadow_soft_size=float(np.linalg.norm(v-mid,axis=1).max());b=bpy.data.objects.new('bulb',l);c.collection.objects.link(b);b.location=tuple(mid);l.energy=9;l.color=(1,.80,.55) if kind=='still' else (1,1,1)
    bpy.data.objects['lamp bulb'].visible_shadow=False;w=c.world.node_tree;air=next(k for k in w.nodes if k.type=='BACKGROUND') if w else None
    def world(q):
        if air:air.inputs[0].default_value=(*q,1);air.inputs[1].default_value=1
        else:c.world.color=q
    c.cycles.use_adaptive_sampling=False;m=c.render.image_settings
    if kind=='still':
        world((.055,.06,.075));c.cycles.samples=160;c.cycles.use_denoising=True;c.cycles.max_bounces=2;bpy.data.objects['lamp bulb'].color=(1,1,1,1)
        if shape=='wide':w_,h_=1920,1080
        else:w_,h_=1080,1920
        s.lens(path.camera(poses.CUES['lampOff'],w_,h_),w_,h_);m.file_format='JPEG';m.quality=90;s.shot(file+'.jpg')
    else:
        rest=kind=='rest';world((0,0,0));c.cycles.samples=512 if rest else 256;c.cycles.use_denoising=False;c.cycles.max_bounces=6 if rest else 0;c.view_settings.view_transform='Raw';m.file_format='PNG';m.color_mode='BW';m.color_depth='16'
        t=s.plain.node_tree;d=next(k for k in t.nodes if k.type=='BSDF_DIFFUSE');l.energy=4
        if not rest:[t.links.remove(x) for x in list(d.inputs[0].links)];d.inputs[0].default_value=(1,1,1,1)
        him=list(s.groups['Skunky'].objects);s.size(*ROOM[2:]);s.one(*ROOM)
        for o in him:o.visible_camera=False
        for g,casts in(('open',()),('him',him),('arm',[o for o in him if o.name.startswith(ARM)]))[:2 if rest else 3]:
            for o in him:o.visible_shadow=o in casts;o.visible_diffuse=not rest or bool(casts)
            s.shot(f'{file}-{g}.png')
    print('LAMP',shape,name)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];os.makedirs(a[0],exist_ok=True)
    for n in a[1:]:main(a[0],n)
