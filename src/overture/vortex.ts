import * as T from 'three'
import { camera, district, lights, smooth, type Block } from './vortex-city.ts'
import { buildingFragment, buildingVertex, roofMatte, skyFragment, skyVertex } from './vortex-ink.ts'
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
  g.instanceCount=lights
  return g
}

function filaments(city:Block){
  const g=new T.InstancedBufferGeometry()
  const segment:number[]=[],index:number[]=[],seed:number[]=[],brush:number[]=[]
  const n=146
  for(let i=0;i<=n;i++){
    const b=i*2,p=i*6.28/n
    segment.push(p,-1,0,p,1,0)
    if(i<n)index.push(b,b+1,b+2,b+1,b+3,b+2)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(segment,3))
  g.setIndex(index)
  const count=145
  for(let i=0;i<count;i++){
    const a=city.variety.slice(i*4,i*4+4)
    seed.push(...a)
    if(i<11)brush.push(8+8*a[1],.085+.078*a[0])
    else if(i<45)brush.push(.76+a[2]*1.27,.059+.22*a[3])
    else brush.push(.173+.27*a[3],.11+.41*a[0])
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  g.setAttribute('brush',new T.InstancedBufferAttribute(new Float32Array(brush),2))
  g.instanceCount=count
  return g
}

class Film {
  private renderer:T.WebGLRenderer
  private scene=new T.Scene()
  private projection=new T.Camera()
  private skyline:T.Texture
  private mask=new T.DataTexture(roofMatte(),2048,1,T.RedFormat)
  private city:T.Mesh
  private fibers:T.Mesh
  private w=1
  private h=1
  private u={
    time:{value:21},lens:{value:.9},width:{value:1},aspect:{value:1},
    view:{value:new T.Vector4()},eye:{value:new T.Vector3()},
    plate:{value:new T.Vector4()},curl:{value:new T.Vector4()},
    town:{value:null as T.Texture|null},matte:{value:this.mask}
  }

  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,skyline:HTMLImageElement,geometry:Block) {
    this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
    this.skyline=new T.Texture(skyline)
    this.skyline.needsUpdate=true
    this.u.town.value=this.skyline
    this.mask.minFilter=this.mask.magFilter=T.LinearFilter
    this.mask.needsUpdate=true
    const add=(g:T.BufferGeometry,vertexShader:string,fragmentShader:string,order:number)=>{
      const light=order>1
      const m=new T.ShaderMaterial({uniforms:this.u,vertexShader,fragmentShader,depthWrite:order===1,depthTest:order!==0,
        side:T.DoubleSide,transparent:light,blending:light?T.AdditiveBlending:T.NoBlending})
      m.forceSinglePass=true
      const mesh=new T.Mesh(g,m)
      mesh.renderOrder=order
      mesh.frustumCulled=false
      this.scene.add(mesh)
      return mesh
    }
    add(new T.PlaneGeometry(2,2),skyVertex,skyFragment,0)
    this.city=add(buildings(geometry),buildingVertex,buildingFragment,1)
    this.fibers=add(filaments(geometry),threadVertex,threadFragment,2)
    add(windows(geometry),paneVertex,paneFragment,3)
  }
  resize(w:number,h:number){
    this.w=w;this.h=h
    this.renderer.setSize(w,h,false)
  }
  draw(t:number){
    const a=this.w/this.h, cam=camera(t,a),u=this.u
    const mobile=1-smooth(.68,1.36,a)
    const settle=smooth(23.5,29.2,t)
    const parallax=smooth(29.2,36,t)
    u.time.value=t; u.width.value=this.w; u.aspect.value=a
    u.view.value.set(cam.sy,cam.cy,cam.st,cam.ct)
    u.eye.value.set(cam.x,cam.y,cam.z)
    u.lens.value=cam.lens
    const scale=.88+.12*settle-.036*parallax
    const y=.358+.196*settle+.084*mobile
    u.plate.value.set(.454+.044*settle-.012*parallax,y,Math.min(1,Math.max(.46,a*.5625))*scale,Math.min(1.27,1.778/a)*scale)
    const sx=1+.303*mobile
    const sy=Math.min(1.9,Math.max(1.56,a*sx))
    u.curl.value.set(.649-.11*mobile,.356+.162*mobile,sx,sy)
    this.city.visible=t<28.61
    this.fibers.visible=t>=26.42
    this.renderer.render(this.scene,this.projection)
  }
  dispose(){
    for(const c of this.scene.children){
      const mesh=c as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.skyline.dispose()
    this.mask.dispose()
    this.renderer.dispose()
  }
}

export class Vortex {
  private geometry=district()
  private film?:Film
  private context?:CanvasRenderingContext2D
  constructor(private canvas:HTMLCanvasElement,private skyline:HTMLImageElement){
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
    if(gl)this.film=new Film(canvas,gl,skyline,this.geometry)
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
    if(reduced)t=t<23.7?21.45:t<25.7?24.41:t<28.6?26.62:t<31.55?30.13:34.1
    if(this.film)this.film.draw(t)
    else if(this.context)drawFlat(this.context,this.geometry,this.skyline,t)
  }
  dispose(){this.film?.dispose()}
}