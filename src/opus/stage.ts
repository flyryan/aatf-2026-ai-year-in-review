import {type Camera,InstancedMesh,Source,RedFormat,WebGLRenderer,PerspectiveCamera,OrthographicCamera,Scene,Group,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,
  ClampToEdgeWrapping,DepthTexture,UnsignedIntType,NearestFilter,Texture,CanvasTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,
  Matrix4,Vector2,Vector3,Vector4,Color,NoBlending,type BufferGeometry,type Material,type Object3D} from 'three'
import {mix,sat,rand} from '../stage/math.ts'
import {type Art,bitmap as picture} from './art.ts'
import {compile,proof,send,type Step,type View as Part} from '../overture/shaders.ts'
import {inBytes} from '../overture/bytes.ts'
import {safari} from '../overture/paint.ts'
import {world,paper,caster,lighting,type Paper,type World} from './paper.ts'
import {Sheets,stock} from './kit.ts'
import {Land,folding,creases,drape,road,river,ribbon,ground,page,hill} from './land.ts'
import {House,School,Bakery,Bridge,Pine,Ball,crescent,Train,railway,puff,rise,lots,cottages,shrubs,place,greens,fir,spring,teal,type Inks} from './town.ts'
import {Weather} from './weather.ts'
import {Glider} from './glider.ts'
import {pencil,long} from './pencil.ts'
import {nib,rows} from './words.ts'
import {Downpour,Line,Someone} from './written.ts'
import {running,writing} from './gait.ts'
import {Lens,range,type Look} from './lens.ts'
import {away,bump,ramp,snap,track} from './clock.ts'
import {depot,leaves,poem,railAt,ride} from './berth.ts'
import {Arrival,type Next} from './arrival.ts'
import {Reach,type Seat} from './reach.ts'

export type View={eye:Vector3,at:Vector3,fov:number,roll:number,look:Look,plate:number,wood?:boolean,pencil?:boolean,lot?:number,thread?:[number,number],beat?:number,
  // The arm he holds out: the moment, and where he sits in the picture.
  arm?:{b:number,seat:Seat},
  // For the room. A piece of a larger picture: its size, then where the piece
  // is. Nothing but the paper. A second look at a moment already drawn.
  piece?:[number,number,number,number,number,number],bare?:boolean,again?:boolean,dim?:number,
  // How far it sees, where that has to be further than in the film.
  range?:number}
// Every word of the poem can have a clock of its own, in the poem's beats, so
// that it folds away and back up by itself. The film leaves them all out.
export type Parts={
  hill?:number,house?:number,light?:number,road?:number,bridge?:number,school?:number,shop?:number,tree?:number,moon?:number,
  rain?:number,stop?:number,snow?:number,river?:number,train?:number,line?:number,
  // How far the house is folded down, how much of the snow is left, and where
  // the train is when it isn't leaving.
  tuck?:number,melt?:number,run?:(b:number)=>number
}
const tiles=['hill','home','roof','tree','water','moon'] as const
const texture=(image:HTMLImageElement|HTMLCanvasElement,aniso:number)=>{
  const t=image instanceof HTMLCanvasElement?new CanvasTexture(image):new Texture(image)
  t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=aniso;t.needsUpdate=true
  return t
}
// Lines stand in for the handwriting until the scans are on disk.
function scrawl(){
  const c=document.createElement('canvas');c.width=c.height=1024
  const g=c.getContext('2d')!;g.fillStyle='#fff';g.fillRect(0,0,1024,1024);g.fillStyle='#000';g.font='700 46px Caveat'
  for(let i=0;i<22;i++)g.fillText('the hills are only words about the hills and nobody has seen them '.slice(i),0,(i+.8)*46.5)
  return c
}

// Where the moon's thread is tied: on its back, over the middle of its weight.
const tie=[-.62,2.05,0] as const
// Where the poem stands on the page: left edge, top, width, height.
export const verseAt=new Vector4(...poem)
export const onPage=(row:number,x:number)=>new Vector3(verseAt.x+x*verseAt.z,.02,verseAt.y+(row+.72)*verseAt.w/rows)
export class Stage{
  readonly renderer:WebGLRenderer
  readonly scene=new Scene()
  readonly camera=new PerspectiveCamera(30,1,.12,range)
  readonly u:World
  readonly lens:Lens
  readonly plate:CanvasTexture
  readonly verse:CanvasTexture
  readonly verseRows=new Vector4(0,0,0,1)
  private sun=new OrthographicCamera(-23,23,17,-17,1,90)
  private shadow:WebGLRenderTarget
  private cast=caster()
  readonly backdrop:Mesh<PlaneGeometry,ShaderMaterial>
  private textures:Texture[]=[]
  readonly inks:Inks
  readonly scans:Texture[]=[]
  private land!:Land
  private loose=false
  private standing:[Object3D,number][]=[]
  readonly sheets:Mesh[]=[]
  private sheet!:Paper
  home!:House
  school!:School
  bakery!:Bakery
  cottages!:House[]
  bridge!:Bridge
  tree!:Pine
  readonly pines:Pine[]=[]
  readonly balls:Ball[]=[]
  readonly moon=new Group()
  private moonFace!:Paper
  private roadway!:Paper
  private water!:Paper
  strips!:Mesh[]
  private weather!:Weather
  private reach?:Reach
  glider!:Glider
  private pencil!:Group
  private wood!:Paper
  private smoke:Mesh[]=[]
  private thread!:Mesh
  private idle=0
  private downpour!:Downpour
  private lines!:Line[]
  private someone!:Someone
  private writer!:Someone
  private roll!:Mesh
  private train!:Train
  private rails!:Mesh<BufferGeometry,Paper>
  private steam:Mesh[]=[]
  private rule!:Paper
  caret!:Mesh
  readonly arrival?:Arrival
  desk!:Mesh<PlaneGeometry,ShaderMaterial>
  private painted={value:0}
  private beyond={value:60}
  private lensSize={value:new Vector2()}
  // The film's camera, how much of its painted desk to show, and how dark the room is.
  readonly thrown={film:{value:new Matrix4()},shown:{value:0},dim:{value:1}}
  private building:Generator<void>
  constructor(readonly canvas:HTMLCanvasElement,context:WebGL2RenderingContext,art:Art,plate:HTMLCanvasElement,verse:HTMLCanvasElement,master:boolean,next?:Next,room=false){
    this.renderer=new WebGLRenderer({canvas,context,alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    const aniso=Math.min(8,this.renderer.capabilities.getMaxAnisotropy())
    const u=this.u=world()
    if(room)Object.assign(u,{chosen:{value:new Vector4()},leaning:{value:new Vector3(1,0,-9)},chosenAt:{value:new Vector3()}})
    this.lens=new Lens(this.renderer,master)
    const depth=new DepthTexture(2048,2048,UnsignedIntType);depth.minFilter=depth.magFilter=NearestFilter
    this.shadow=new WebGLRenderTarget(2048,2048,{depthTexture:depth})
    u.shadow.value=depth
    this.renderer.autoClear=true
    this.renderer.setClearColor(new Color(0,0,0),1)
    const own=(name:string)=>{const t=texture(art[name]??scrawl(),aniso);t.format=RedFormat;this.textures.push(t);return t}
    const scan={hill:own('writing-hill'),home:own('writing-home'),roof:own('writing-roof'),tree:own('writing-tree'),
      water:own('writing-water'),moon:own('writing-moon')}
    tiles.forEach((k,i)=>{scan[k].userData.tile=i;this.scans.push(scan[k])})
    const ink=this.inks={
      home:()=>paper(u,{writing:scan.home,scale:1/3.4}),roof:()=>paper(u,{writing:scan.roof,scale:1/3.4}),
      tree:()=>paper(u,{writing:scan.tree,scale:1/3.2}),moon:()=>paper(u,{writing:scan.moon,scale:1}),plain:()=>paper(u)
    } satisfies Inks
    this.verse=new CanvasTexture(verse);this.verse.anisotropy=aniso;this.verse.minFilter=LinearMipmapLinearFilter;this.verse.generateMipmaps=true
    this.plate=new CanvasTexture(plate);this.plate.generateMipmaps=false;this.plate.minFilter=LinearFilter
    // Whatever is behind the paper: the studio, with Skunky in it.
    this.backdrop=new Mesh(new PlaneGeometry(),new ShaderMaterial({
      depthTest:false,depthWrite:false,blending:NoBlending,uniforms:{plate:{value:this.plate},far:{value:40},dim:{value:1},part:{value:new Vector4(1,1,0,0)}},
      vertexShader:'uniform vec4 part;varying vec2 at;void main(){at=uv*part.xy+part.zw;gl_Position=vec4(position.xy*2.,.9999,1.);}',
      fragmentShader:'uniform sampler2D plate;uniform float far;uniform float dim;varying vec2 at;void main(){gl_FragColor=vec4(texture2D(plate,at).rgb*dim,far);}'
    }))
    this.backdrop.frustumCulled=false;this.backdrop.renderOrder=-100;this.scene.add(this.backdrop)
    if(next){this.arrival=new Arrival(u,next);this.scene.add(this.arrival.root)}
    this.building=this.build({art,aniso,scan,ink,own})
  }
  // Folding the whole town takes a tenth of a second. It is done a piece at a
  // time while another scene is playing, or all at once after a jump.
  grow(){return !this.building.next().done}
  ready(){while(this.grow());}
  private *build({art,aniso,scan,ink,own}:{art:Art,aniso:number,scan:Record<'hill'|'home'|'roof'|'tree'|'water'|'moon',Texture>,ink:Inks,own:(name:string)=>Texture}):Generator<void>{
    const {u}=this
    const green=stock(0x8fbb7c,0x2f6244)
    this.land=new Land(green,yield* folding(green))
    this.sheet=paper(u,{writing:scan.hill,scale:1/8.6,fold:.55,page:{verse:this.verse,at:verseAt,lines:this.verseRows}})
    this.sheets.push(new Mesh(this.land.geometry,this.sheet));this.add(this.sheets[0])
    yield
    const under=new Sheets();under.board([[-page.w/2,-.05,page.d/2],[page.w/2,-.05,page.d/2],[page.w/2,-.05,-page.d/2],[-page.w/2,-.05,-page.d/2]],.03,stock(0xfbf0d4,0xfbf0d4))
    this.sheets.push(new Mesh(under.geometry(),ink.plain()),new Mesh(creases().geometry(),ink.plain()))
    this.add(this.sheets[1]);this.add(this.sheets[2],false)

    yield
    const table=texture(art.desk,aniso);this.textures.push(table)
    this.desk=new Mesh(new PlaneGeometry(150,84.4),new ShaderMaterial({uniforms:{...u,wood:{value:table},plate:{value:this.plate},painted:this.painted,screen:this.lensSize,beyond:this.beyond,...('chosen' in u?this.thrown:{})},defines:'chosen' in u?{ROOM:1}:{},vertexShader:`
      varying vec2 at;varying vec3 w;varying float far;void main(){at=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;far=length(v.xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform sampler2D wood;uniform sampler2D plate;uniform float beyond;uniform float painted;uniform vec2 screen;
      varying vec2 at;varying vec3 w;varying float far;${lighting}
      #ifdef ROOM
      uniform mat4 film;uniform float shown;uniform float dim;uniform float lantern;
      #endif
      void main(){
        vec3 n=vec3(0.,1.,0.),l=lightAt(w,n);
        if(painted>.5){
          // The painted desk is already lit. It only takes the shadows and
          // the light that the town throws on it.
          vec3 open=mix(bounce,sky,1.)+sunlight*smoothstep(-.02,1.,sun.y)*1.08;
          float here=smoothstep(34.,17.,length(w.xz-vec2(2.,0.)));
          vec3 c=texture2D(plate,gl_FragCoord.xy/screen).rgb*mix(vec3(1.),clamp(l/open,.34,2.6),here);
          gl_FragColor=vec4(c,min(far,beyond));return;
        }
        #ifdef ROOM
        // Only the bare wood in the middle of the painting: its lamp and its
        // pencils lie flat. It is laid end to end as far as the dark goes.
        vec2 grain=(w.xz-vec2(4.,4.))/vec2(104.,-56.)+.5,bare1=vec2(.66,.64);
        vec3 c=textureGrad(wood,vec2(.14,.03)+bare1*(1.-abs(mod(grain,2.)-1.)),dFdx(grain)*bare1,dFdy(grain)*bare1).rgb*mix(vec3(.86,.92,.98),vec3(1.35,1.08,.82),clamp(lantern*2.-1.,0.,1.));
        // A pool of light on a desk in a dark room. When the set is on show,
        // the film's painted desk is thrown on it from where the camera is.
        float pool=smoothstep(58.,16.,length((w.xz-vec2(2.,0.))*vec2(.86,1.)));
        c*=l*.92;
        vec4 q=film*vec4(w,1.);vec2 p=q.xy/max(q.w,.001)*.5+.5;
        vec2 e=min(p,1.-p)*vec2(1.778,1.);float in1=q.w>0.?smoothstep(0.,.012,min(e.x,e.y)):0.;
        vec3 open=mix(bounce,sky,1.)+sunlight*smoothstep(-.02,1.,sun.y)*1.08;
        float here=smoothstep(34.,17.,length(w.xz-vec2(2.,0.)));
        c=mix(c*pool*dim,texture2D(plate,p).rgb*mix(vec3(1.),clamp(l/open,.34,2.6),here),in1*shown);
        c=mix(vec3(.010,.022,.042),air(c,far),max(smoothstep(0.,.3,pool),in1*shown));
        gl_FragColor=vec4(c,min(far,140.));
        #else
        vec3 c=texture2D(wood,at).rgb;gl_FragColor=vec4(air(c*l*.92,far),far);
        #endif
      }`}))
    this.desk.rotation.x=-Math.PI/2;this.desk.position.set(4,-.1,4);this.scene.add(this.desk)

    yield
    this.roadway=paper(u,{writing:scan.hill,scale:1/7})
    this.strips=[new Mesh(ribbon(road,.95,.045,stock(0xefcd8c,0x96642c)).geometry(),this.roadway)]
    yield
    this.water=paper(u,{writing:scan.water,scale:1/4.4})
    this.strips.push(new Mesh(ribbon(river,s=>1.7+.35*Math.sin(s*.5),.03,stock(0x4fa9bd,0xe4fbff)).geometry(),this.water))
    for(const m of this.strips)this.add(m,false)

    yield
    this.home=new House(ink,{w:2.3,d:1.8,h:1.35,peak:1.25,roof:stock(0xdc4a30,0x74160f),door:teal,
      windows:[[.18,.52,.52,.56]],doorAt:-.74,doorSize:[.56,.98],chimney:[.55,-.3]})
    place(this.home.root,lots.home,.1);this.add(this.home.root)
    yield
    this.school=new School(ink);this.stand(this.school.house.root,lots.school)
    yield
    this.bakery=new Bakery(ink);this.stand(this.bakery.house.root,lots.bakery)
    yield
    this.cottages=cottages.map((c,i)=>{const h=new House(ink,c);this.stand(h.root,lots.row[i]);return h})
    yield
    this.bridge=new Bridge(ink)
    this.bridge.root.position.set(2.32,.02,1.8);this.bridge.root.rotation.y=-.29;this.add(this.bridge.root)
    yield
    const leaves=ink.tree()
    this.tree=new Pine(leaves,fir.height,fir.count,3.4,.4,greens,17)
    this.stand(this.tree.root,lots.tree)
    yield
    for(const [x,z,s,i] of shrubs){
      if(i%3===1){const o=new Ball(leaves,.5*s,.62*s,spring[i%2],i);this.balls.push(o);this.stand(o.root,[x,z,0])}
      else{const o=new Pine(leaves,2.1*s,3,.72*s,i*1.3,greens,9);this.pines.push(o);this.stand(o.root,[x,z,0])}
    }
    yield
    this.moonFace=ink.moon()
    const m=new Mesh(crescent(),this.moonFace);m.rotation.z=-.42;m.scale.setScalar(1.35)
    const thread=new Sheets();thread.tube([0,0,0],[0,1,0],.03,.03,4,stock(0xfff3d6,0xfff3d6,0,.8),0,false)
    const cord=ink.plain();cord.uniforms.power.value=.42
    this.thread=new Mesh(thread.geometry(),cord);this.thread.frustumCulled=false;this.scene.add(this.thread)
    this.moon.add(m);this.add(this.moon)
    // The road comes off a roll, and the roll gets thinner as it goes.
    const roll=new Sheets();roll.tube([-.5,0,0],[.5,0,0],1,1,14,stock(0xefcd8c,0x96642c))
    this.roll=new Mesh(roll.geometry(),paper(u,{writing:scan.hill,scale:1/7}));this.add(this.roll)
    yield
    const steam=ink.plain();steam.uniforms.power.value=.3
    for(let i=0;i<9;i++){const p=new Mesh(puff(),steam);this.smoke.push(p);this.add(p,false)}
    const cloud=puff(true),bright=ink.plain();bright.uniforms.power.value=.42
    for(let i=0;i<20;i++){const p=new Mesh(cloud,bright);this.steam.push(p);this.add(p,false)}
    this.train=new Train(paper(u,{writing:scan.home,scale:1/3.4,train:true}));this.add(this.train.root)
    // The painted track goes down before it, and its painted cover after.
    this.train.paint.transparent=true;this.train.root.traverse(o=>{o.renderOrder=11})
    const iron=ink.plain();iron.uniforms.snow={value:0};this.rails=new Mesh(railway(),iron);this.rails.position.set(depot-7,.03,railAt);this.add(this.rails,false)
    const line=new Sheets(),blue=stock(0x4f86b4,0x4f86b4)
    for(let i=0;i<70;i++)line.leaf([[i*.5,0,.045],[i*.5+.5,0,.045],[i*.5+.5,0,-.045],[i*.5,0,-.045]],blue,[0,1,2,3],[[i*.5,0],[i*.5+.5,0],[i*.5+.5,.1],[i*.5,.1]])
    this.rule=ink.plain();this.rule.uniforms.snow={value:0};const ruled=new Mesh(line.geometry(),this.rule);ruled.position.set(-17.2,.035,railAt);this.add(ruled,false)
    const bar=new Sheets();bar.leaf([[0,0,0],[.3,0,0],[.3,0,-1.5],[0,0,-1.5]],stock(0xe04a14,0,0,1),[0,1,2,3])
    const mark=ink.plain();mark.uniforms.power.value=.34;mark.uniforms.snow={value:0}
    this.caret=new Mesh(bar.geometry(),mark);this.caret.position.set(-16.4,.05,railAt-.12);this.add(this.caret,false)
    yield
    this.glider=new Glider(paper(u,{back:0xe0452c}));this.scene.add(this.glider.root)
    this.wood=ink.plain();this.pencil=pencil(this.wood);this.scene.add(this.pencil)
    yield
    const drops=ink.plain();drops.uniforms.power.value=.36
    this.weather=new Weather(drops);this.weather.drops.layers.enable(3);this.add(this.weather.drops,false);this.add(this.weather.flakes,false)
    if(art['offer-arm']){this.reach=new Reach(u,art['offer-arm'],aniso);this.textures.push(this.reach.texture);this.scene.add(this.reach.root)}
    const atlas=(name:string)=>{const t=own(name);t.wrapS=t.wrapT=ClampToEdgeWrapping;return t}
    this.downpour=new Downpour(atlas('writing-rain'));this.scene.add(this.downpour.mesh)
    const hero=atlas('writing-hero')
    this.lines=[0,1,4,5].map(i=>{const l=new Line(hero,i);this.scene.add(l.mesh);return l})
    yield
    this.someone=new Someone(scan.home);this.scene.add(this.someone.mesh)
    this.writer=new Someone(scan.home,true);this.home.root.add(this.writer.mesh)
    this.sun.layers.set(1)
  }
  private stand(o:Object3D,lot:[number,number,number]){place(o,lot);this.standing.push([o,.04]);this.add(o)}
  // The land under a point, folded up or not.
  height(x:number,z:number){return ground(x,z,this.loose?this.land.field:undefined)}
  private add(o:Object3D,casts=true){
    if(casts)o.traverse(p=>p.layers.enable(1))
    this.scene.add(o)
  }
  private tall=false
  resize(w:number,h:number,tall=w/h<1.2){this.tall=tall;this.renderer.setPixelRatio(1);this.renderer.setSize(w,h,false);this.lens.resize(w,h)}

  // The whole town for one moment. b is in beats and nothing is remembered.
  // What only sways goes by now, which runs on while the poem stands still.
  pose(b:number,low:boolean,parts:Parts={},now=b){
    const {u}=this,{hill:H=b,house=b,light:L=b,road:R=b,bridge=b,school=b,shop=b,tree=b,moon:M=b,rain=b,stop,snow=b,river:W=b,train:T=b,line=b,tuck=0,melt=1,run=ride}=parts
    const moved=this.land.pose(H),field=parts.hill===undefined?undefined:this.land.field
    if(field?moved||!this.loose:this.loose){
      for(const m of this.strips)drape(m.geometry,field)
      for(const [o,sink] of this.standing)o.position.y=ground(o.position.x,o.position.z,field)-sink
      this.loose=!!field
    }
    this.glider.pose(b,this.tall)
    const flat=b>=7.05
    this.sheets.forEach(m=>{m.visible=flat})
    this.write(b,low)
    // The sheet is blank until the word is down. Then the green runs out from
    // under the pencil, and the old creases ride up with the hill.
    this.sheet.uniforms.written.value.set(hill.x,hill.z,H>=15?1e4:15*ramp(9.55,12.4,H)-2,0)
    this.sheets[2].scale.y=H>=16?1:Math.max(.004,ramp(9.7,11.4,H))
    const wind=low?0:1
    // Dropped in from above. It lands on "top" and the roof takes the knock.
    const h=this.home,fall=sat((house-12.6)/1.4),hit=house-14
    h.root.visible=house>12.6&&tuck<.996
    h.root.position.y=this.height(hill.x,hill.z)-.1+(1-fall*fall)*9
    // Put away, it lies down on the page like the others.
    h.root.rotation.x=-1.5*tuck;h.root.scale.set(1-.4*tuck,Math.max(.02,1-tuck),Math.max(.04,1-tuck))
    const squash=hit>0?Math.exp(-hit*2.6)*Math.cos(hit*7.5)*.2:-.06*fall
    h.body.scale.set(1+squash*.55,1-squash,1+squash*.55)
    h.body.rotation.z=hit>0?.05*Math.exp(-hit*2)*Math.sin(hit*8):.13*(1-fall)
    const on=away(17,17.5,L),lit=on*(1+.35*bump(17.35,.25,L))
    const night=track(M,[[56,0],[60,1]])*(b>=123.6?mix(.92,.5,ramp(123.6,127.6,b)):1)
    // In the dark only one lamp comes on, when somebody gets home.
    const out=(on:number)=>1-ramp(76,78.2,b)*(1-ramp(on,on+.9,b))
    h.light(lit*(1+.35*night)*out(102.5))
    rise(this.school.house.root,school,42);this.school.pose(school,now)
    rise(this.bakery.house.root,shop,44);this.bakery.pose(shop,now)
    this.school.house.light(.9*away(42.6,43.4,school)*(1+.3*night)*out(117.6)*on);this.bakery.house.light(1.1*away(45.6,46.4,shop)*(1+.3*night)*out(118)*on)
    // An upright bakery shot stands where one of the cottages goes.
    this.cottages.forEach((c,i)=>{rise(c.root,b,this.tall?47.6+i*.3:45.2+i*.42,1.4);c.light(.95*away(57+i*.5,57.6+i*.5,b)*(1+.2*night)*out(118.4+i*.3)*on)})
    this.bridge.pose(bridge)
    this.tree.grow(tree,fir.from,fir.to,wind,now)
    // On a phone the last shot is so far back that the tree would hide him.
    this.tree.root.scale.setScalar(this.tall&&b>=123.6?.62:1)
    this.pines.forEach((p,i)=>p.grow(b,41+i*.45,42.2+i*.45,wind,now))
    this.balls.forEach((p,i)=>{const at=43+i*.55,k=snap(at,at+1.3,b,.22);p.root.visible=k>.004;p.root.scale.set(k,Math.max(.01,k),k)})
    const doors=[this.home,this.school.house,this.bakery.house,...this.cottages]
    doors.forEach((d,i)=>d.swing(snap(120+i*.5-.2,121.2+i*.5,b,.12)+(i?0:ramp(99.3,100.3,b)*(1-ramp(101.25,101.6,b)))))
    // Lowered on a thread, then a swing that dies away.
    const drop=ramp(56.6,60.2,M),sway=(M>58?Math.exp(-(M-58)*.055):1)*wind
    this.moon.visible=M>56.3
    const swing=.13*Math.sin((now-57)*.72)*sway*ramp(57,60,M)
    this.moon.position.set((b>=123.6?this.tall?-11.2:2.9:b>112&&!this.tall?5:b>63.6?3.7:2.9)+6*swing,(b>=123.6&&!this.tall?15:9.7)+(1-drop)*11,-4.4+3*swing)
    this.moon.rotation.z=swing
    // Above the page on a phone, its shadow would look like a slip of the pen.
    this.moon.children[0].layers[this.tall&&b>=123.6?'disable':'enable'](1)
    // Unfolded like a fan, on its own word.
    this.moon.children[0].scale.x=1.35*Math.max(.03,snap(56.3,57.3,M,.2))
    this.idle=.3*Math.sin(now*.31+.6)*wind
    this.moonFace.uniforms.power.value=.38
    this.roadway.uniforms.reveal.value=R<32.6?-1:road.length*ramp(32.6,40.4,R)+.01
    const rolled=ramp(32.6,40.4,R),head=road.at(road.length*rolled),r=.1+.42*Math.sqrt(1-rolled)
    this.roll.visible=R>32.5&&rolled<.999
    this.roll.position.set(head.x+head.dx*r*.4,this.height(head.x,head.z)+r+.03,head.z+head.dz*r*.4)
    this.roll.rotation.set(0,Math.atan2(head.dx,head.dz),0,'YXZ');this.roll.rotateX(road.length*rolled/r);this.roll.scale.set(.95,r,r)
    this.puffs(b,wind,now,shop,h.root.visible)
    this.train.root.visible=T>135.9;this.train.unfold(T-135.9)
    this.train.pose(run(T),railAt,T,T>leaves?wind:0);this.train.paint.uniforms.power.value=.42
    const next=this.arrival;next?.pose(b)
    this.train.paint.uniforms.cover.value=next?.front??1e6
    this.rails.material.uniforms.worn.value=(next?.track??(parts.run?-3.6:-1e6))-this.rails.position.x
    this.rails.visible=T>135.9;this.rails.material.uniforms.reveal.value=Math.min(parts.run?30.5:99,1+37*ramp(135.9,138.4,T))
    // Five puffs to a beat, left hanging where they were made. The last of
    // them has thinned out by the time the station is up.
    this.steam.forEach((m,i)=>{
      // A train that stays keeps puffing, with the same twenty clouds.
      const first=136.6+i*.18,at=first+(parts.run?3.6*Math.max(0,Math.floor((T-first)/3.6)):0),age=T-at,k=age/(next?.possible?Math.min(2.8,139.5-at):2.8)
      m.visible=age>0&&k<1&&k>0&&(at<138||!next?.possible)
      if(!m.visible)return
      m.position.set(run(at)+1.92+.5*age,1.62+1.15*Math.sqrt(age)+.2*age,railAt+.16*Math.sin(i*2.1)-.1*age)
      m.scale.setScalar((.3+1.5*Math.sqrt(k)*(.8+.35*rand(i*3.7)))*Math.min(1,age*6)*(1-k**3));m.rotation.set(.3*age,i*2.4+.4*age,.25*Math.sin(i*1.7))
    })
    this.rule.uniforms.reveal.value=line<125?-1:(parts.line?35:36)*ramp(125.4,131,line)
    const type=nib(b);this.caret.position.x=b<134?-16.4:onPage(0,type.x).x+.16
    this.caret.visible=b>=128&&b<136.05&&(b>=134||b%2<1.25)
    this.water.uniforms.reveal.value=W<37.6?-1:river.length*ramp(37.6,41,W)+.01
    this.water.uniforms.scale.value.z=-now*.012*wind
    this.weather.pose(low&&snow>66?Math.floor(snow/8)*8:snow,b,next?.root.visible?1-ramp(138,140,b):1,rain,stop,melt)
    u.snow.value=.95*ramp(67,82,snow)*melt
    u.lantern.value=.5+.5*night
    const lamps=u.lamps.value
    lamps.forEach(l=>l.set(0,-50,0,0))
    const spill=(o:House,k:number,power:number)=>{
      const p=new Vector3(...o.lamp);o.root.updateMatrixWorld();p.applyMatrix4(o.root.matrixWorld)
      lamps[k].set(p.x,p.y,p.z,power)
    }
    doors.forEach((d,i)=>{const power=d.paint.uniforms.power.value;if(d.root.visible)spill(d,i,power*(.5+.9*this.open(i,b))*(.7+.5*night))})
    lamps[9].set(this.moon.position.x,this.moon.position.y,this.moon.position.z+.6,(this.moon.visible?1:0)*drop*7)
    this.light(b,night)
    this.ink(b,wind)
  }
  // The pencil moves by itself. Whoever is writing is on our side of the desk.
  private write(b:number,low:boolean){
    const n=nib(b),p=this.pencil
    this.verseRows.set(n.line!==undefined?Math.floor(n.line+.001):n.row,n.moving?n.x:n.line!==undefined&&n.up>0&&n.row===Math.floor(n.line+.001)?n.x:n.x,0,1)
    this.verseRows.x=n.row;this.verseRows.y=n.x
    const arrive=ramp(6.6,8.1,b),leave=ramp(74.2,76.4,b)
    p.visible=b>6.6&&b<76.4
    // Its paint still reads yellow by moonlight.
    this.wood.uniforms.own.value=.62*ramp(57,62,b)
    this.lands=ramp(7.1,8,b)*(1-.65*ramp(56,60,b))
    // The hill's shot ends just after it has gone out of the picture to the second line. Only its
    // shadow is still there, on the foot of the hill, and a stroke would make that swell for one frame.
    const still=b>15&&b<16?ramp(15.4,15.7,b):1
    const at=onPage(n.line??n.row,n.glide??n.x),wag=low||!n.moving?0:still
    at.z+=wag*.26*Math.sin(b*21)-.12;at.x+=wag*.05*Math.sin(b*17+1)
    p.position.set(at.x+(1-arrive)*-7,at.y+n.up*1.15+(1-arrive)*9+leave*12,at.z+(1-arrive)*12+leave*8)
    p.rotation.set(.62+.03*Math.sin(b*21)*wag+.08*n.up,0,-.46-.05*Math.sin(b*3.1)-.05*n.up,'XYZ')
  }
  // From the chimney on "home", from the bakery on "bread", and later from
  // every hearth that has someone to come home to.
  private puffs(b:number,wind:number,now:number,shop:number,home:boolean){
    const top=this.height(hill.x,hill.z)+3.2,from=[[7.55,top,-3.25,21.8],[12.5,3.4,1.2,45.8],[7.55,top,-3.25,64]]
    this.smoke.forEach((m,i)=>{
      const [x,y,z,at]=from[Math.floor(i/3)],age=(at>60?now:at>40?shop:b)-at-(i%3)*.95,long=at>60?7:4.4
      const turn=at>60?((age%long)+long)%long:age
      m.visible=age>0&&(at>60?home&&(b<76||b>117):age<long)
      if(!m.visible)return
      const k=turn/long,s=(.3+1.0*k)*Math.min(1,turn*3)*(1-k**3)
      m.position.set(x+(.4*k+.9*k*k)*(wind?1:.4),y+3.1*k,z+.2*Math.sin(turn+i));m.scale.setScalar(Math.max(.001,s));m.rotation.set(turn*.3+i,turn*.42,i)
    })
  }
  private open=(i:number,b:number)=>sat(snap(120+i*.5-.2,121.2+i*.5,b,.12))
  // A desk lamp to begin with. It goes down as the paper moon comes in.
  private light(b:number,night:number){
    const {u,sun}=this,s=new Vector3(mix(-.62,-.42,night),.86,mix(.34,.12,night)).normalize()
    u.sun.value.copy(s)
    u.sunlight.value.set(1.12,.93,.70).lerp(new Vector3(.40,.50,.72),night)
    u.sky.value.set(.30,.36,.46).lerp(new Vector3(.17,.24,.42),night)
    u.bounce.value.set(.36,.27,.19).lerp(new Vector3(.17,.15,.19),night)
    u.haze.value.set(.03,.06,.12,.0015+.0035*night)
    sun.position.copy(s).multiplyScalar(46).add(new Vector3(4,3,-1));sun.lookAt(4,3,-1);sun.updateMatrixWorld();sun.updateProjectionMatrix()
    u.shadowAt.value.copy(new Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)).multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse)
  }
  // Nothing but writing. The world unuses its colours from the hill outward,
  // and gets them back from the lit window.
  private ink(b:number,wind:number){
    const {u}=this,on=b>75.7&&b<120.5,turn=Math.max(0,b-75.8)
    u.bare.value=on?1:0
    u.bareFrom.value.set(b<112?7:7.5,b<112?4:4.6,b<112?-3:-2.1,b<115.7?Math.min(46,.001+3.2*turn+2.1*turn*turn):-.01-52*ramp(115.7,120.4,b)**1.5)
    // What Claude is reading glows. First the hill, line by line.
    const u0=sat((b-79)/17)
    u.read.value.set(mix(9.4,4.6,u0)+1.2*Math.sin(b*.9),2.2+1.6*Math.sin(b*.55)**2,mix(1.6,-.4,u0),2.1)
    u.voice.value=1.5;u.hush.value=1
    const rain=this.downpour
    rain.mesh.visible=b>83&&b<118
    const {uniforms:r}=rain.mesh.material
    r.fallen.value=(b-83.4)*2.7
    r.clear.value.set(6.9,mix(1.5,2.9,ramp(99,102,b)))
    r.show.value=ramp(83.4,84.4,b)*(1-ramp(116,118,b))*(.55+.35*ramp(94,96,b)+.35*ramp(111.5,113,b))
    // Lines lift off the hill they are written on and hang there to be read.
    const field:[at:number,x0:number,z0:number,x1:number,y1:number,z1:number][]=[
      [85.8,6.2,1.2,8.75,6.75,-2],[88.6,5.4,.6,7.8,5.75,-1.9]]
    const tall=this.tall
    this.lines.forEach((l,i)=>{
      l.tall=(i<2?.38:.21)*(tall?i<2?.86:.74:1);const long=l.long
      if(i<2){
        const [at,x0,z0,xw,yw,z1]=field[i],x1=tall?7.05-long/2:xw,y1=tall?8.22-.6*i:yw,age=b-at,shown=ramp(at-.4,at+2.2,b)*1.04,k=ramp(-.2,3.4,age)
        l.pose(d=>{
          const lag=sat(k*1.25-.25*d/long),x=mix(x0+d*.95,x1+d*.985,lag),z=mix(z0-.08*d,z1+.02*d,lag)
          const y=mix(ground(x,z)+.2,y1+.05*Math.sin(d*1.5-b*.8)*wind+.05*(age-3),lag)
          return {p:[x,y,z],up:[0,mix(.8,1,lag),mix(-.6,-.05,lag)]}
        },shown,ramp(at-.4,at,b)*(1-ramp(95,96.4,b)))
      }else{
        // Out of the window as fast as it can be written down.
        const n=i-2,at=[104.1,108.1][n],head=Math.max(0,b-at)*1.15,w=this.pane()
        l.pose(d=>{
          const k=Math.max(0,head-d),out=1-Math.exp(-k*.9)
          return {p:[w.x-.16-(tall?.66:.5)*k-(tall?0:.02)*k*k,w.y-.06+[.16,-.30][n]*out+.02*k*k*[.6,.2][n]+.05*Math.sin(k*2.1-b*.8)*wind,w.z+.02+.95*out+.05*k],up:[.05,1,-.05]}
        },2,(1-ramp(at+6.4,at+8,b))*ramp(at-.1,at+.1,b)*(1-ramp(115.6,116.6,b)))
        l.mesh.material.uniforms.last.value=head/long
      }
    })
    // Home, as fast as a paper road allows. A footfall on every half beat.
    const s=this.someone,go=sat((b-95.6)/5.75),far=mix(7.9,.25,go),p=road.at(far),inside=ramp(100,101.2,b)
    s.mesh.visible=b>95.4&&b<101.75
    this.runner.set(p.x,this.height(p.x,p.z),p.z).lerp(new Vector3(-.46,.03,.85).applyMatrix4(this.home.root.matrixWorld),inside)
    this.runner.y=Math.max(this.runner.y,this.height(this.runner.x,this.runner.z)+.03)
    this.stature=mix(1.3,.84,ramp(98.4,100.9,b))
    if(s.mesh.visible){
      s.pose(running((b-96)*Math.PI*2+Math.PI*.62))
      s.mesh.material.uniforms.show.value=1-ramp(101.45,101.7,b)
      u.read.value.set(p.x,this.runner.y+.4,p.z,1.6);u.voice.value=.62;u.hush.value=.8
    }
    r.warm.value.set(p.x,this.runner.y+.6,p.z,s.mesh.visible?1.5:.01)
    if(b>101.7){const w=this.pane();u.read.value.set(w.x,w.y-.3,w.z+.6,1.5);{const back=1-ramp(115.2,117.4,b);u.voice.value=.3*back;u.hush.value=mix(.12,.6,back)};r.warm.value.set(w.x,w.y,w.z+.6,1.3)}
    const w=this.writer.mesh
    w.visible=b>103&&b<118.5
    if(w.visible){
      this.writer.pose(writing(b))
      w.position.set(.325,.515,.845);w.scale.setScalar(.76);w.material.uniforms.show.value=ramp(103,103.6,b)*(1-ramp(117,118.4,b))
    }
  }
  readonly runner=new Vector3()
  private lands=1
  private stature=1.3
  // The middle of the lit window, in the world.
  pane(){return new Vector3(.44,.82,.95).applyMatrix4(this.home.root.matrixWorld)}
  // The moon's thread. In its own shot it runs up to the fingers that hold it.
  private hang(v:View){
    const m=this.moon,t=this.thread
    t.visible=m.visible
    if(!t.visible)return
    // A crescent only reads from the front, so it hangs facing the camera.
    m.rotation.y=Math.atan2(v.eye.x-m.position.x,v.eye.z-m.position.z)+this.idle
    const knot=new Vector3(...tie).applyEuler(m.rotation),to=new Vector3()
    if(v.thread){
      // Straight down from his fingers, and let out a little at a time.
      const c=this.camera,k=Math.tan(c.fov*Math.PI/360),far=m.position.distanceTo(c.position)
      to.set(v.thread[0]*k*c.aspect,v.thread[1]*k,-1).multiplyScalar(far).applyMatrix4(c.matrixWorld)
      const out=mix(.25,2.3,ramp(57.2,60.2,v.beat??60)),lean=m.rotation.z
      m.position.copy(to).add(new Vector3(out*Math.sin(lean)*Math.cos(m.rotation.y),-out*Math.cos(lean),-out*Math.sin(lean)*Math.sin(m.rotation.y))).sub(knot)
      this.u.lamps.value[9].set(m.position.x,m.position.y,m.position.z+.6,7*ramp(56.6,58,v.beat??60))
    }
    const from=knot.add(m.position)
    if(!v.thread)to.copy(from).add(new Vector3(0,30,0))
    const d=to.clone().sub(from),long=d.length()
    t.position.copy(from);t.scale.set(1,long,1);t.quaternion.setFromUnitVectors(new Vector3(0,1,0),d.divideScalar(long))
  }
  // The room looks at the same moment more than once: through the film's own
  // camera, from where the reader stands, and through the reading glass.
  render(v:View,frame:number,lens=this.lens,to:WebGLRenderTarget|null=null){
    const {camera:c,renderer:r,scene}=this
    if(v.piece)c.setViewOffset(...v.piece)
    else{if(c.view)c.clearViewOffset();c.aspect=lens.stage.width/lens.stage.height}
    c.fov=v.fov;c.far=lens.range=v.range??range
    c.position.copy(v.eye);c.up.set(Math.sin(v.roll),Math.cos(v.roll),0);c.lookAt(v.at)
    c.updateProjectionMatrix();c.updateMatrixWorld();if(!v.again)this.hang(v)
    // They run to the left and then away from us, always seen from the side.
    if(this.someone.mesh.visible&&!v.again)this.someone.stand([this.runner.x,this.runner.y,this.runner.z],this.stature,v.eye,-1)
    // Out of the shot, it takes its shadow along.
    this.pencil.visible&&=v.pencil!==false
    // One cottage goes up on the spot this camera looks from. It waits for the next shot.
    if(v.lot!==undefined)this.cottages[v.lot].root.visible=false
    // The arm's shadow goes with the arm, in a second picture of the same town too.
    const armed=this.reach?.casts
    if(this.reach){this.reach.root.visible=!!v.arm&&!v.bare;if(v.arm)this.reach.pose(c,v.arm.b,v.arm.seat,Math.abs(v.plate))}
    if(!v.again||armed)this.shade()
    this.backdrop.visible=true;this.desk.visible=!v.bare;this.backdrop.material.uniforms.dim.value=v.bare?0:v.dim??1
    this.painted.value=v.wood?0:1;this.lensSize.value.set(lens.stage.width,lens.stage.height)
    this.backdrop.material.uniforms.far.value=this.beyond.value=Math.abs(v.plate)
    // Snow would only hide the writing.
    const {drops,flakes}=this.weather,wet=drops.visible,cold=flakes.visible
    if(v.bare)drops.visible=flakes.visible=false
    r.setRenderTarget(lens.stage);r.render(scene,c)
    drops.visible=wet;flakes.visible=cold
    lens.finish(v.look,frame,to)
    return this.canvas
  }
  private shade(){
    const {renderer:r,scene}=this
    this.backdrop.visible=false;this.desk.visible=false
    scene.overrideMaterial=this.cast
    r.setRenderTarget(this.shadow);r.render(scene,this.sun)
    // The pencil's shadow firms up as it comes down. Raindrops cast half of one.
    r.autoClear=false
    for(const [layer,o,density] of [[2,this.pencil,this.lands],[3,this.weather.drops,.4]] as [number,Object3D,number][])if(o.visible&&density>0){
      this.sun.layers.set(layer);this.cast.uniforms.density.value=density;r.render(scene,this.sun)
    }
    this.sun.layers.set(1);this.cast.uniforms.density.value=1
    scene.overrideMaterial=null
    if(this.reach?.casts)r.render(this.reach.shade,this.sun)
    r.autoClear=true
  }
  // Everything the first frame would otherwise stop for.
  *warm():Generator<Step>{
    const {renderer:r,cast}=this,scans=this.decode(),room='chosen' in this.u
    const shade=(o:Mesh):Part=>{o.layers.enableAll();return [new Scene().add(o),this.sun,this.shadow]}
    const views:Part[]=[[this.scene,this.camera,this.lens.stage],shade(new Mesh(this.sheets[1].geometry,cast)),
      shade(new InstancedMesh(this.weather.drops.geometry,cast,1)),...this.reach?[[this.reach.shade,this.sun,this.shadow] as Part]:[],...this.lens.views]
    // The scans come in while the browser compiles.
    for(const step of compile(r,views)){if(step==='wait')scans.next();yield step}
    yield* scans
    this.plate.needsUpdate=true;r.initTexture(this.plate);yield 'work'
    // The town is two hundred pieces of the same few papers: draw one of each.
    const paper=(m:Material)=>(r.properties.get(m) as {currentProgram:{id:number}}).currentProgram.id
    // The room's canvas is on the page already, so nothing is drawn on that.
    yield* proof(r,views.filter(([,,to])=>to||!room),o=>[paper(o.material),...Object.keys(o.geometry.attributes)].join())
    yield* send(r,[this.scene,this.camera,this.lens.stage])
    yield* send(r,[this.scene,this.sun,this.shadow],cast)
    // Draw the light's view alone first, then the picture.
    this.pose(20,false);this.backdrop.visible=this.desk.visible=false
    this.scene.overrideMaterial=cast;r.setRenderTarget(this.shadow);r.render(this.scene,this.sun)
    this.scene.overrideMaterial=null;this.backdrop.visible=this.desk.visible=true;r.setRenderTarget(null);yield 'work'
  }
  // Large scans are decoded off the page's own thread, right way up for GL.
  private *decode():Generator<Step>{
    const {renderer:r}=this
    for(const t of this.textures){
      const scan=t.image
      if(!(scan instanceof HTMLImageElement))continue
      if(safari&&!t.premultiplyAlpha){yield* inBytes(r,t);continue}
      let bitmap:ImageBitmap|undefined|null
      picture(scan,{imageOrientation:'flipY',...t.premultiplyAlpha?{premultiplyAlpha:'premultiply'} as const:{}}).then(b=>{bitmap=b},()=>{bitmap=null})
      while(bitmap===undefined)yield 'wait'
      if(bitmap){t.source=new Source(bitmap);t.flipY=false;t.needsUpdate=true}
      r.initTexture(t);bitmap?.close();yield 'work'
    }
    if(safari)yield* inBytes(r,this.verse)
    else{r.initTexture(this.verse);yield 'work'}
  }
  dispose(){
    this.arrival?.dispose()
    const geometry=new Set<BufferGeometry>(),materials=new Set<Material>()
    this.scene.traverse(o=>{const m=o as Mesh;if(m.geometry)geometry.add(m.geometry);if(m.material)for(const k of [m.material].flat())materials.add(k)})
    for(const g of geometry)g.dispose()
    for(const m of materials)m.dispose()
    for(const t of [...this.textures,this.verse,this.plate,this.u.fibre.value])t.dispose()
    this.cast.dispose();this.shadow.dispose();this.shadow.depthTexture?.dispose()
    this.reach?.dispose()
    this.lens.dispose();this.renderer.forceContextLoss();this.renderer.dispose()
  }
}
