import * as T from 'three'
import {type C,type as text,TAU,tint,sheet,oval,ease} from '../overture/paint.ts'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {inStrips} from '../overture/strips.ts'
import {again,emptied,graphics} from '../overture/kept.ts'
import {type View,view,line,vignette} from './light.ts'
import {type Art} from './art.ts'
import {type Flight,flyby,tiles} from './causeway.ts'
import {bridgeGeometry,bridgeSections} from './viaduct.ts'
import {shadowVertex,shadowFragment,landscapeVertex,landscape,heavensVertex,heavens} from './dawnlight.ts'
import {paperCity} from './paperCity.ts'
import {bank,clouds,misty,gathering} from './mist.ts'
import {lay} from '../overture/near.ts'
import {Weather} from './weather.ts'
import {Shutter,low} from './shutter.ts'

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
  private weather:Weather
  private shutter:Shutter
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
    const textures=this.textures=[page(a.alba),page(a.sidereal),page(a.travertine,true),page(a.olympus),page(a.keys),page(labels),page(a.grove),page(a.parterre),page(a.highcloud)]
    // Colour and transparency stay together where a cloud ends, so no dark rim.
    textures[8].premultiplyAlpha=true
    const common={t:this.clock,mirrored:this.inverted,solar:this.sun,penumbra:{value:this.sundial.depthTexture}}
    const skins={islands:{value:textures[4]},trees:{value:textures[6]},rock:{value:textures[7]}}
    this.weather=new Weather(textures[8],this.camera,this.clock,skins)
    this.shutter=new Shutter(this.weather.depths.depthTexture!)
    this.shade=new T.ShaderMaterial({
      uniforms:skins,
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
  compile(){
    this.renderer.compile(this.world,this.camera)
    this.renderer.compile(this.weather.scene,this.camera)
    this.renderer.compile(this.shutter.scene,this.camera)
  }
  *upload(left:number):Generator<Step>{
    yield 'work'
    yield* inStrips(this.renderer,this.textures,left)
  }
  // The city, its reflection, its shadow, its depth, the clouds in it and the
  // open shutter each have shaders of their own.
  *warm():Generator<Step>{
    const shadow=new T.Scene(),contour=new T.Scene()
    shadow.add(new T.Mesh(this.solid.geometry,this.shade))
    contour.add(new T.Mesh(this.solid.geometry,this.weather.contour))
    const views=[[this.world,this.camera],[this.world,this.camera,this.mirror],[shadow,this.camera,this.sundial],
      [contour,this.camera,this.weather.depths],[this.weather.scene,this.camera],[this.shutter.scene,this.camera]] as const
    yield* compile(this.renderer,views)
    yield* proof(this.renderer,views)
  }
  fits({w,h,q}:View){return this.canvas.width===Math.round(w*q)&&this.canvas.height===Math.round(h*q)}
  private fit(width:number,height:number){
    if(this.canvas.width!==width||this.canvas.height!==height)this.renderer.setSize(width,height,false)
  }
  private fitLayers(width:number,height:number){
    const w=Math.ceil(width*.52),h=Math.ceil(height*.52)
    if(this.mirror.width===w&&this.mirror.height===h)return
    this.mirror.setSize(w,h)
    this.shutter.resize(this.renderer,width,height)
  }
  // The canvas, then the layers, as large as the film. The card only makes room for one when
  // something is painted on it. In the end the whole city, of which a dot is kept.
  *widen(v:View,t:number,pose:Flight):Generator<void>{
    const r=this.renderer,width=Math.round(v.w*v.q),height=Math.round(v.h*v.q)
    if(this.bad||r.getContext().isContextLost())return
    this.fit(width,height);r.setRenderTarget(null);r.clear();yield
    this.fitLayers(width,height);r.setRenderTarget(this.mirror);r.clear();r.setRenderTarget(null);yield
    this.render(sheet(1,1),v,t,pose)
  }
  render(c:C,v:View,t:number,pose:Flight,still=false){
    const {q,w,h}=v
    const width=Math.round(w*q),height=Math.round(h*q)
    const r=this.renderer
    if(this.bad||r.getContext().isContextLost())return false
    this.fit(width,height);this.fitLayers(width,height)
    this.clock.value=t
    this.sun.value.set(.114,.08+.116*ease(121,144,t),-1).normalize()
    align(this.camera,v,pose)
    const outline=(material:T.Material,target:T.WebGLRenderTarget)=>{
      this.sky.visible=false
      this.world.overrideMaterial=material
      r.setRenderTarget(target)
      r.render(this.world,this.camera)
      this.world.overrideMaterial=null
      this.sky.visible=true
    }
    if(!this.shadeReady){
      outline(this.shade,this.sundial)
      this.shadeReady=true
    }
    const cloudy=t>=misty,fast=!still&&t>low[0]&&t<low[1]
    if(cloudy||fast){
      this.weather.frame(v,pose,width,height)
      outline(this.weather.contour,this.weather.depths)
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
    if(fast)this.shutter.draw(r,this.camera,v,t,align)
    if(cloudy){
      r.autoClear=false
      r.render(this.weather.scene,this.camera)
      r.autoClear=true
    }
    if(this.bad)return false
    c.drawImage(this.canvas,0,0,w,h)
    if(!cloudy)vignette(c,v,.41)
    return true
  }
  dispose(){
    for(const m of [this.solid,this.sky]){m.geometry.dispose();m.material.dispose()}
    for(const t of this.textures)t.dispose()
    this.shade.dispose();this.sundial.dispose()
    this.weather.dispose()
    this.shutter.dispose()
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
  // Seconds until the city is seen.
  private left=Infinity
  private widening?:Generator<void>
  private art:Art
  constructor(art:Art){this.art=art;emptied(me=>me.dispose(),this)}
  private *build(inSteps:boolean){
    this.plates=numerals()
    const canvas=document.createElement('canvas')
    const gl=graphics(canvas,{alpha:false,antialias:true,preserveDrawingBuffer:true})
    if(!gl){again(()=>this.dispose());return}
    const sky=inSteps?lay([this.art.highcloud as HTMLImageElement]):undefined,over=()=>void sky?.then(done=>done())
    try{
      const geometry=inSteps ? (yield* bridgeSections()) : bridgeGeometry()
      if(inSteps){
        for(const _ of gathering())yield 'work'
        // Three.js measures it at the first draw otherwise.
        geometry.computeBoundingSphere();yield 'work'
      }
      this.city=new Airborne(this.art,gl,canvas,this.plates,geometry)
      if(!inSteps)this.city.compile()
      // A jump stops at the first picture that isn't unpacked yet, and needs the clouds by then.
      for(const id of [0,1]){bank(this.art,id,true);if(inSteps)yield 'work'}
      over()
      yield* this.city.upload(this.left)
      if(inSteps)yield* this.city.warm()
    }catch(e){
      over()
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
      // Only shaders or pictures are left. A frame that is due now waits for them itself.
      if(step.value==='wait'){this.construction.return(undefined);break}
    }
    this.construction=undefined
  }
  prepare(inSteps=false,left=Infinity){
    this.left=left
    if(this.warmed)return
    if(!this.plates||this.construction){this.init(inSteps);return}
    if(this.city){
      const c=sheet(288,162),v=view(288,162)
      this.city.render(c,v,108,flyby(108,v))
    }
    this.warmed=true
  }
  // The city's first picture would come late if it had to make its canvas and layers as well. So
  // they are made while the rose window still covers everything, one a picture.
  widen(v:View,t:number){
    if(!this.city||this.construction||!this.widening&&this.city.fits(v))return
    this.widening??=this.city.widen(v,t,flyby(t,v))
    if(this.widening.next().done)this.widening=undefined
  }
  // With the lens on it and the clouds that are farther off than the birds.
  // In a still picture nothing moves, so nothing is spread.
  draw(c:C,v:View,t:number,g:Flight,still=false){
    this.init()
    if(this.city?.render(c,v,t,g,still))return
    paperCity(c,v,t,g,this.art,this.plates!)
    vignette(c,v,.41)
    clouds(c,v,t,g,this.art,false)
  }
  dispose(){
    this.city?.dispose()
    this.construction=undefined
    this.plates=this.city=this.widening=undefined;this.warmed=false
  }
}
