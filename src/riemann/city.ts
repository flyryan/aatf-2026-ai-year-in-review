import * as T from 'three'
import {type C,type as text,TAU,tint,sheet,oval,ease} from '../overture/paint.ts'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {type View,view,line} from './light.ts'
import {type Art} from './art.ts'
import {type Flight,flyby,tiles} from './causeway.ts'
import {bridgeGeometry,bridgeSections} from './viaduct.ts'
import {shadowVertex,shadowFragment,landscapeVertex,landscape,heavensVertex,heavens} from './dawnlight.ts'
import {paperCity} from './paperCity.ts'

export function numerals(){
  const N=216,c=sheet(N*5,N*4)
  for(let n=1;n<=tiles;n++){
    const x=N*((n-1)%5)+N/2,y=N*Math.floor((n-1)/5)+N/2
    c.save();c.translate(x,y);c.scale(N/216,N/216)
    const linework=(inset:number,color:string,width:number)=>{
      const size=108-inset
      c.beginPath();c.roundRect(-size,-size,size*2,size*2,12)
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    const brass=tint(c,-95,48,91,-38,'#63311d','#d5ab60','#ae7d3f','#edc678','#674124')
    c.fillStyle=brass;c.fillRect(-109,-109,218,218)
    linework(2,'#3a2923',5);linework(15,'#47301a',4);linework(19,'#dfbe6b',2)
    oval(c,0,0,84,84,'#251c1e',0,2.6,'#e6bf76')
    oval(c,0,0,79,79,tint(c,-66,-74,60,88,'#976e48','#deb879','#ba8a4e','#e3c285'),0,2,'#765438')
    for(const j of [-1,1])for(const i of [-1,1]){
      oval(c,i*71,j*71,9,9,'#573c21')
      oval(c,i*71,j*71,5,5,'#dcb572')
      oval(c,i*71-.5,j*71-1.5,2.3,2.3,'#f5da9c')
    }
    for(let i=0;i<144;i++){
      const a=TAU*i/144,b=i%12===0?70:74
      line(c,[Math.sin(a)*b,Math.cos(a)*b],[Math.sin(a)*78,Math.cos(a)*78],1.44,'#64421fa1')
    }
    const size=n<10?103:82
    text(c,String(n),0,size*.359+2.5,size,'#fbe093','900 Gotham','center',131)
    text(c,String(n),0,size*.359,size,'#191521','900 Gotham','center',131)
    c.restore()
  }
  return c.canvas
}
function page(plate:HTMLImageElement|HTMLCanvasElement,repeat=false){
  const tx=new T.Texture(plate)
  tx.flipY=false
  tx.anisotropy=4
  if(repeat)tx.wrapT=tx.wrapS=T.RepeatWrapping
  tx.needsUpdate=true
  return tx
}
export function align(c:T.PerspectiveCamera,v:View,g:Flight){
  const {w,h}=v
  c.position.set(...g.camera)
  c.up.set(...g.Y)
  const [x,y,z]=g.dir
  c.lookAt(c.position.x+x,c.position.y+y,c.position.z+z)
  c.fov=Math.atan(h/(2*g.f))*360/Math.PI
  c.setViewOffset(w,h,w/2-g.x,h/2-g.y,w,h)
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}

export class Airborne{
  private renderer:T.WebGLRenderer
  private mirror=new T.WebGLRenderTarget(1,1,{samples:0})
  private sundial=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048)})
  private shade:T.ShaderMaterial
  private shadeReady=false
  private world=new T.Scene()
  private camera=new T.PerspectiveCamera(63,1.77,.2,3400)
  private solid:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private sky:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private textures:T.Texture[]
  private clock={value:105}
  private sun={value:new T.Vector3()}
  private inverted={value:0}
  private returned={value:null as T.Texture|null}
  private bad=false
  private canvas:HTMLCanvasElement
  constructor(a:Art,gl:WebGL2RenderingContext,canvas:HTMLCanvasElement,labels:HTMLCanvasElement,geometry:T.BufferGeometry){
    this.canvas=canvas
    const renderer=this.renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
    const textures=this.textures=[page(a.alba),page(a.sidereal),page(a.travertine,true),page(a.olympus),page(a.keys),page(labels),page(a.grove),page(a.parterre)]
    const common={t:this.clock,mirrored:this.inverted,solar:this.sun,penumbra:{value:this.sundial.depthTexture}}
    this.shade=new T.ShaderMaterial({
      uniforms:{islands:{value:textures[4]},trees:{value:textures[6]},rock:{value:textures[7]}},
      vertexShader:shadowVertex,fragmentShader:shadowFragment,side:T.DoubleSide
    })
    canvas.addEventListener('webglcontextrestored',()=>{this.shadeReady=false})
    this.solid=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:{...common,slabs:{value:textures[2]},towers:{value:textures[3]},islands:{value:textures[4]},brass:{value:textures[5]},trees:{value:textures[6]},rock:{value:textures[7]}},
      vertexShader:landscapeVertex,fragmentShader:landscape,side:T.DoubleSide
    }))
    this.sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{...common,sky:{value:textures[0]},night:{value:textures[1]},reflection:this.returned,
        unproject:{value:this.camera.projectionMatrixInverse},toWorld:{value:this.camera.matrixWorld}},
      vertexShader:heavensVertex,fragmentShader:heavens,depthWrite:false,depthTest:false
    }))
    this.sky.frustumCulled=false
    this.sky.renderOrder=-5
    this.world.add(this.solid,this.sky)
    renderer.debug.onShaderError=(gl,prog,vs,fs)=>{
      this.bad=true
      console.error(gl.getProgramInfoLog(prog),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs))
    }
  }
  compile(){this.renderer.compile(this.world,this.camera)}
  *upload():Generator<Step>{
    for(const mat of this.textures){
      yield 'work'
      this.renderer.initTexture(mat)
    }
  }
  // The city, its reflection and its shadow each have shaders of their own.
  *warm():Generator<Step>{
    const shadow=new T.Scene()
    shadow.add(new T.Mesh(this.solid.geometry,this.shade))
    const views=[[this.world,this.camera],[this.world,this.camera,this.mirror],[shadow,this.camera,this.sundial]] as const
    yield* compile(this.renderer,views)
    yield* proof(this.renderer,views)
  }
  render(c:C,v:View,t:number,pose:Flight){
    const {q,w,h}=v
    const width=Math.round(w*q),height=Math.round(h*q)
    const r=this.renderer
    if(this.bad||r.getContext().isContextLost())return false
    if(this.canvas.width!==width||this.canvas.height!==height){
      r.setSize(width,height,false)
      this.mirror.setSize(Math.ceil(width*.52),Math.ceil(height*.52))
    }
    this.clock.value=t
    this.sun.value.set(.114,.08+.116*ease(121,144,t),-1).normalize()
    align(this.camera,v,pose)
    if(!this.shadeReady){
      this.sky.visible=false
      this.world.overrideMaterial=this.shade
      r.setRenderTarget(this.sundial)
      r.render(this.world,this.camera)
      this.world.overrideMaterial=null
      this.sky.visible=true
      this.shadeReady=true
    }
    // Reflection first. The piers, islands and their lights keep the
    // same geographic coordinates as the film camera dives and banks.
    this.returned.value=null;this.inverted.value=1
    this.solid.scale.y=-1
    r.setRenderTarget(this.mirror)
    r.render(this.world,this.camera)
    this.solid.scale.y=1
    this.inverted.value=0;this.returned.value=this.mirror.texture
    r.setRenderTarget(null)
    r.render(this.world,this.camera)
    if(this.bad)return false
    c.drawImage(this.canvas,0,0,w,h)
    return true
  }
  dispose(){
    for(const m of [this.solid,this.sky]){m.geometry.dispose();m.material.dispose()}
    for(const t of this.textures)t.dispose()
    this.shade.dispose();this.sundial.dispose()
    this.mirror.dispose()
    this.renderer.setSize(1,1,false)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

export class Crossing{
  private city?:Airborne
  private plates?:HTMLCanvasElement
  private construction?:Generator<Step|void>
  private warmed=false
  private art:Art
  constructor(art:Art){this.art=art}
  private *build(inSteps:boolean){
    this.plates=numerals()
    const canvas=document.createElement('canvas')
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true})
    if(!gl)return
    try{
      const geometry=inSteps ? (yield* bridgeSections()) : bridgeGeometry()
      this.city=new Airborne(this.art,gl,canvas,this.plates,geometry)
      if(!inSteps)this.city.compile()
      yield* this.city.upload()
      if(inSteps){yield 'work';yield* this.city.warm()}
    }catch(e){
      this.city?.dispose()
      this.city=undefined
      console.warn('Using the canvas crossing',e)
    }
  }
  // The offline cut has a blackout for setup. On the web the paintings
  // arrive during the particle sequence. Give playback the frame back
  // between spans or texture uploads. A seek drains the remaining work.
  private init(inSteps=false){
    if(!this.plates)this.construction=this.build(inSteps)
    if(!this.construction)return
    const until=inSteps?performance.now()+4:Infinity
    for(let step=this.construction.next();!step.done;step=this.construction.next()){
      // What the card is given costs nothing here and holds up the page later:
      // one piece a frame, whatever the clock says.
      if(inSteps&&(step.value||performance.now()>=until))return
      // Only the shaders are left. A frame that is due now waits for them itself.
      if(step.value==='wait')break
    }
    this.construction=undefined
  }
  prepare(inSteps=false){
    if(this.warmed)return
    if(!this.plates||this.construction){this.init(inSteps);return}
    if(this.city){
      const c=sheet(288,162),v=view(288,162)
      this.city.render(c,v,108,flyby(108,v))
    }
    this.warmed=true
  }
  draw(c:C,v:View,t:number,g:Flight){
    this.init()
    if(!this.city?.render(c,v,t,g))paperCity(c,v,t,g,this.art,this.plates!)
  }
  dispose(){
    this.city?.dispose()
    this.construction=undefined
    this.plates=undefined;this.city=undefined;this.warmed=false
  }
}
