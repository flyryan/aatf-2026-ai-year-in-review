import * as T from 'three'
import {Library,building} from '../../september/library.ts'
import {whole} from '../../september/portal.ts'
import {screenVertex} from '../../september/entrance.ts'
import {observatoryFragment} from '../../september/observatory.ts'
import {surfaceTime,type Ascent} from '../../september/ascent.ts'
import {ascent} from './stand.ts'
import {clear,open} from '../../september/passage.ts'
import {travel} from '../../september/camera.ts'
import type {WitnessArt} from '../../september/witness.ts'
import {mix,sat,smooth} from '../../stage/math.ts'
import {compile,proof,type View} from '../../overture/shaders.ts'
import type {Kit,Step} from '../station.ts'
import {frame,framed,lensFrame,libraryPlan,pathPlan,roomCamera,shot as shotAt,under} from './plan.ts'
import {stateUniforms,teach} from './clay.ts'
import {blendMaterial,outline,standin,tubes,type Blend} from './blend.ts'
import {strokeUniforms} from './lines.ts'
import {crossing,deep,motes} from './sea.ts'
import {ahead,decode,source} from '../../overture/plates.ts'
import {upright} from '../shape.ts'
import {Figure} from './figure.ts'
import {railing} from './rail.ts'
import {spray} from './spray.ts'
import {beats,filmTime,flow} from './clock.ts'

export type Plates=WitnessArt&{stack:HTMLImageElement,dome:HTMLImageElement}
type Uniforms=Record<string,T.IUniform>
type Painted=T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const identity=new T.Camera()

function quad(uniforms:Uniforms,fragmentShader:string,options:Partial<T.ShaderMaterialParameters>={}){
  const m=new T.ShaderMaterial({uniforms,vertexShader:screenVertex,fragmentShader,depthTest:false,depthWrite:false,...options})
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),m)
  mesh.frustumCulled=false
  return mesh
}
// The building steps of the shapes, as steps of the preparation.
function* steps<X>(work:Generator<void,X>):Generator<Step,X>{
  for(;;){const s=work.next();if(s.done)return s.value;yield 'work'}
}
const scene=(...parts:T.Object3D[])=>{const s=new T.Scene();s.add(...parts);return s}

// The film's dome looks through moving water until the lens is dry. From then on
// it multiplies that water by nothing, so it need not be worked out for every pixel.
const clouds=/float n=(clouds\(.+?\*seconds\));\s*(p\+=wet\*.+?;)/
export const dome=observatoryFragment.replace(clouds,'float n=.5;if(wet>0.||seconds<30.48){n=$1;$2}')

// Frames of the planned camera hang on its way, one for each beat. The picture
// of the first version hangs where its own camera stood.
const marks=[14.4,14.8,15.2,15.6]
const version=27.6
// Where the paws hold the rail.
const paw=new T.Vector3(.2594,.16317,1.0364)
// The painted Skunky beside the plan's stand-in.
const tall=1

export class Flight{
  private library?:Library
  private seconds!:{seconds:T.IUniform<number>,viewport:T.IUniform<T.Vector2>}
  private world=new T.Scene()
  private eye=new T.PerspectiveCamera(60,16/9,.05,190)
  private roomEye=new T.PerspectiveCamera()
  private helper=new T.PerspectiveCamera()
  private state=stateUniforms()
  private walls=strokeUniforms()
  private gold=strokeUniforms()
  private goldRoom=strokeUniforms()
  private lensInk=strokeUniforms()
  private markInk=strokeUniforms()
  private roomInk=strokeUniforms()
  private plan=new T.Group()
  private room=new T.Group()
  private lens:T.Mesh
  private figure3!:T.Mesh
  private outline!:T.Mesh
  private marks=new T.Group()
  private paths:T.Mesh[]=[]
  private card:Painted
  private sea=deep()
  private motes=motes()
  private clay:T.ShaderMaterial
  private main=new T.WebGLRenderTarget(4,4,{samples:4,type:T.UnsignedByteType})
  private back=new T.WebGLRenderTarget(4,4,{depthBuffer:false})
  private figure=new Figure()
  private unpack:(t:number)=>void
  private now=0
  private rehearsal?:Generator<void>
  private rail=railing()
  private spray=spray()
  private dome
  private look
  private filmScene:T.Scene
  private crossScene:T.Scene
  private sent:T.Texture[]=[]
  readonly output={scene:{value:null as T.Texture|null}}
  private w=0;private h=0;private shape=0
  constructor(private kit:Kit,private r:T.WebGLRenderer,private plates:Plates,private blend:Blend){
    this.lens=frame().build(this.lensInk);this.lens.matrixAutoUpdate=false
    this.clay=blendMaterial(blend)
    this.plan.add(this.lens,this.marks)
    this.room.matrixAutoUpdate=false;this.room.matrix.copy(under)
    this.card=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{map:{value:null},show:{value:1}},
      vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,1.,1.);}',
      fragmentShader:`varying vec2 at;uniform sampler2D map;uniform float show;void main(){
        vec2 e=min(at,1.-at)*vec2(1.3125,1.);float d=min(e.x,e.y),w=max(fwidth(d),.0008);
        vec3 c=mix(vec3(1.,.93,.78),texture2D(map,at).rgb,smoothstep(.007,.007+w,d));
        gl_FragColor=vec4(c,show*smoothstep(0.,w,d));}`}))
    this.card.matrixAutoUpdate=false;this.card.frustumCulled=false;this.card.renderOrder=6
    this.dome={glass:{value:null as T.Texture|null},origin:{value:new T.Vector4()},angles:{value:new T.Vector4()},film:{value:new T.Vector3()},
      screen:{value:new T.Vector2()},seconds:{value:0},turntable:{value:0}}
    this.look={scene:{value:null as T.Texture|null},dry:{value:null as T.Texture|null},seconds:{value:0},flow:{value:0},ratio:{value:1}}
    this.filmScene=scene(quad(this.dome,dome),...this.rail.meshes,...this.figure.meshes,this.spray.mesh)
    this.crossScene=scene(quad(this.look,crossing))
    this.unpack=ahead([[3,4,plates.witness,plates.paw]],decode)
  }
  // Browsers throw away unpacked paintings. Skunky's are unpacked again well before he
  // appears, and he rehearses while we fly through the plan.
  warm(t:number){
    const near=t>11&&t<beats.still,{plates,w,h}=this,here=[plates.witness,plates.paw].every(x=>source(x)!==x)
    this.unpack(near?2*sat((t-11)/2.4):9);this.now=t
    // Without the first two he hasn't begun, or a lost graphics card has emptied all of them.
    if(!near||!here){this.leave();return}
    try{(this.rehearsal??=this.figure.rehearse(this.r,w,h,plates,()=>this.now>=19.1)).next()}
    // He is painted from the loaded pictures then, as after a jump.
    catch(e){console.warn('Using the loaded pictures for his flight',e)}
  }
  private leave(){this.rehearsal?.return(undefined);this.rehearsal=undefined;this.figure.leave()}
  // Everything the flight needs, one small thing for each step.
  *prepare(first:HTMLImageElement,full:T.WebGLRenderTarget):Generator<Step>{
    const {plates,blend,kit}=this
    const parts=yield* steps(building(plates.stack))
    this.library=new Library(plates.stack,parts)
    const world=this.world=this.library.views[0][0]
    this.seconds=(world.children as Painted[]).find(m=>m.material.uniforms.viewport)!.material.uniforms as typeof this.seconds
    teach(world,this.state)
    yield 'work'
    // The film's pictures as the film sends them, only in strips.
    const books=yield* this.send(plates.stack,4)
    this.repeat(books)
    for(const m of world.children as Painted[])if(m.material.uniforms.books)m.material.uniforms.books.value=books
    this.dome.glass.value=yield* this.send(plates.dome,1)
    this.card.material.uniforms.map.value=yield* this.send(first,8)
    this.figure3=new T.Mesh(yield* steps(standin(blend)),this.clay);this.figure3.matrixAutoUpdate=false;this.figure3.frustumCulled=false
    yield 'work'
    this.outline=outline(blend).build(this.roomInk)
    yield 'work'
    const shell=new T.Mesh(yield* steps(tubes(blend)),this.clay)
    shell.frustumCulled=false;this.room.add(this.figure3,this.outline,shell)
    yield 'work'
    const lines=yield* steps(libraryPlan())
    yield 'work'
    this.plan.add(lines.build(this.walls))
    yield 'work'
    const {x,y}=kit.air.size.value
    this.measure(x,y)
    yield* steps(this.shaped(x,y))
    for(const target of [this.main,this.back,full]){this.r.initRenderTarget(target);yield 'work'}
    world.add(this.sea,this.plan,this.room,this.motes,this.card)
    // The flight has scenes of its own: their shaders and shapes go ahead, too.
    const views:View[]=[[world,this.eye,this.main],[...this.library.views[1],this.main],
      [this.filmScene,identity,this.back],[this.crossScene,identity,full]]
    // `proof` draws stand-ins that inherit from the real shapes. With a listener
    // here first they share the list, and `dispose` below reaches the tables of
    // the pillars, even if nobody ever got to see them.
    world.traverse(o=>{if(o instanceof T.InstancedMesh)o.addEventListener('dispose',()=>{})})
    yield* compile(this.r,views);yield* proof(this.r,views,part=>part)
  }
  private *send(image:HTMLImageElement,aniso:number):Generator<Step,T.Texture>{
    const t=yield* this.kit.send(image,{color:T.NoColorSpace,aniso})
    this.sent.push(t)
    return t
  }
  // The books go around the room fifty times.
  private repeat(t:T.Texture){
    const {r}=this,g=r.getContext()
    t.wrapS=t.wrapT=T.RepeatWrapping
    r.state.bindTexture(g.TEXTURE_2D,(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture)
    for(const side of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,side,g.REPEAT)
  }
  resize(w:number,h:number){
    if(w===this.w&&h===this.h)return
    this.measure(w,h)
    if(Math.abs(w/h/this.shape-1)>.004)whole(this.shaped(w,h))
  }
  private measure(w:number,h:number){
    this.w=w;this.h=h
    this.main.setSize(w,h);this.back.setSize(w,h)
    this.figure.measure(w,h)
    for(const u of [this.walls,this.gold,this.goldRoom,this.lensInk,this.markInk,this.roomInk])u.size.value.set(w,h)
    this.look.ratio.value=w/h
  }
  // The way of the camera and its pictures depend on the shape of the screen.
  private *shaped(w:number,h:number){
    this.shape=w/h
    for(const m of [...this.paths,...this.marks.children as T.Mesh[]]){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose()}
    const path=yield* pathPlan(w,h,this.blend.lens)
    this.paths=[path.library.build(this.gold),path.room.build(this.goldRoom)]
    this.plan.add(...this.paths)
    yield
    for(const t of marks){
      const m=frame(1.7).build(this.markInk)
      m.matrixAutoUpdate=false
      framed(shotAt(w,h,filmTime(t),this.helper),3.2,m.matrix)
      this.marks.add(m)
    }
    // The picture hangs where that camera saw it, so its edges meet the world.
    framed(shotAt(1280,720,version,this.helper),6.4,this.card.matrix,[440/640-1,1-680/360,1,1-40/360])
    this.card.matrixWorldNeedsUpdate=true
  }
  // The whole plan from outside, before we fly it. Position and target in the
  // library's metres, head down like everything here.
  outside(position:T.Vector3,target:T.Vector3,fov:number,[x,y]:readonly number[]=[0,0]){
    const c=this.eye,{w,h}=this
    c.setViewOffset(w,h,x*w,-y*h,w,h)
    c.up.set(0,-1,0);c.position.copy(position);c.lookAt(target)
    c.fov=fov;c.aspect=this.w/this.h;c.near=.05;c.far=260
    c.matrixWorldAutoUpdate=true
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return c
  }
  // The camera of the film at the start of the flight.
  inside(tf:number){
    const c=this.eye
    c.near=.05;c.far=190;c.matrixWorldAutoUpdate=true
    return shotAt(this.w,this.h,tf,c)
  }
  private into(target:T.WebGLRenderTarget,s:T.Scene,c:T.Camera){
    this.r.setRenderTarget(target);this.r.render(s,c);this.r.setRenderTarget(null)
  }
  // Only this part of the picture is drawn, from the top: 0 to 1.
  private only(target:T.WebGLRenderTarget,from=0,to=1){
    const a=Math.floor(this.h*(1-sat(to))),b=Math.ceil(this.h*(1-sat(from)))
    target.scissorTest=b-a<this.h;target.scissor.set(0,a,this.w,b-a)
    return b>a
  }
  draw(t:number,given?:T.PerspectiveCamera){
    const {r,w,h}=this,library=this.library!,tf=filmTime(t,w/h)
    const color=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),auto=r.autoClear
    r.setClearColor(0x03090f,1);r.autoClear=true
    this.only(this.main);this.only(this.back);this.state.keep.value=1
    // Two rings of light run ahead of us and finish the walls. They are set for
    // every picture, because a viewer can jump to any of them.
    this.state.clayAt.value=t<beats.clay-.2?1e6:travel(t,[[14,40],[14.2,26],[15.1,0],[15.7,-30]])
    this.state.filmAt.value=t<14.9?1e6:travel(t,[[14.9,40],[15.1,26],[16.25,0],[16.75,-30]])-60*smooth(16.75,17.1,t)
    if(tf<29)this.travel(t,tf,given)
    else if(tf<open){
      r.setRenderTarget(this.main);library.portal.draw(r,tf,w,h);r.setRenderTarget(null)
      this.output.scene.value=this.main.texture
    }else{
      // The edge of the water on the lens. Above it is the film and below it the
      // plan, and each is drawn as far as it can be seen.
      const eye=ascent(w,h,tf),line=.5+3.6*(tf-surfaceTime),over=tf>=30.96,last=over?1:line+.12
      if(!over&&this.only(this.main,line-.12)){
        this.planRoom(eye,t)
        // The gold of the depths stays behind as we slow down.
        this.state.keep.value=1-smooth(18.7,19.7,t)
        if(tf<clear&&this.state.keep.value>0){
          r.setRenderTarget(this.main);r.autoClear=false;r.clearDepth()
          library.portal.draw(r,tf,w,h)
          r.autoClear=true;r.setRenderTarget(null)
        }
      }
      if(over||this.only(this.back,0,last))this.film(eye,tf,t,last)
      this.look.scene.value=this.main.texture;this.look.dry.value=this.back.texture
      this.look.seconds.value=tf;this.look.flow.value=flow(t)
      // The crossing itself is drawn by the pane in front of the lens.
      this.output.scene.value=over?this.back.texture:null
    }
    r.setClearColor(color,alpha);r.autoClear=auto
  }
  // Under water, in the plan and through the library.
  private travel(t:number,tf:number,given?:T.PerspectiveCamera){
    const {w,h,clay,world}=this,library=this.library!,outside=!!given,c=given??this.inside(tf)
    // 1 while we stand far off and see all three rooms at once.
    const far=smooth(11.8,12.6,t)*(1-smooth(13.4,14.3,t))
    this.walls.gone.value=this.state.clayAt.value
    this.walls.drawn.value=t<11.8?-1:1.25*travel(t,[[11.8,0],[12.7,1]])
    this.walls.strength.value=.85
    this.goldRoom.drawn.value=t<11.95?this.along(t):2
    this.gold.drawn.value=t<11.9?-1:2
    this.gold.strength.value=(1-smooth(27.8,28.9,tf))*mix(1.15,.8,smooth(13.6,14.2,t))*smooth(11.9,12.5,t)
    this.goldRoom.strength.value=1.15
    for(const u of [this.walls,this.gold,this.goldRoom]){
      u.front.value=far*Math.max(0,c.position.length()-34)
      u.haze.value=mix(outside&&t<12.8?60:46,62,far);u.scale.value=mix(outside&&t<12.8?1.2:3,9,far)
    }
    this.outline.visible=far>.01
    this.roomInk.strength.value=.5*far;this.roomInk.haze.value=1e5;this.roomInk.scale.value=1
    const u=clay.uniforms
    u.lift.value=mix(1,2.4,far);u.drain.value=0;u.rise.value=1;u.swing.value=0;u.haze.value=.05*(1-smooth(11.8,12.3,t))+.0005
    u.reach.value=mix(.9,10,smooth(8.3,10.1,t))
    this.turn(0)
    this.markInk.haze.value=30;this.markInk.scale.value=1.6;this.markInk.strength.value=.95*smooth(13.8,14.3,t)
    this.marks.children.forEach((m,i)=>{m.visible=t>13.8&&t<marks[i]-.02})
    this.carry(t,far)
    library.portal.prepare(t<beats.clay-.2?20:tf,h)
    // The library's own pool and spray are switched by `prepare`.
    const own:T.Object3D[]=[this.plan,this.sea,this.motes,this.room,this.card]
    for(const p of world.children)if(!own.includes(p)){
      if(t<beats.clay-.2)p.visible=false
      else if(!(p as Painted).material?.uniforms?.dive)p.visible=true
    }
    this.plan.visible=this.sea.visible=this.motes.visible=true
    this.room.visible=t<14.8
    this.card.visible=t>13.85&&t<16.65
    this.card.material.uniforms.show.value=smooth(13.85,14.25,t)*(1-smooth(16.35,16.62,t))
    if(upright(this.w,this.h))this.hang(c,t)
    this.water(c,t)
    this.seconds.seconds.value=tf;this.seconds.viewport.value.set(w,h)
    this.into(this.main,world,c)
    this.output.scene.value=this.main.texture
  }
  // An upright screen is too narrow for a picture that hangs where its camera stood.
  // There it swings in before the lens and fits, until we fly into its whirl.
  private hang(c:T.PerspectiveCamera,t:number){
    const wide=travel(t,[[13.85,.5],[14.4,.74],[16.18,.86],[16.4,1.15],[16.65,2.6]]),high=wide*this.shape/1.3125,tilt=travel(t,[[13.85,-.42],[14.4,-.15],[16,0]])
    const x=.47*smooth(16.2,16.48,t)*wide,y=travel(t,[[13.85,-.62],[14.4,-.40],[16.1,-.10],[16.6,0]]),m=framed(c,2.2,this.card.matrix,[x-wide,y-high,x+wide,y+high])
    const R=new T.Vector3(),U=new T.Vector3(),M=new T.Vector3(),p=new T.Vector3().setFromMatrixPosition(m)
    m.extractBasis(R,U,M)
    const a=R.length(),b=U.length(),cos=Math.cos(tilt),sin=Math.sin(tilt),right=R.clone().divideScalar(a),up=U.clone().divideScalar(b)
    m.makeBasis(R.copy(right).multiplyScalar(a*cos).addScaledVector(up,-a*sin),U.copy(right).multiplyScalar(b*sin).addScaledVector(up,b*cos),M).setPosition(p)
    this.card.matrixWorldNeedsUpdate=true
  }
  // Where a corner of the first version's picture stands on the screen, -1 to 1.
  corner(x:number,y:number){return new T.Vector3(x,y,1).applyMatrix4(this.card.matrix).project(this.eye)}
  get surfaceScene(){return this.crossScene}
  private water(c:T.Camera,t:number){
    this.sea.material.uniforms.t.value=t
    this.motes.material.uniforms.t.value=t;this.motes.material.uniforms.h.value=this.h
    c.getWorldPosition(this.motes.material.uniforms.eye.value)
  }
  // Which of the plan's own keys the small camera has reached: it comes out of
  // the water with the first one we can see and stops where the film stops.
  private key(t:number){
    const l=this.blend.lens,from=l.findIndex(x=>x.at[1]>-1.9)
    return {from,i:from+smooth(10.2,11.8,t)*(100-from)}
  }
  private along(t:number){
    if(t<10.2)return -1
    const {from,i}=this.key(t)
    return (i-from)/(this.blend.lens.length-1-from)
  }
  // The small camera: first the plan's own keys, then all the way of the film.
  private carry(t:number,far:number){
    const m=this.lens.matrix,l=this.blend.lens
    this.lens.visible=t>10.1&&t<13.85
    this.lensInk.haze.value=1e5;this.lensInk.scale.value=mix(.8,40,far)
    if(t<12.18){
      const {i}=this.key(t),n=Math.min(l.length-2,Math.floor(i))
      lensFrame(l[n],.62,m)
      const b=lensFrame(l[n+1],.62)
      m.elements.forEach((v,j)=>{m.elements[j]=mix(v,b.elements[j],i-n)})
      this.lensInk.strength.value=smooth(10.1,10.4,t)*(1-smooth(11.85,12.15,t))
    }else{
      const tf=travel(t,[[12.2,23.9],[12.8,27.2],[13.25,29.6],[13.7,32.6]])
      framed(shotAt(this.w,this.h,tf,this.helper),mix(9,6,smooth(28.6,30.6,tf)),m)
      this.lensInk.strength.value=1.3*smooth(12.2,12.4,t)*(1-smooth(13.55,13.8,t))
    }
  }
  // His stand-in, turned about his paws on the rail. In the plan of 2:32 AM he
  // stood sideways here. The film has him face us, so he does at the crossing.
  private turn(a:number,along=0,size=1){
    const p=this.blend.head.figure.at
    this.figure3.matrix.makeRotationY(along).multiply(new T.Matrix4().makeTranslation(paw.x,0,paw.z)).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeScale(size,size,size))
      .multiply(new T.Matrix4().makeTranslation(p[0]-paw.x,p[1],p[2]-paw.z))
    this.figure3.matrixWorldNeedsUpdate=true
  }
  private planRoom(eye:Ascent,t:number){
    const c=roomCamera(this.roomEye,eye),u=this.clay.uniforms
    c.matrixWorldAutoUpdate=false
    c.matrixWorld.premultiply(under)
    c.matrixWorldInverse.copy(c.matrixWorld).invert()
    for(const p of this.world.children)p.visible=p===this.room||p===this.sea
    this.water(c,t)
    u.rise.value=eye.paw.y/paw.y
    this.turn(-.62,Math.atan2(eye.paw.x,eye.paw.z)-Math.atan2(paw.x,paw.z),u.rise.value*tall)
    u.reach.value=99;u.lift.value=1.9;u.haze.value=.03;u.drain.value=1;u.swing.value=-1.25;this.outline.visible=false
    this.into(this.main,this.world,c)
    c.matrixWorldAutoUpdate=true
  }
  private film(p:Ascent,tf:number,t:number,last:number){
    const d=this.dome
    d.seconds.value=tf
    d.turntable.value=p.q.turn+.085*(33.31-tf)
    d.origin.value.set(p.x,p.y,p.z,1-smooth(surfaceTime-.23,surfaceTime+.14,tf))
    d.angles.value.set(p.cy,p.sy,p.cp,p.sp);d.film.value.set(p.u,p.v,p.f);d.screen.value.set(p.w,p.h)
    // He breathes on while the camera hardly moves.
    this.rail.set(p,tf)
    this.figure.paint(p,last,tf,tf+.5*smooth(19.2,22,t)*(1-smooth(22,24.8,t)),this.plates)
    this.spray.set(p,tf)
    this.into(this.back,this.filmScene,identity)
  }
  dispose(){
    this.unpack(9);this.leave()
    const own:T.Object3D[]=[this.plan,this.room,this.sea,this.motes,this.card]
    for(const o of own)o.removeFromParent()
    this.world.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
    this.library?.dispose()
    for(const o of own)o.traverse(x=>{const m=x as T.Mesh;m.geometry?.dispose();(m.material as T.Material|undefined)?.dispose()})
    for(const t of this.sent)t.dispose()
    for(const s of [this.filmScene,this.crossScene])for(const c of s.children as Painted[]){c.geometry.dispose();c.material.dispose()}
    this.main.dispose();this.back.dispose();this.figure.dispose()
  }
}
