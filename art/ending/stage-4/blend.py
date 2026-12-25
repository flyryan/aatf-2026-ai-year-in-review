"""Room and figure in Blender, for the scripts beside this one (blender -b --factory-startup -P …).
   Stage(shape) builds the solids, .pose(dict) sits him down, .one(x,y,w,h) is camera 1 with this part
   of the painting, .free(place,towards,wide) any other camera, .clay(file), .marks(file) and
   .light(file,…) take the picture. marks.py turns the marks into a line drawing."""
import bpy,math,os,sys
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import room as R,figure as F,moves
from mathutils import Matrix,Vector
GREY=(.62,.60,.57)
COLOR={'wall':(.66,.66,.68),'floor':(.45,.42,.40),'window':(.80,.80,.80),'desk':(.60,.47,.36),'lamp':(.75,.62,.32),'monitor':(.42,.47,.54),'glass':(.13,.16,.20),'keys':(.80,.78,.70),
 'pad':(.95,.93,.87),'pad cover':(.35,.20,.15),'leaf':(.80,.76,.67),'print':(.12,.11,.13),'red':(.80,.13,.12),'stool':(.55,.40,.28),'scarf':(.52,.10,.10),'eye':(.05,.05,.05),'nose':(.05,.05,.05),
 'arm left':(.86,.24,.20),'paw left':(.86,.24,.20),'thumb left':(1.,.62,.55),'arm right':(.20,.38,.86),'paw right':(.20,.38,.86),'thumb right':(.55,.72,1.),'pencil':(.95,.55,.10),'pencil tip':(.75,.05,.05),
 'leg left':(.60,.44,.42),'foot left':(.60,.44,.42),'leg right':(.42,.47,.60),'foot right':(.42,.47,.60),'quiff':(.92,.92,.90),'town':(.36,.42,.52),'sky':(.50,.58,.70)}
def color(n):
    for k in sorted(COLOR,key=len,reverse=True):
        if n.startswith(k):return (*COLOR[k],1)
    return (*GREY,1)
class Stage:
    def __init__(self,shape='wide',town=True):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.shape=shape;self.scene=s=bpy.context.scene;self.root={}
        self.groups={n:bpy.data.collections.new(n) for n in('Room','Things','Pad','Skunky','Outside')}
        for c in self.groups.values():s.collection.children.link(c)
        self.plain=self.paint('clay')
        for n,(v,q,smooth) in R.parts(shape).items():
            g='Pad' if n.startswith(('pad','leaf')) else 'Room' if n.startswith(('wall','floor','window','desk')) else 'Things'
            self.mesh(n,v,q,smooth,g)
        self.words()
        if town:self.town()
        self.unit={k:self.raw('unit '+k,v,q,True) for k,(v,q) in F.bodies().items()};self.him={}
        self.cam=bpy.data.objects.new('camera',bpy.data.cameras.new('camera'));s.collection.objects.link(self.cam);s.camera=self.cam
        self.cam.data.clip_start=.01;self.cam.data.clip_end=500;self.cam.data.sensor_width=36
        r=s.render;r.dither_intensity=0;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGB';s.view_settings.view_transform='Standard'
        w=bpy.data.worlds.new('air');s.world=w;w.color=(.5,.5,.5)
    def paint(self,name):
        """One material for all: the object's own colour, diffuse."""
        m=bpy.data.materials.new(name);t=m.node_tree;t.nodes.clear();i=t.nodes.new('ShaderNodeObjectInfo');d=t.nodes.new('ShaderNodeBsdfDiffuse');o=t.nodes.new('ShaderNodeOutputMaterial')
        t.links.new(i.outputs['Color'],d.inputs[0]);t.links.new(d.outputs[0],o.inputs[0]);return m
    def raw(self,name,v,q,smooth):
        m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,k)) for k in q]);m.validate();m.materials.append(self.plain)
        if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
        return m
    def mesh(self,name,v,q,smooth,group):
        o=bpy.data.objects.new(name,self.raw(name,v,q,smooth));self.groups[group].objects.link(o);o.color=color(name);return o
    def plate(self,name,x0,y0,x1,y1,z=None):
        z=(R.room['pad']['thick'] if z is None else z)+.0006;on=lambda x,y:R.on_page(self.shape,x,y,z)
        return self.mesh(name,[on(x0,y1),on(x1,y1),on(x1,y0),on(x0,y0)],[(0,1,2,3)],False,'Pad')
    def words(self):
        """What is on the pad, as bars: line, print, last year's word, three dots."""
        p=R.room['pad'][self.shape];w,h=p['size'];x,y,s=p['line'];k=s/127;tall=self.shape=='tall';M=31 if tall else 51
        self.plate('print line',M,105,w-M,108);self.plate('print head',M+65,52,M+(220 if tall else 330),84 if tall else 76)
        for i,b in enumerate([(26,166,245,230),(38,250,300,313)] if tall else [(48,168,250,234),(272,168,415,234),(440,168,520,234)]):self.plate('print %d'%i,*b)
        cuts=(0,51,123,189,243,321,368,397,465);self.word=[self.plate('red word %d'%i,x+a*k,y-(95 if i in(0,3,7) else 62)*k,x+(b-8)*k,y-(60*k if i==7 else 0)) for i,(a,b) in enumerate(zip(cuts,cuts[1:]))]
        self.dots=[self.plate('red dot %d'%i,a-12*k,b-12*k,a+12*k,b+12*k) for i,(a,b) in enumerate(R.dots(self.shape))]
    def town(self):
        """Far away, so that the skyline is right: we are high up, the roofs lie below the eye."""
        rng=np.random.default_rng(3);x=60.
        for i in range(60):
            y=-70+i*2.6+rng.uniform(-.6,.6);far=x+rng.uniform(0,30);top=.45-far*math.tan(math.radians(rng.choice([4,6,8,10,11,12,2])+rng.uniform(-1,1)))
            self.mesh('town %d'%i,*R.block((far,y,-40),(far+4,y+rng.uniform(2,4.2),top)),False,'Outside')
        self.mesh('sky',[(140,-600,-90),(140,1500,-90),(140,1500,700),(140,-600,700)],[(0,1,2,3)],False,'Outside')
    def pose(self,p,missing=None):
        for n,(kind,m) in moves.body(p,missing).items():
            o=self.him.get(n)
            if not o:
                o=self.him[n]=bpy.data.objects.new(n,self.unit[kind]);self.groups['Skunky'].objects.link(o);o.color=color(n);o.rotation_mode='QUATERNION'
            o.matrix_world=Matrix(m.tolist())
    def lever(self,a):
        """The lamp's lever, leaning a degrees to the right."""
        m=bpy.data.objects['lamp lever'].data;m.vertices.foreach_set('co',np.asarray(R.lever(a)[0],float).ravel());m.update()
    def show(self,**on):
        """show(Skunky=False,word=True,dots=0): what is in the picture."""
        for n,v in on.items():
            for i,o in enumerate(self.word if n=='word' else self.dots if n=='dots' else self.groups[n].objects):o.hide_render=o.hide_viewport=not(v if n!='dots' else i<v)
    def open(self,leaf,lies=False,half=None):
        """Last year's leaf: open on the left or not there yet, or half over; and does the pencil lie on it?"""
        import poses
        for n in('pencil lying','leaf half'):
            if n in bpy.data.objects:bpy.data.objects.remove(bpy.data.objects[n])
        o=bpy.data.objects['leaf open'];o.hide_render=o.hide_viewport=not leaf
        if lies:
            a,b=poses.lying(self.shape);v,q=F.bodies()['limb'];m=F.along(a+(b-a)*.14,b,.0062);self.mesh('pencil lying',v@m[:3,:3].T+m[:3,3],q,True,'Pad')
            for n in('pencil','pencil tip'):
                if n in self.him:self.him[n].hide_render=True
        elif 'pencil' in self.him:
            for n in('pencil','pencil tip'):self.him[n].hide_render=False
        if half is not None:self.mesh('leaf half',*self.sheet(half),True,'Pad')
    def sheet(self,a,m=8):
        """Last year's leaf on its way: corners and faces."""
        import poses
        w,h=R.room['pad'][self.shape]['size'];c=poses.carried(self.shape,a);n=len(c);v=[R.on_page(self.shape,x*w,h*j/m,z) for j in range(m+1) for x,z in c]
        return v,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(m) for i in range(n-1)]
    def size(self,w,h):r=self.scene.render;r.resolution_x,r.resolution_y=int(w),int(h);r.resolution_percentage=100
    def one(self,x,y,w,h):
        """Camera 1, the painting from (x,y), w by h of its units."""
        big=max(w,h);d=self.cam.data;d.type='PERSP';d.sensor_fit='AUTO';d.lens=R.f/big*36
        d.shift_x=(x+w/2-R.cx)/big;d.shift_y=(R.horizon-(y+h/2))/big
        self.cam.matrix_world=Matrix.Translation(Vector(R.eye))@Vector(R.ahead).to_track_quat('-Z','Y').to_matrix().to_4x4()
    def free(self,m,lens):
        """Any camera: its 4x4 matrix and its lens for a sensor as wide as the longer side is 36."""
        d=self.cam.data;d.type='PERSP';d.sensor_fit='AUTO';d.lens=lens;d.shift_x=d.shift_y=0;self.cam.matrix_world=Matrix(np.asarray(m).tolist())
    def lens(self,c,w,h):
        """A camera of path.py for a w by h picture."""
        big=max(w,h);d=self.cam.data;d.type='PERSP';d.sensor_fit='AUTO';d.lens=c['f']/big*36;d.shift_x=(w/2-c['ox'])/big;d.shift_y=(c['oy']-h/2)/big
        m=np.eye(4);m[:3,0],m[:3,1],m[:3,2]=c['R'][0],c['R'][1],-c['R'][2];m[:3,3]=c['pos'];self.cam.matrix_world=Matrix(m.tolist());self.size(w,h)
    def shot(self,file):self.scene.render.filepath=os.path.abspath(file);bpy.ops.render.render(write_still=True)
    def clay(self,file):
        s=self.scene;s.render.engine='BLENDER_WORKBENCH';h=s.display.shading;h.light='STUDIO';h.color_type='OBJECT';h.show_cavity=True;h.cavity_type='BOTH';h.cavity_ridge_factor=.6;h.cavity_valley_factor=1.2
        h.show_shadows=False;h.show_object_outline=False;h.show_specular_highlight=False;s.display.render_aa='16';s.view_settings.view_transform='Standard';self.shot(file)
    def marks(self,file):
        """Two flat pictures without soft edges: which body, and which way its surface looks."""
        s=self.scene;s.render.engine='BLENDER_WORKBENCH';h=s.display.shading;h.show_cavity=h.show_shadows=h.show_object_outline=h.show_specular_highlight=False;s.display.render_aa='OFF';s.view_settings.view_transform='Raw'
        keep={o:tuple(o.color) for o in s.objects if o.type=='MESH'}
        # Parts of one limb count as one body.
        ids={}
        for o in keep:
            k=o.name.rsplit(' ',1)[0] if o.name.startswith(('tail','town','window','wall','lamp bar','lamp plate','lamp cord')) else ' '.join(o.name.split(' ')[:2]) if o.name.startswith(('arm','leg')) else 'body' if o.name in('hips','belly','chest') else 'quiff' if o.name.startswith('quiff') else o.name
            i=ids.setdefault(k,len(ids)+1);o.color=((i*67%251)/255,(i*149%241)/255,(i*29%239)/255,1)
        h.light='FLAT';h.color_type='OBJECT';self.shot(file+'-body.png')
        h.light='MATCAP';h.studio_light='check_normal+y.exr';h.color_type='SINGLE';h.single_color=(1,1,1);self.shot(file+'-face.png')
        for o,c in keep.items():o.color=c
        s.view_settings.view_transform='Standard'
