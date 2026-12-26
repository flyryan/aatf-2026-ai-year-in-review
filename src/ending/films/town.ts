import {Color,PerspectiveCamera,Group,InstancedMesh,Matrix4,Mesh,OrthographicCamera,Scene,Vector3,Vector4,Euler,Quaternion,type Material,type Object3D,type ShaderMaterial,type Texture,type WebGLRenderTarget,type WebGLRenderer} from 'three'
import {mix,sat,smooth} from '../../stage/math.ts'
import {lettered,loadCels} from '../../overture/stream.ts'
import type {Kit} from '../station.ts'
import {Stage,type Parts,type View} from '../../opus/stage.ts'
import type {Art} from '../../opus/art.ts'
import {rise} from '../../opus/town.ts'
import type {Land} from '../../opus/land.ts'
import {sheet as written} from '../../opus/words.ts'
import {ramp,snap} from '../../opus/clock.ts'
import type {Line} from '../../opus/written.ts'
import {Loan,Place} from './light.ts'
import {Strip} from './strip.ts'
import {fill} from './fill.ts'
import type {Step} from '../../overture/shaders.ts'
import {fold,town as when} from './clock.ts'
import {through} from './layout.ts'
import {Folding} from '../../breakdown/sheets/fold.ts'
import {skins,stand} from '../../breakdown/sheets/skin.ts'
import {desk,sheet,unit,type V3} from './place.ts'
import {Gear,lampAt,lit} from './gear.ts'
import {shot} from './marks.ts'
import {Bundle} from './bundle.ts'

const scans=['writing-hill','writing-home','writing-roof','writing-tree','writing-water','writing-moon','writing-rain','writing-hero'] as const
export async function writing({surely}:Pick<Kit,'surely'>){
  const [own,table]=await Promise.all([loadCels('opus',scans),Promise.resolve({})])
  await Promise.all([...Object.values(own).map(i=>surely.decode(i)),surely.ask(()=>lettered(['700 40px Caveat','500 40px Newsreader']))])
  return {...own,...table} as Art
}

// Beats of Claude's poem for each part of its town, at the poem's own pace
// unless something has to be quicker here.
const from=(at:number,beat:number,pace=2.5)=>(t:number)=>beat+(t-at)*pace
const clocks={
  hill:from(when.hill,9.7),house:from(when.house,14),light:(t:number)=>t<when.street+1.2?from(when.light,17)(t):from(when.window,17)(t),road:from(when.road[0],32.6,7.8/(when.road[1]-when.road[0])),
  river:from(when.road[0]-.2,37.6),bridge:from(when.bridge,39.4),school:from(when.school,42.1),shop:from(when.shop,44.1),
  tree:from(when.tree[0],47.9,6.3/(when.tree[1]-when.tree[0])),moon:from(when.moon[0],56.4,3.8),snow:from(when.snow,66,4)
}
// The poem's own clock runs through the unfolding, the writing and the turn
// to handwriting, and leaves out what has a clock of its own above.
const marks:[number,number][]=[[16,3.35],[17.6,7.3],[18.4,13.6],[19.2,24],[22,73],[31.6,75.7],[32.55,80],[34.35,88],[34.36,115.6],[35.9,120.6],[38.4,123.5]]
export function beatAt(t:number){
  if(t<=marks[0][0])return marks[0][1]
  for(let i=1;i<marks.length;i++)if(t<marks[i][0]){
    const [a,u]=marks[i-1],[b,v]=marks[i]
    return mix(u,v,(t-a)/(b-a))
  }
  return marks[marks.length-1][1]
}
type Inner={textures:Texture[],land:Land,rule:Material,sun:OrthographicCamera,shadow:WebGLRenderTarget,cast:ShaderMaterial,pencil:Group,lands:number,lines:Line[],hang(v:View):void,downpour:{mesh:Mesh}}
// Layers of the hall: 1 is seen and never mirrored. 5 and 6 throw shadows.
const seen=1,both=0,casts=5,pencils=6

const half=new Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
// Where the plane waits, in metres, which way it looks and how it leans.
const rest={wide:{at:[3.0,0,-5.5] as V3,yaw:-2.42,roll:-.46,size:.62},tall:{at:[.05,0,-4.9] as V3,yaw:-2.25,roll:-.46,size:.46}}

// Claude's paper town, folded by its own stage from its own sheets, standing
// on the floor of the hall.
export class Town{
  readonly root=new Group()
  readonly place=new Place()
  // Where the lamp points on the page (town units), how far it reaches, how much
  // of the light it is.
  readonly pool={value:new Vector4(0,0,14,1)}
  readonly fibres={value:1}
  stage!:Stage
  gear!:Gear
  // The house on the hill, which comes apart into the sheet it was folded from.
  private house!:Folding
  private readonly even={value:new Vector4(0,0,14,0)}
  // The town, its house as a sheet, and the paper camera: each drawn as a few large pieces.
  private bundles:Bundle[]=[]
  // How flat it lies: 0 is the house, 1 the sheet.
  slide=0
  private loan?:Loan
  private inner!:Inner
  private shades=new Scene()
  private sun=new OrthographicCamera()
  // Road and river, and when each of them begins.
  private strips:{strip:Strip,from:number}[]=[];
  // The shadow scene only points at the town; it stays a child of the station.
  *build(renderer:WebGLRenderer,art:Art):Generator<Step>{
    const plate=document.createElement('canvas');plate.width=plate.height=2
    // Its parts are folded for a renderer on the same card. This hall draws them.
    const blank=document.createElement('canvas');blank.width=blank.height=4
    const verse=written();yield 'work'
    const loan=this.loan=new Loan(renderer)
    const stage=this.stage=loan.use(g=>new Stage(renderer.domElement,g,{desk:blank as unknown as HTMLImageElement,...art},plate,verse,false))
    renderer.resetState()
    this.inner=stage as unknown as Inner
    yield 'work'
    while(loan.use(()=>stage.grow())){renderer.resetState();yield 'work'}
    stage.glider.placed=true
    for(const [i,mesh] of stage.strips.entries()){this.strips.push({strip:new Strip(mesh),from:i?when.road[0]-.2:when.road[0]});yield 'work'}
    stage.strips=[]
    loan.back(stage.renderer)
    for(const t of [...this.inner.textures,stage.verse])if(t.image!==blank)yield* fill(renderer,t)
    const {root}=this
    root.matrixAutoUpdate=false;root.matrix.copy(desk)
    for(const o of [...stage.scene.children])if(o!==stage.backdrop&&o!==stage.desk)root.add(o)
    this.gear=new Gear();root.add(this.gear.root);yield* this.gear.build(stage.inks);yield 'work'
    // Code that runs for the first time is slow. The folding house is mostly these two,
    // so they run once by themselves before it, and then it takes half as long.
    const once=stand(stage.inks,'home');yield 'work'
    skins('home',once);yield 'work'
    this.house=new Folding(stage.inks,'home');this.house.root.visible=false;root.add(this.house.root);yield 'work'
    root.traverse(o=>{
      const shade=o.layers.isEnabled(1),wood=o.layers.isEnabled(2)
      // What stands on the sheet also stands in the black floor before it.
      o.layers.set(o.parent&&o.parent!==root?both:seen);if(shade)o.layers.enable(casts);if(wood)o.layers.enable(pencils)
      // The film's lens read distances from the picture itself. This one has depth.
      const m=(o as Mesh).material as ShaderMaterial|undefined
      if(m?.defines&&'STAMP' in m.defines)o.layers.disableAll()
      // Our way out leads through the snow. Right before the lens one flake would
      // cover the whole picture for a frame, so each is smaller the nearer it is.
      if(m?.vertexShader)m.vertexShader=m.vertexShader.replace('stand=modelMatrix*instanceMatrix;',`mat4 own=modelMatrix*instanceMatrix;
        float room=smoothstep(1.4,3.8,distance(own[3].xyz,cameraPosition));
        stand=mat4(own[0]*room,own[1]*room,own[2]*room,own[3]);`)
      // A line of the poem that has no place here.
      if(m===this.inner.rule)o.visible=false
      // The first draw goes through a stand-in for each part. Three.js notes on the
      // object it draws what has to be freed with it: with a list of its own from
      // the start, the snow shares it with its stand-in.
      if(o instanceof InstancedMesh)o.addEventListener('dispose',()=>{})
    })
    // Houses, bridge and trees. The hill, the strips and the moon change their own shape or layers.
    const {moon}=stage,{glider,train}=this.inner as unknown as Record<'glider'|'train',{root:Object3D}>,apart=[moon,glider.root,this.inner.pencil,train.root,this.house.root,this.gear.root]
    const under=(m:Object3D)=>{for(let o:Object3D|null=m;o;o=o.parent)if(apart.includes(o))return true;return false}
    const paper=(m:Mesh)=>!(m as unknown as InstancedMesh).isInstancedMesh&&'rim' in m.geometry.attributes&&!(m.material as Material).transparent
    yield 'work'
    const [town,house,gear]=this.bundles=[new Bundle(root),new Bundle(this.house.root),new Bundle(this.gear.root)]
    yield* town.build(m=>paper(m)&&m.layers.isEnabled(both)&&m.layers.isEnabled(casts)&&!under(m),this.inner.cast,casts)
    yield* house.build(paper,this.inner.cast,casts);yield* gear.build(paper)
    // Bare paper in a dark hall: one lamp, low and from the side, so that every
    // fibre and every old crease has a lit edge and a dark one.
    this.place.move(root,f=>f.includes('vec3 light=lightAt(vWorld,n);')?'uniform vec4 pool;uniform float fibres;\n'+f
      .replace('c*=1.+.085*grain.r;','c*=1.+(.085+.17*fibres)*grain.r;')
      .replace('vec3 light=lightAt(vWorld,n);',`vec2 fp=vPlace*.9;float f0=texture2D(fibre,fp).r+.10*texture2D(fibre,vPlace*.17).r;
        vec3 rough=vec3(texture2D(fibre,fp+vec2(.0045,0.)).r+.10*texture2D(fibre,vPlace*.17+vec2(.006,0.)).r-f0,0.,texture2D(fibre,fp+vec2(0.,.0045)).r+.10*texture2D(fibre,vPlace*.17+vec2(0.,.006)).r-f0);
        vec3 light=lightAt(vWorld,normalize(n-rough*fibres*.75));`)
      .replace('vec3 lit=c*light;',`vec3 lit=c*light;
        float away=length((vWorld.xz-pool.xy)*vec2(1.,1.25))/pool.z;
        lit*=mix(1.,.07+.98*exp(-pow(away,2.3)),pool.w);`)
      // The line of light that takes the colours away must not blind us.
      .replace('lit+=vec3(1.,.72,.36)*front*','lit+=smoothstep(4.,12.,vFar)*vec3(1.,.72,.36)*front*')
      // Close to the lens only the strokes are left, so we pass between them
      // instead of through a wall.
      .replace('gl_FragColor=vec4(air(lit,vFar),vFar);',`float close=gone*smoothstep(3.6,1.8,vFar);
        if(close>0.&&(strokes<.55*close||vFar<1.5*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))))discard;
        gl_FragColor=vec4(air(lit,vFar),vFar);`):f)
    root.traverse(o=>{const m=(o as Mesh).material as ShaderMaterial|undefined;if(m?.uniforms?.writing){m.uniforms.pool=this.pool;m.uniforms.fibres=this.fibres}})
    this.gear.evenly();this.house.root.traverse(o=>{const m=(o as Mesh).material as ShaderMaterial|undefined;if(m?.uniforms)m.uniforms.pool=this.even})
    this.shades.children.push(root)
    this.shades.matrixWorldAutoUpdate=false
    this.shades.overrideMaterial=this.inner.cast
    this.sun.matrixAutoUpdate=this.sun.matrixWorldAutoUpdate=false
    yield 'work'
  }
  get ready(){return !!this.stage&&this.shades.children.length>0}
  // `eye` is the camera, in the station's own space.
  pose(t:number,low:boolean,eye:Vector3,tall:boolean,pixel=.001){
    const {stage,inner,root}=this
    const b=this.poem=beatAt(t),parts:Parts={rain:0,stop:0,train:0,line:0}
    for(const [k,at] of Object.entries(clocks))parts[k as keyof typeof clocks]=at(t)
    // Flat until it rises, and then at rest again.
    parts.hill=Math.max(9.55,Math.min(16,parts.hill!))
    ;(stage as unknown as {tall:boolean}).tall=tall
    // While its house is away, the hill has neither its light on the snow nor its smoke.
    parts.tuck=smooth(fold.lift,fold.lift+.15,t)*(1-smooth(fold.down-.12,fold.down,t))
    stage.pose(b,low,parts,t*2.5)
    this.unfold(t,tall)
    for(const {strip,from} of this.strips){
      strip.mesh.visible=t>=from
      if(strip.mesh.visible)strip.lay(inner.land.field,parts.hill)
    }
    stage.cottages.forEach((c,i)=>rise(c.root,from(when.row[i],50)(t),50,1.6))
    stage.pines.forEach((p,i)=>p.grow(from(19.6+i*.12,60)(t),60,61.4,low?0:1,t*2.5))
    stage.balls.forEach((p,i)=>{const k=snap(0,1.3,from(19.8+i*.14,0)(t),.22);p.root.visible=k>.004;p.root.scale.set(k,Math.max(.01,k),k)})
    // The poem lies on the page before us, so nobody has to write it here.
    inner.pencil.visible=false
    this.hands(t,tall);this.plane(t,tall);this.lamp(t,tall)
    const at=eye.clone().applyMatrix4(desk.clone().invert())
    this.gear.pose(t,tall,at,pixel,stage.u)
    inner.hang({eye:at} as View)
    root.updateMatrixWorld(true)
    for(const b of this.bundles)b.lay()
    this.place.set(root.matrixWorld)
  }
  // Off its hill and flat before us; there a hand pulls the slider of the page, it
  // folds up again wall by wall, stands large before us, and goes back.
  private unfold(t:number,tall:boolean){
    const {house:h,stage}=this,on=t>fold.lift&&t<fold.down;h.root.visible=on
    const e=(a:number,b:number)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x)}
    this.slide=t<fold.back?e(fold.lift+.04,fold.flat):1-e(fold.back,fold.stands)
    if(!on)return
    stage.home.root.visible=false;h.match(stage.home)
    const spot=through(tall,tall?17:15,tall?0:30),p=new Vector3().setFromMatrixPosition(spot.matrix),right=new Vector3(),up=new Vector3(),back=new Vector3();spot.matrix.extractBasis(right,up,back)
    const lies=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,back,up.clone().negate())).multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),.06))
    const s=.90*Math.min(spot.width/h.size.width,spot.height/h.size.height);h.settle={position:p,quaternion:lies,scale:new Vector3(s,s,s)}
    // Where it stands once it is folded: upright, turned a little, as high as the clear part of the page allows.
    const size=(tall?.60:.64)*spot.height/3.3,stands=p.clone().addScaledVector(up,-.36*spot.height),turned=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.atan2(back.x,back.z)+.42)
    const own=stage.home.root,home=own.position,go=t<fold.back-.2?1:e(fold.stands+.14,fold.down-.02),{root}=h
    root.position.copy(stands).lerp(home,go);root.position.y+=1.6*Math.sin(Math.PI*go)*(t<fold.back-.2?0:1)
    root.quaternion.copy(turned).slerp(new Quaternion(),go);root.scale.setScalar(mix(size,1,go))
    h.pose(1-this.slide)
    // Up here it throws no shadow on the town.
    this.bundles[1].shade!.layers.mask=t<fold.lift+.2||go>.97?1<<casts:0
  }
  // Where the house stands on the sheet.
  get home(){return this.stage.home.root.position}
  get beat(){return this.poem}
  private poem=0
  // The film's red plane. It comes in over our shoulder, lands in the hall and
  // waits. When its turn comes it hops onto its place and opens into the page.
  private plane(t:number,tall:boolean){
    const r=(this.inner as unknown as {glider:{root:Group}}).glider.root
    if(!r.visible)return
    const {at,yaw,roll,size}=tall?rest.tall:rest.wide,out=desk.clone().invert()
    const p=(q:V3)=>new Vector3(...q).applyMatrix4(out)
    const u=sat((t+1.5)/2.7),e=1-(1-u)**2.2,spot=p(at)
    // Down a long curve: first past us, then a slow turn and a short slide. An upright
    // picture has no room for that. There it comes in from the right.
    const from=p(tall?[at[0]+6.5,3.6,2.2]:[at[0]-4.6,4.4,7.5]),mid=p([at[0]+3.4,1.5,at[2]+1.0]),q=(k:number)=>from.clone().multiplyScalar((1-k)**2).addScaledVector(mid,2*k*(1-k)).addScaledVector(spot,k*k)
    const pos=q(e),ahead=q(Math.min(1,e+.02)).sub(q(e-.02))
    const heading=Math.atan2(-ahead.z,ahead.x),land=smooth(.62,1,e)
    const go=smooth(15.1,16.5,t),turn=heading+(((yaw-heading+Math.PI*3)%(Math.PI*2))-Math.PI)*land
    const bank=(1-land)*-.55*Math.sin(Math.PI*Math.min(1,e*1.25))+land*roll
    const pitch=(1-land)*-.16+.10*Math.exp(-(((e-.93)/.05)**2))
    pos.y=Math.max(pos.y,.02)+2.6*Math.sin(Math.PI*go)*(tall?1:1)
    r.position.copy(pos.lerp(new Vector3(0,.03,0),go))
    const a=((turn+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI
    r.quaternion.copy(new Quaternion().setFromEuler(new Euler(bank*(1-go),a*(1-go),pitch*(1-land)*(1-go),'YZX')))
    r.scale.setScalar(mix(size,1,go))
  }
  // One warm lamp. It stands low at the side of the blank page, goes up with the
  // hill, and stays: in the scene view it can be seen. Where the camera flies on
  // into the film's own evening it goes out before that light comes.
  private lamp(t:number,tall:boolean){
    const {u}=this.stage,over0=smooth(31.0,32.2,t),k=1-over0,{sun}=this.inner
    // It stands beside the plane first and moves over to the page with it.
    const [px,,pz]=(tall?rest.tall:rest.wide).at,over=smooth(15.1,16.8,t),side=tall?-6.5:-8.5
    const x=mix((px-sheet.at[0])/unit+side,-6,over),z=mix((pz-sheet.at[2])/unit+side*.8,-3,over)
    this.pool.value.set(mix(x,5.5,smooth(17.8,19.6,t)),mix(z,.5,smooth(17.8,19.6,t)),mix(12.5,19,smooth(18.2,20,t)),k);this.fibres.value=k*(1-.6*smooth(18.4,20,t))
    if(k<=0)return
    // Low while the page is blank, from the reader's side while it is still a plane.
    const low=1-smooth(17.8,19.6,t),plane=1-smooth(15.8,17,t),stands=lampAt[tall?'tall':'wide'].clone().sub(lit).normalize()
    const own=u.sun.value.clone(),l=u.sun.value.copy(stands).lerp(new Vector3(-.80,.50,-.02),low).lerp(new Vector3(-.42,.62,.66),plane).normalize()
    // No shadow wanders from one light to the other: it fades, and comes back.
    if(k<.5)l.copy(own)
    u.sunlight.value.lerp(new Vector3(1.42,1.13,.80),k).multiplyScalar(over0>0&&over0<1?Math.min(1,Math.abs(2*k-1)+.12):1)
    u.sky.value.lerp(new Vector3(.16,.21,.30).lerp(new Vector3(.42,.46,.56),plane),k*.8);u.bounce.value.lerp(new Vector3(.16,.13,.11).lerp(new Vector3(.34,.30,.30),plane),k*.8)
    sun.position.copy(l).multiplyScalar(46).add(new Vector3(4,3,-1));sun.lookAt(4,3,-1);sun.updateMatrixWorld();sun.updateProjectionMatrix()
    u.shadowAt.value.copy(half).multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse)
  }
  // What people wrote about hills hangs in the air inside this one.
  private hands(t:number,tall:boolean){
    const {lines}=this.inner
    this.inner.downpour.mesh.visible=false
    const spots:[at:number,y:number,z:number,size:number][]=[[when.lines[0],2.45,-4.6,tall?.18:.34],[when.lines[1],tall?2.12:1.80,-4.2,tall?.165:.30],[99,0,0,.2],[99,0,0,.2]]
    lines.forEach((l,i)=>{
      const [at,y,z,size]=spots[i],age=t-at
      l.tall=size;const x=6.9-l.long*.49
      l.pose(d=>({p:[x+d*.98,y+.05*Math.sin(d*1.4-t*1.3)+.04*age,z+.012*d*d+.12*Math.sin(d*.7+i)],up:[0,1,-.05]}),ramp(0,.75,age)*1.04,ramp(-.1,.2,age)*(1-ramp(34.5,34.8,t)))
    })
  }
  // Where a light leaves each of the lit houses, in the station's own space.
  hearths(){
    const {stage}=this
    return [stage.home,stage.school.house,stage.bakery.house,...stage.cottages].map(d=>{
      d.root.updateMatrix();return new Vector3(...d.lamp).applyMatrix4(d.root.matrix).applyMatrix4(desk)
    })
  }
  // What the paper camera sees, drawn from exactly where its lens is. Without the
  // camera itself and what belongs to it.
  private readonly seer=new PerspectiveCamera()
  private readonly alone=new Scene()
  look(r:WebGLRenderer,t:number,tall:boolean,to:WebGLRenderTarget){
    const {seer:c,root,gear}=this,v=shot(t,tall),clear=r.getClearColor(new Color()),alpha=r.getClearAlpha(),was=r.getRenderTarget()
    if(!this.alone.children.length){this.alone.children.push(root);this.alone.matrixWorldAutoUpdate=false;c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false}
    c.fov=v.fov;c.aspect=v.aspect;c.near=.05;c.far=60;c.updateProjectionMatrix();c.layers.set(0);c.layers.enable(1)
    const eye=v.eye.applyMatrix4(root.matrixWorld),at=v.at.applyMatrix4(root.matrixWorld)
    c.matrix.lookAt(eye,at,new Vector3(0,1,0)).setPosition(eye);c.matrixWorld.copy(c.matrix);c.matrixWorldInverse.copy(c.matrix).invert()
    const on=gear.root.visible;gear.root.visible=false
    r.setClearColor(new Color(.0016,.0034,.0072),1);r.setRenderTarget(to);r.render(this.alone,c)
    r.setRenderTarget(was);r.setClearColor(clear,alpha);gear.root.visible=on
  }
  // The sun's view of the town. Once a frame, before the hall draws.
  // The first shadow goes to the card one part at a time.
  *first(r:WebGLRenderer):Generator<Step>{
    const parts:Object3D[]=[];this.root.traverse(o=>{if((o as Mesh).isMesh&&o.visible&&o.layers.isEnabled(casts))parts.push(o)})
    for(const o of parts)o.layers.disable(casts)
    for(const o of parts){o.layers.enable(casts);this.shade(r);o.layers.disable(casts);yield 'work'}
    for(const o of parts)o.layers.enable(casts)
  }
  shade(r:WebGLRenderer){
    const {root,inner,sun,shades}=this
    if(!root.visible||!this.ready)return
    const own=inner.sun
    own.updateMatrixWorld(true)
    sun.projectionMatrix.copy(own.projectionMatrix);sun.projectionMatrixInverse.copy(own.projectionMatrixInverse)
    sun.matrixWorld.multiplyMatrices(root.matrixWorld,own.matrixWorld);sun.matrixWorldInverse.copy(sun.matrixWorld).invert()
    const to=r.getRenderTarget(),clear=r.autoClear
    sun.layers.set(casts);inner.cast.uniforms.density.value=1
    r.autoClear=true;r.setRenderTarget(inner.shadow);r.render(shades,sun)
    r.autoClear=clear;r.setRenderTarget(to)
  }
  dispose(){
    const {stage}=this
    if(!stage)return
    this.loan?.back(stage.renderer);this.gear?.dispose();this.house?.dispose();for(const b of this.bundles)b.dispose()
    const geometry=new Set<{dispose():void}>()
    // Some of it may still stand in the film's own scene.
    for(const from of [this.root,stage.scene])from.traverse((o:Object3D)=>{const m=o as Mesh;if(o instanceof InstancedMesh)geometry.add(o);if(m.geometry)geometry.add(m.geometry);if(m.material)for(const k of [m.material].flat())geometry.add(k)})
    for(const g of geometry)g.dispose()
    stage.verse.dispose();stage.plate.dispose();for(const s of [...stage.scans,...this.inner.textures])s.dispose();stage.u.fibre.value?.dispose()
    this.inner.cast.dispose();this.inner.shadow.dispose();this.inner.shadow.depthTexture?.dispose();stage.lens.dispose()
  }
}
