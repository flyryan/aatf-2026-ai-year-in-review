"""The grey film of the whole scene, with its lights: blender -b --factory-startup -P animate.py -- OUT LETTER WxH TIMES
TIMES: 5.2:9.0:.1,10,12.5 …; writes OUT/LETTER-05.60.jpg"""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy
from mathutils import Matrix,Vector
import blend,poses,path,room as R
from figure import put,along
def times(s):
    out=[]
    for p in s.split(','):
        q=[float(x) for x in p.split(':')];out+=[round(x,2) for x in np.arange(q[0],q[1]+1e-6,q[2])] if len(q)==3 else [q[0]]
    return sorted(set(out))
def aim(o,p,d):o.matrix_world=Matrix.Translation(Vector(p))@Vector(d).to_track_quat('-Z','Y').to_matrix().to_4x4()
class Film(blend.Stage):
    """Everything that changes with the second: at(t) sets it."""
    def __init__(self,shape):
        super().__init__(shape);s=self.scene;t=self.plain.node_tree;n=t.nodes;i=next(k for k in n if k.type=='OBJECT_INFO');d=next(k for k in n if k.type=='BSDF_DIFFUSE');o=next(k for k in n if k.type=='OUTPUT_MATERIAL')
        # An object's alpha says how much it shines by itself: 1 not at all, 0 fully.
        e,m,a=n.new('ShaderNodeEmission'),n.new('ShaderNodeMath'),n.new('ShaderNodeAddShader');m.operation='SUBTRACT';m.inputs[0].default_value=1
        t.links.new(i.outputs['Alpha'],m.inputs[1]);t.links.new(m.outputs[0],e.inputs['Strength']);t.links.new(i.outputs['Color'],e.inputs['Color']);t.links.new(d.outputs[0],a.inputs[0]);t.links.new(e.outputs[0],a.inputs[1]);t.links.new(a.outputs[0],o.inputs[0])
        s.render.engine='BLENDER_EEVEE';s.eevee.taa_render_samples=12;s.view_settings.view_transform='Standard';s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=86
        w=self.scene.world;self.air=next(k for k in w.node_tree.nodes if k.type=='BACKGROUND') if w.node_tree else None
        def light(kind,name,**k):
            l=bpy.data.lights.new(name,kind);x=bpy.data.objects.new(name,l);s.collection.objects.link(x)
            for a,b in k.items():setattr(l,a,b)
            return x
        P=R.things();v=np.asarray(P['lamp bulb'][0]);bulb=v.mean(0);head=np.asarray(P['lamp head'][0]);axis=R.unit(head[-40:].mean(0)-head[:40].mean(0));self.lamp=light('SPOT','lamp',spot_size=2.3,spot_blend=.5,shadow_soft_size=.02,color=(1,.80,.52));aim(self.lamp,bulb+axis*.03,axis)
        self.fill=light('POINT','lamp round about',shadow_soft_size=.1,color=(1,.78,.5));self.fill.location=tuple(bulb+axis*.12-R.ahead*.12);self.fill.data.use_shadow=False
        g=np.asarray(P['glass'][0]);c=g.mean(0);q=R.unit(np.cross(g[14]-g[0],g[-1]-g[0]));q=q if q@R.ahead<0 else -q;self.tube=light('AREA','tube',shape='RECTANGLE',size=.24,size_y=.18);aim(self.tube,c+q*.03,q)
        self.night=light('AREA','night',shape='RECTANGLE',size=1.1,size_y=1.4,color=(.45,.62,1.));aim(self.night,(1.60,-.67,.77),(-1,0,-.15))
        self.sun=light('SUN','burst',angle=math.radians(2*R.room['burst']['soft']));aim(self.sun,(0,0,3),-R.sky(R.room['burst']['across'],R.room['burst']['high']))
        # Last year's leaf: paper, its print and the red word, bent together over the fold on the left.
        W,H=R.room['pad'][shape]['size'];self.leaf=[]
        for x in [None]+[x for x in list(self.groups['Pad'].objects) if x.name.startswith('print')]+list(self.word):
            if x is None:box,name,col=(0,0,W,H),'leaf turning',(.95,.93,.87,1)
            else:
                o,ex,ey=R.page(shape);m=ex@ex;q=np.array([v.co[:] for v in x.data.vertices])-o;box=((q@ex/m).min(),(q@ey/m).min(),(q@ex/m).max(),(q@ey/m).max());name,col=x.name+' of the leaf',tuple(x.color)
            n=24 if x is None else 8;u=np.linspace(box[0],box[2],n+1)/W;V=[R.on_page(shape,a*W,y,.02) for y in(box[1],box[3]) for a in u];y=self.mesh(name,V,[(i,i+1,n+2+i,n+1+i) for i in range(n)],True,'Pad');y.color=col;self.leaf.append((y,u,box,x is not None))
        for x in self.word:x.hide_render=True
        self.mark=[self.copy(x,-.0002) for x in self.word]
        v,f=blend.F.bodies()['disc'];self.spots=[self.mesh('spot %d'%i,v,f,True,'Pad') for i in range(3)]
        for x in self.dots:x.hide_render=True
        for x in self.spots:x.color=(.80,.13,.12,1)
        # A burst: sparks on a ball, far away behind the town.
        rng=np.random.default_rng(5);V,Q=[],[];a,b=blend.F.bodies()['ball'];small=R.ball(np.zeros(3),.035,3)
        for k in range(150):
            p=rng.normal(size=3);p/=np.linalg.norm(p);p*=rng.uniform(.72,1)
            for z in(1,.86,.7):o0=len(V);V+=list(np.asarray(small[0])*z+p*z);Q+=[tuple(o0+j for j in q) for q in small[1]]
        self.star=self.mesh('star',V,Q,False,'Outside')
        for x in self.groups['Outside'].objects:x.visible_shadow=False
    def copy(self,x,dz):
        y=x.copy();y.data=x.data.copy();y.name=x.name+' of the leaf' if dz>0 else 'pressed';self.groups['Pad'].objects.link(y);self.lift(y,dz);return y
    def lift(self,x,dz):
        for v in x.data.vertices:v.co.z+=dz
    def at(self,t,w,h):
        s=poses.scene(t);shape=self.shape;p=poses.act(t,shape);self.pose(p);self.lever(poses.lever(t,shape));c=path.camera(t,w,h);self.lens(c,w,h);level,name,size,seen,since=s['burst'];col=poses.COLORS[name];on=s['lamp'];year=s['tube']=='year'
        self.lamp.data.energy=6.5*on;self.fill.data.energy=1.6*on;self.night.data.energy=3.5;wake=poses.ease(poses.CUES['keys'],poses.CUES['keys']+.4,t)
        self.tube.data.energy=1.2 if s['tube']=='film' else (2.6+2.*math.exp(-max(0,t-poses.CUES['digit']['lands'])/.6)*(s['year']==2027))*wake if year else 0;self.tube.data.color=(.6,.75,1) if s['tube']=='film' else (1,.76,.38)
        seen_=s['burst'][3];self.sun.data.energy=5.5*level*size*(1 if seen_ else .8);self.sun.data.color=col
        k=np.array((.20,.17,.14))*on+np.array((.045,.06,.10))*(1-on)+np.array(col)*.05*level
        if self.air:self.air.inputs[0].default_value=(*k,1);self.air.inputs[1].default_value=1
        else:self.scene.world.color=tuple(k)
        for o in self.groups['Outside'].objects:
            if o.name=='sky':o.color=(*(np.array((.05,.08,.17))+np.array(col)*.09*level*seen_),.0)
            elif o.name.startswith('town'):o.color=(*(np.array((.03,.045,.09))+np.array(col)*.03*level*seen_),.0)
        b=R.room['burst'];d=b['close'][shape] if c['at']=='close' else b['seen'][shape];self.star.hide_render=not(seen_ and level>.02)
        if not self.star.hide_render:
            grow=1-math.exp(-since/.30);r=125*math.tan(math.radians(8.5))*size*(.75 if c['at']=='close' else 1)*(.25+.75*grow);q=c['pos']+R.sky(d['across'],d['high'])*125-R.up*2.2*since*since*.6
            self.star.matrix_world=Matrix(put(q,np.eye(3),(r,r,r)).tolist());self.star.color=(*(np.array(col)*min(1.,level*1.3)),0)
        g=next(o for o in self.groups['Things'].objects if o.name=='glass');g.color=(.36,.48,.66,.1) if s['tube']=='film' else ((1*wake,.72*wake,.30*wake,.05) if s['year']==2027 else (.62*wake,.60*wake,.55*wake,.1)) if year else (.05,.06,.08,1)
        # The leaf goes over the fold and stays open on the left, its blank back up.
        a=s['leaf'];c_=poses.carried(shape,a);k=np.linspace(0,1,len(c_));W=R.room['pad'][shape]['size'][0];side=np.gradient(c_*np.array([R.room['pad'][shape]['wide'],1]),axis=0);side=np.stack([-side[:,1],side[:,0]],1);side/=np.linalg.norm(side,axis=1)[:,None];wide=R.room['pad'][shape]['wide']
        for x,u,box,ink in self.leaf:
            x.hide_render=bool(a>=1)
            if a>=1:continue
            px,pz=[np.interp(u,k,c_[:,i]+(.0012*side[:,i]/(wide if i==0 else 1) if ink else 0)) for i in(0,1)]
            for i,q in enumerate([R.on_page(shape,e*W,y,z) for y in(box[1],box[3]) for e,z in zip(px,pz)]):x.data.vertices[i].co=tuple(q)
            x.data.update()
        self.scene.objects['leaf open'].hide_render=bool(a<1)
        for x in self.mark:x.hide_render=bool(s["word"]<.02);x.color=(*(np.array((.95,.93,.87))*(1-.42*s['word'])),1)
        for i,x in enumerate(self.spots):
            n=s['dots'][i];x.hide_render=bool(n<=0);px,py=R.dots(shape)[i];r=(12.4 if shape=='wide' else 10.4)*R.room['pad'][shape]['wide']/R.room['pad'][shape]['size'][0]*(.25+.75*n);x.matrix_world=Matrix(put(R.on_page(shape,px,py,R.room['pad']['thick']+.0004),np.eye(3),(r,r,.0008)).tolist())
        return c
if __name__=='__main__':
    out,letter,size,when=sys.argv[sys.argv.index('--')+1:][:4];w,h=map(int,size.split('x'));f=Film('tall' if w/h<path.TALL else 'wide');os.makedirs(out,exist_ok=True)
    for t in map(float,times(when)):f.at(t,w,h);f.shot(f'{out}/{letter}-{t:05.2f}.jpg')
    print('FILM',letter,len(times(when)),'pictures')
