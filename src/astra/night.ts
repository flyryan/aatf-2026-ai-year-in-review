import {WebGLRenderer,PerspectiveCamera,Scene,Mesh,Object3D,ShaderMaterial,DoubleSide,Vector2,Vector3,Vector4,Texture,
  DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,PlaneGeometry,SphereGeometry,Matrix4,
  type BufferGeometry,type Material} from 'three'
import {rand,smooth} from '../stage/math.ts'
import {Submerged,under} from './subsurface.ts'
import {decay,hits} from './cues.ts'
import {drop,headlamp,place} from './route.ts'
import {harbour} from './launch.ts'
import {town,viaduct} from './town.ts'
import {cityVertex,cityFragment,skyVertex,skyFragment} from './palette.ts'
import {basinVertex,basinFragment} from './basin.ts'
import {shimmer,Current} from './current.ts'
import {departures} from './arcs.ts'
import {Singer} from './singer.ts'
import {Splash} from './splash.ts'
import {Harp} from './harp.ts'
import {Keyboard} from './keys.ts'
import {Express} from './express.ts'
import {Carillon} from './carillon.ts'
import {Mallet} from './mallet.ts'
import {Lens} from './lens.ts'
import {optics} from './home.ts'
import {snowdrift,lamplight} from './sparks.ts'
import type {Build} from './build.ts'

function grain(){
  const field=new Uint8Array(256*256)
  for(let i=0;i<field.length;i++)field[i]=Math.floor(rand(i)*256)
  const t=new DataTexture(field,256,256,RedFormat)
  t.wrapS=t.wrapT=RepeatWrapping
  t.generateMipmaps=true;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter
  t.needsUpdate=true
  return t
}
function map(img:HTMLImageElement,ratio=1){
  const tex=new Texture(img)
  tex.anisotropy=ratio;tex.flipY=false;tex.needsUpdate=true
  return tex
}

function uniformSet(){
  return {
    time:{value:0},note:{value:new Vector3()},engine:{value:new Vector3()},spark:{value:0},
    whale:{value:new Vector3()},swell:{value:0},reflected:{value:0},
    chimes:{value:departures().map(({flash,comet})=>new Vector4(...comet(0),flash))},
    paper:{value:grain()},screen:{value:new Vector2()},pulse:{value:0},
    current:{value:new Vector3()},low:{value:0},focus:{value:10}
  }
}
export type Light=ReturnType<typeof uniformSet>

export interface Stage{
  scene:Scene
  uniforms:Light
  part:(m:Build,parent?:Object3D)=>Mesh
}

const strokes=[...hits.bells,15.8,...hits.train,...hits.harp,...hits.plunge]
const turn=new Matrix4().makeScale(1,-1,1)
export class Night implements Stage{
  readonly canvas:HTMLCanvasElement
  readonly scene=new Scene()
  // The only foreground snow disappears by 1.3 metres. Spending less
  // precision there separates the saloon windows 100 metres away.
  readonly camera=new PerspectiveCamera(55,1,.65,900)
  readonly uniforms=uniformSet()
  readonly renderer:WebGLRenderer
  private reflection=new PerspectiveCamera()
  private plates:Texture[]
  private paint:ShaderMaterial
  private basin:Mesh
  readonly lens:Lens
  private launches!:(t:number)=>void
  private mallet!:Mallet
  private carillon!:Carillon
  private express!:Express
  private keys!:Keyboard
  private harp!:Harp
  private splash!:Splash
  private current!:Current
  private singer!:Singer
  private submerged?:Submerged
  private parts=this.assemble()
  private seeThrough={value:0}
  private opening=0
  constructor(context:WebGL2RenderingContext,winter:HTMLImageElement,facades:HTMLImageElement,ornament:HTMLImageElement,master=false){
    this.canvas=context.canvas as HTMLCanvasElement
    this.renderer=new WebGLRenderer({canvas:this.canvas,context,alpha:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    this.renderer.info.autoReset=false
    this.reflection.matrixWorldAutoUpdate=false
    this.reflection.matrixAutoUpdate=false
    const u=this.uniforms
    const sky=map(winter),tiles=map(facades,Math.min(this.renderer.capabilities.getMaxAnisotropy(),8))
    const detail=map(ornament,Math.min(this.renderer.capabilities.getMaxAnisotropy(),6))
    this.plates=[sky,tiles,detail,u.paper.value]
    this.lens=new Lens(this.renderer,master)
    this.paint=new ShaderMaterial({vertexShader:cityVertex,fragmentShader:cityFragment,side:DoubleSide,
      uniforms:{...u,tiles:{value:tiles},ornament:{value:detail}}})
    const starfield=new Mesh(new SphereGeometry(1,40,22),new ShaderMaterial({
      vertexShader:skyVertex,fragmentShader:skyFragment,side:DoubleSide,depthWrite:false,
      uniforms:{...u,winter:{value:sky}}}))
    starfield.frustumCulled=false;starfield.renderOrder=-50
    this.scene.add(starfield)
    this.basin=new Mesh(new PlaneGeometry(),new ShaderMaterial({
      vertexShader:basinVertex,fragmentShader:basinFragment,side:DoubleSide,
      uniforms:{...u,mirror:{value:this.lens.mirror.texture},
        refracted:{value:this.lens.small[0].texture},seeThrough:this.seeThrough}
    }))
    this.basin.frustumCulled=false
    this.basin.renderOrder=-20
    this.scene.add(this.basin)
  }
  // A player with a scene to spare builds one part a frame. Whoever asks for
  // a picture first gets the rest at once.
  build(){return !this.parts.next().done}
  private *assemble():Generator<void>{
    for(const district of town()){this.part(district);yield}
    for(const section of viaduct()){this.part(section);yield}
    lamplight(this)
    yield
    snowdrift(this)
    yield
    this.launches=harbour(this)
    yield
    this.mallet=new Mallet(this)
    yield
    this.carillon=new Carillon(this)
    yield
    yield* this.carillon.cast(this)
    this.express=new Express(this)
    yield* this.express.couple(this)
    yield
    this.keys=new Keyboard(this)
    yield* this.keys.lay(this)
    yield
    this.harp=new Harp(this)
    yield* this.harp.string(this)
    yield
    this.splash=new Splash(this)
    this.current=new Current(this)
    yield
    this.singer=new Singer(this)
    yield
    yield* this.singer.dress(this)
    this.submerged=new Submerged(this.singer)
  }
  part(b:Build,parent:Object3D=this.scene){
    const m=new Mesh(b.geometry(),this.paint)
    parent.add(m)
    return m
  }
  // Every pass with shaders of its own, for a player that prepares them ahead.
  get views(){
    const {scene,camera,lens}=this
    return [[scene,camera,lens.exposure],[scene,camera,lens.mirror,this.basin],[this.submerged!.scene,camera,lens.small[0]],...lens.views] as const
  }
  resize(w:number,h:number){
    const u=this.uniforms
    if(u.screen.value.x!==w||u.screen.value.y!==h){
      this.renderer.setSize(w,h,false);this.lens.resize(w,h);u.screen.value.set(w,h)
    }
  }
  prepare(t:number,w:number,h:number,low=false){
    while(this.build());
    const u=this.uniforms
    this.resize(w,h)
    place(this.camera,t,w/h)
    u.low.value=Number(low)
    u.time.value=t
    u.note.value.set(...drop(t))
    u.note.value.y-=Math.max(0,t-32)*12
    u.focus.value=Math.max(9,u.note.value.distanceTo(this.camera.position))
    u.engine.value.set(...headlamp(t))
    u.spark.value=decay(t,strokes,.083)
    u.swell.value=smooth(34.05,37.4,t)*(.77+.23*decay(t,hits.song,.8))
    u.whale.value.set(40,0,-280)
    u.current.value.set(...shimmer(t,2))
    u.pulse.value=smooth(31.98,32.35,t)*(1-smooth(35.23,37.92,t))
    this.opening=smooth(32,38,t)
    this.launches(t)
    this.mallet.draw(t,this.camera.position,low)
    this.carillon.draw(t,low)
    this.express.draw(t,low)
    this.keys.draw(t,low)
    this.harp.draw(t,low)
    this.splash.draw(t,low)
    this.current.draw(t,low)
    this.singer.draw(t,low)
  }
  render(t:number,w:number,h:number,low=false){
    this.prepare(t,w,h,low)
    const {reflection:r,camera:c,lens,scene,renderer,uniforms:u}=this
    renderer.info.reset()
    // Mirror the whole basis through y=0, preserving lens and camera
    // roll. Do not render a second opaque copy of the water itself.
    r.projectionMatrix.copy(c.projectionMatrix)
    r.matrixWorld.multiplyMatrices(turn,c.matrixWorld)
    r.matrixWorldInverse.copy(r.matrixWorld).invert()
    u.reflected.value=1;this.basin.visible=false
    renderer.setRenderTarget(lens.mirror)
    renderer.render(scene,r)
    u.reflected.value=0;this.basin.visible=true
    this.seeThrough.value=under(t)
    if(this.seeThrough.value>0){
      renderer.setRenderTarget(lens.small[0])
      renderer.render(this.submerged!.scene,c)
    }
    renderer.setRenderTarget(lens.exposure)
    renderer.render(scene,c)
    lens.finish(renderer,this.opening,Math.min(w,h)*.0047*(1-smooth(28,32,t)),1,optics(t,w/h))
    return this.canvas
  }
  dispose(){
    const geometry=new Set<BufferGeometry>(),materials=new Set<Material>()
    this.scene.traverse(o=>{
      const m=o as Mesh
      if(m.geometry)geometry.add(m.geometry)
      if(m.material)for(const mat of [m.material].flat())materials.add(mat)
    })
    for(const m of materials)m.dispose()
    for(const g of geometry)g.dispose()
    for(const p of this.plates)p.dispose()
    this.submerged?.dispose();this.lens.dispose();this.renderer.dispose()
  }
}
