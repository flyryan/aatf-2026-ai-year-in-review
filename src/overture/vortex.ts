import * as T from 'three'
import { camera, district, lights, framing, type Block } from './vortex-city.ts'
import { buildingFragment, buildingVertex, skyFragment, skyVertex } from './vortex-ink.ts'
import { paneFragment, paneVertex, threadFragment, threadVertex } from './vortex-current.ts'
import { drawFlat } from './vortex-flat.ts'

function buildings(city:Block) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(city.vert,3))
  g.setAttribute('wall',new T.Float32BufferAttribute(city.wall,4))
  g.setAttribute('detail',new T.Float32BufferAttribute(city.trim,2))
  g.setIndex(city.index)
  return g
}

function windows(city:Block){
  const g=new T.InstancedBufferGeometry()
  const e=3.16
  g.setAttribute('position',new T.Float32BufferAttribute([-e,-e,0,e,-e,0,-e,e,0,e,e,0],3))
  g.setIndex([0,1,2,2,1,3])
  for(const attrib of ['home','flight','variety'] as const)
    g.setAttribute(attrib,new T.InstancedBufferAttribute(new Float32Array(city[attrib]),4))
  g.setAttribute('paths',new T.InstancedBufferAttribute(new Float32Array(city.paths),3))
  g.instanceCount=lights
  return g
}

function filaments(city:Block){
  const g=new T.InstancedBufferGeometry()
  const segment:number[]=[],index:number[]=[],seed:number[]=[],brush:number[]=[]
  const n=112
  for(let i=0;i<=n;i++){
    const b=i*2,p=i/n
    segment.push(p,-1,0,p,1,0)
    if(i<n)index.push(b,b+1,b+2,b+1,b+3,b+2)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(segment,3))
  g.setIndex(index)
  const count=129
  for(let i=0;i<count;i++){
    const [a,b,d,e]=city.variety.slice(i*4,i*4+4)
    seed.push((i*.61803398875)%1,b,d,(e*.95+(i%2))*.5)
    // Overlap staggered, tapered lengths. Avoid the silhouette of a slinky.
    const low=i<41 ? a*.16 : i<82 ? a*.53+.085 : .418+.28*d
    const high=i<41 ? .238+.284*b : i<82 ? .68+.29*d : .84+.16*a
    const pen=i%3===0?.0042+.005*b:i%3===1?.00165+.0018*a:.00045+.00074*d
    brush.push(pen,i%3===2?.55:.97,low,high)
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  g.setAttribute('brush',new T.InstancedBufferAttribute(new Float32Array(brush),4))
  g.instanceCount=count
  return g
}

// Optional motion study. The published opening keeps its own renderer.
export interface WindowStudy {
  uniforms:Record<string,T.IUniform>
  panes:string
  trails:{geometry:T.InstancedBufferGeometry,vertex:string,fragment:string}
  dispose():void
}
export type StudyFactory=(city:Block)=>WindowStudy

class Film {
  private renderer:T.WebGLRenderer
  private scene=new T.Scene()
  private projection=new T.Camera()
  private skyline:T.Texture
  private city:T.Mesh
  private fibers:T.Mesh
  private w=1
  private h=1
  private u={
    time:{value:21},lens:{value:.9},width:{value:1},aspect:{value:1},
    view:{value:new T.Vector4()},eye:{value:new T.Vector3()},
    plate:{value:new T.Vector4()},curl:{value:new T.Vector4()},
    town:{value:null as T.Texture|null}
  }

  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,skyline:HTMLImageElement,geometry:Block,private study?:WindowStudy) {
    this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
    this.skyline=new T.Texture(skyline)
    this.skyline.needsUpdate=true
    this.u.town.value=this.skyline
    if(study)Object.assign(this.u,study.uniforms)
    const add=(g:T.BufferGeometry,vertexShader:string,fragmentShader:string,order:number)=>{
      const light=order>1
      const m=new T.ShaderMaterial({uniforms:this.u,vertexShader,fragmentShader,depthWrite:order===1,depthTest:order!==0,
        side:T.DoubleSide,transparent:order>1,blending:light?T.AdditiveBlending:T.NoBlending})
      m.forceSinglePass=true
      const mesh=new T.Mesh(g,m)
      mesh.renderOrder=order
      mesh.frustumCulled=false
      this.scene.add(mesh)
      return mesh
    }
    add(new T.PlaneGeometry(2,2),skyVertex,skyFragment,0)
    this.city=add(buildings(geometry),buildingVertex,buildingFragment,1)
    const trails=study?.trails
    this.fibers=trails?add(trails.geometry,trails.vertex,trails.fragment,2):
      add(filaments(geometry),threadVertex,threadFragment,2)
    add(windows(geometry),study?.panes??paneVertex,paneFragment,3)
  }
  resize(w:number,h:number){
    this.w=w;this.h=h
    this.renderer.setSize(w,h,false)
  }
  draw(t:number){
    const a=this.w/this.h, cam=camera(t,a),u=this.u
    const f=framing(t,a)
    u.time.value=t; u.width.value=this.w; u.aspect.value=a
    u.view.value.set(cam.sy,cam.cy,cam.st,cam.ct)
    u.eye.value.set(cam.x,cam.y,cam.z)
    u.lens.value=cam.lens
    u.plate.value.set(f.center,f.horizon,f.cropX,f.cropY)
    u.curl.value.set(f.x,f.y,f.sx,f.sy)
    this.fibers.visible=t>=27.14
    this.renderer.render(this.scene,this.projection)
  }
  dispose(){
    for(const c of this.scene.children){
      const mesh=c as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.study?.dispose()
    this.skyline.dispose()
    this.renderer.dispose()
  }
}

export class Vortex {
  private geometry=district()
  private film?:Film
  private context?:CanvasRenderingContext2D
  constructor(private canvas:HTMLCanvasElement,private skyline:HTMLImageElement,trial?:StudyFactory){
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
    if(gl)this.film=new Film(canvas,gl,skyline,this.geometry,trial?.(this.geometry))
    else this.context=canvas.getContext('2d',{alpha:false})!
  }
  resize(w:number,h:number){
    w=Math.max(1,Math.round(w))
    h=Math.max(1,Math.round(h))
    if(this.film)this.film.resize(w,h)
    else{this.canvas.width=w;this.canvas.height=h}
  }
  draw(t:number,reduced:boolean){
    // Reduced motion is a sequence of stills on the same cuts. No camera sweep.
    if(reduced)t=t<23.7?21.45:t<25.7?24.41:t<28.6?26.62:t<31.55?30.13:t<33.55?32.9:35.36
    if(this.film)this.film.draw(t)
    else if(this.context)drawFlat(this.context,this.geometry,this.skyline,t)
  }
  dispose(){this.film?.dispose()}
}
