"""Guides for the painters: clay and marks of every key picture.
blender -b --factory-startup -P guides.py -- OUT [names]; then python marks.py makes the lines."""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy
import blend,poses,path,room as R
BIG=(-330,-160,1890,1063)               # what a wide room picture can ever show, in the painting's units
ROOM=['empty','tap','over','pull','slide','page','glance','to the lamp','over the lever','lamp','pulled','shove','front','window','about','keys','asleep']
BEFORE=('tap','over','pull','slide','page')  # last year's leaf is not turned yet
ABOVE=['above-leaf','above-half','above-turned','above-smooth','above-write-1','above-write-2','above-write-3','above-lay']
CLOSE=['close-wide','close-43','close-tall']
OFF=('pulled','shove','front','window','about','keys','asleep')   # the lamp is out
leans=lambda n:R.LEVER['off' if n in OFF else 'on']
def main(out,names):
    s=blend.Stage('wide')
    for n in names or ROOM+ABOVE+CLOSE+['plan']:
        f=out+'/'+n.replace(' ','-');n=n.replace('-lamp',' lamp').replace('to-the','to the').replace('over-the-lever','over the lever');miss=[]
        if n in ROOM:
            s.show(Skunky=n!='empty',dots=0 if n in BEFORE else 3,word=n in BEFORE);s.open(n not in BEFORE,n not in BEFORE)
            s.lever(leans(n))
            if n!='empty':s.pose(poses.named(n),miss)
            take=lambda w,h:(s.size(w,h),s.one(*BIG));w,h=2720,1530
        elif n in ABOVE:
            k=n[6:];i=int(k[-1])-1 if k[-1].isdigit() else -1;p=poses.writing('wide',i) if i>=0 else poses.POSE[dict(half='half leaf',turned='turned leaf').get(k,k)]
            if k=='lay':p=dict(p,lies=(*poses.lying('wide'),1.))
            s.pose(p,miss);s.show(Skunky=True,dots=i+1 if i>=0 else 3 if k=='lay' else 0,word=k=='leaf');s.open(k not in('leaf','half'),False,.5 if k=='half' else None)
            c=path.camera(11.9,1920,1080);take=lambda w,h:s.lens({**c,'f':c['f']*w/1920/1.45,'ox':w/2+(c['ox']-960)*w/1920/1.45,'oy':h/2+(c['oy']-540)*h/1080/1.45},w,h);w,h=1920,1080
        elif n in CLOSE:
            s.pose(poses.POSE['sill'],miss);s.show(Skunky=True,dots=3,word=False);s.open(True,True);w,h={'wide':(1920,1080),'43':(1440,1080),'tall':(1080,1920)}[n[6:]];take=lambda a,b:s.lens(path.camera(34,a,b),a,b)
        else:continue
        print('GUIDE',n,miss);take(w,h);s.clay(f+'.png');take(w*2,h*2);s.marks(f)
PLAN=(.55,-.72,2.5,1.75)                # middle and size of the plan in metres
# The second each pose belongs to, for the film's own framing in every shape.
WHEN={**dict(tap=4.9,over=5.45,pull=5.6,slide=6.0,page=6.8,glance=20.4,lamp=poses.AT['lamp'],shove=22.9,front=23.3,window=24.35,about=38.8,keys=40.1),'to the lamp':21.4}
SHAPES=dict(w=(1920,1080),f=(1440,1080),u=(1080,1920))
def framed(out,names):
    for shape in('wide','tall'):
        s=blend.Stage(shape)
        for l,(w,h) in SHAPES.items():
            if (w/h<path.TALL)!=(shape=='tall'):continue
            for n in names or WHEN:
                t=WHEN[n];s.pose(poses.act(t,shape));s.lever(poses.lever(t,shape));k=poses.scene(t);s.show(dots=sum(x>0 for x in k['dots']),word=k['leaf']<.5);s.open(k['leaf']>=1,poses.CUES['laid'][1]<t);c=path.camera(t,w,h);s.lens(c,w,h);s.clay(f'{out}/{l}-{n}.png');s.lens({**c,'f':c['f']*2,'ox':c['ox']*2,'oy':c['oy']*2},w*2,h*2);s.marks(f'{out}/{l}-{n}');print('FRAMED',l,n)
def lights(out,names):
    """The same pictures with the film's light: by the lamp, and dark, before the first burst."""
    import animate
    f=animate.Film('wide')
    for n in names or ('page','glance','to the lamp','lamp','pull','slide','shove','front'):
        n=n.replace('-lamp',' lamp').replace('to-the','to the')
        for name,t in(('lit',5.0 if n in BEFORE else 19.5),('night',22.6)):
            f.at(t,1920,1080);p=poses.named(n);f.lever(leans(n))
            if n not in BEFORE:p=dict(p,lies=(*poses.lying('wide'),1.))
            f.pose(p);f.size(1920,1080);f.one(*BIG);f.shot(f"{out}/{n.replace(' ','-')}-{name}.jpg")
        print('LIT',n)
def plan(out):
    """From straight above: he at K, half way, at P, half way back, at the window, asleep."""
    s=blend.Stage('wide',town=False)
    for o in s.groups['Room'].objects:
        if o.name.startswith(('wall','window')) and 'low' not in o.name and 'board' not in o.name and 'back' not in o.name:o.hide_render=True
    d=s.cam.data;d.type='ORTHO';d.sensor_fit='AUTO';d.ortho_scale=PLAN[2];s.cam.matrix_world=blend.Matrix.Translation((PLAN[0],PLAN[1],6));d.shift_x=d.shift_y=0
    for n in('tap','slide','page','write','lamp','front','window'):
        s.show(dots=0 if n in BEFORE else 3,word=n in BEFORE);s.open(n not in BEFORE,n in('lamp','front','window'));s.lever(leans(n));s.pose(poses.named(n));s.size(1250,875);s.clay(out+'/plan-'+n+'.png')
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];os.makedirs(a[0],exist_ok=True)
    if a[1:]==['plan']:plan(a[0])
    elif a[1:2]==['framed']:framed(a[0],a[2:])
    elif a[1:2]==['lights']:lights(a[0],a[2:])
    elif a[1:]==['blend']:
        s=blend.Stage('wide');s.pose(poses.POSE['page']);s.size(1920,1080);s.one(*BIG);bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a[0]+'/room.blend'),compress=True)
    else:main(a[0],a[1:])
