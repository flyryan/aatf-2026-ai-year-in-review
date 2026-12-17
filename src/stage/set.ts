import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { image, ready, type Frame } from './frame.ts'
import { TAU } from './math.ts'

export type Update = (f: Frame)=>void
export type Designer = (set:SetDesign)=>Update
export type Paint = number | string | T.Material
export const {PI,sin,cos}=Math
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const rotY=(x:number)=>new T.Quaternion().setFromAxisAngle(v(0,1),x)
export const scratch=new T.Object3D()
export const porcelain=0xfcebd1, ink=0x142741, graphite=0x2f4460, enamel=0xe73b38, gold=0xffbd2c, sky=0x61dbff
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const o=new T.Group()
  parent.add(o);o.position.set(x,y,z)
  return o
}
export function inst(a:T.InstancedMesh,i:number,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
  scratch.position.set(x,y,z);scratch.rotation.set(rx,ry,rz)
  scratch.scale.set(sx,sy,sz);scratch.updateMatrix()
  a.setMatrixAt(i,scratch.matrix)
}
export function polar(i:number,n:number,r:number,off=0){
 const a=TAU*i/n+off
 return {x:r*cos(a),y:r*sin(a),a}
}
export function rounded(w:number,h:number,d:number,r=.06,detail=2){
 return r?new RoundedBoxGeometry(w,h,d,detail,r):new T.BoxGeometry(w,h,d)
}
export class SetDesign {
  stage=new T.Scene()
  root=group(this.stage)
  materials=new Map<string,T.Material>()
  shapes=new Map<string,T.BufferGeometry>()
  textures=new Set<T.Texture>()
  key=new T.DirectionalLight(0xffefd7,2.35)
  edge=new T.DirectionalLight(0x77ecff,3.2)
  fill=new T.HemisphereLight(0xeef6ff,0x9493b8,1.52)
  bounce=new T.DirectionalLight(0xffb870,1.2)
  constructor(public camera:T.PerspectiveCamera){
    this.key.position.set(-4,8,6);this.edge.position.set(3,3,-4)
    this.bounce.position.set(5,-2,1)
    this.stage.add(this.fill,this.key,this.edge,this.bounce)
  }
  lit(c:Paint,gloss=32){
    if(c instanceof T.Material)return c
    const id=c+'-'+gloss
    if(!this.materials.has(id))this.materials.set(id,new T.MeshPhongMaterial({color:c,shininess:gloss,specular:gloss>60?0x9ba6b8:0x435164}))
    return this.materials.get(id)!
  }
  flat(c:string|number,alpha=1){
    const id='flat'+c+'/'+alpha
    if(!this.materials.has(id))this.materials.set(id,new T.MeshBasicMaterial({color:c,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:T.DoubleSide}))
    return this.materials.get(id)!
  }
  tex(img:HTMLImageElement|HTMLCanvasElement){
    const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace
    if(img instanceof HTMLCanvasElement||ready(img))t.needsUpdate=true
    else img.addEventListener('load',()=>t.needsUpdate=true,{once:true})
    this.textures.add(t);return t
  }
  picture(name:string){return new T.MeshBasicMaterial({map:this.tex(image(name)),side:T.DoubleSide})}
  label(text:string,color:string,bg:string,width=512,height=128,font='Display',scale=.78){
    const surface=document.createElement('canvas')
    surface.width=width;surface.height=height
    const pen=surface.getContext('2d')!
    pen.fillStyle=bg;pen.fillRect(0,0,width,height)
    pen.fillStyle=color;pen.textAlign='center';pen.textBaseline='middle'
    pen.font=(font==='Display'?'':'bold ')+height*scale+'px '+font+', sans-serif'
    pen.fillText(text,width/2,height*.55,width*.95)
    return new T.MeshBasicMaterial({map:this.tex(surface)})
  }
  shape(key:string,make:()=>T.BufferGeometry){
    if(!this.shapes.has(key))this.shapes.set(key,make())
    return this.shapes.get(key)!
  }
  obj(p:T.Object3D,shape:T.BufferGeometry,paint:Paint,x=0,y=0,z=0) {
    const a=new T.Mesh(shape,this.lit(paint))
    a.position.set(x,y,z);p.add(a)
    return a
  }
  batch(p:T.Object3D,geo:T.BufferGeometry,paint:Paint,n:number){
    const a=new T.InstancedMesh(geo,this.lit(paint),n)
    a.frustumCulled=false;p.add(a)
    return a
  }
  box(p:T.Object3D,w:number,h:number,d:number,paint:Paint,x=0,y=0,z=0,r=.05){
    const geo=this.shape('b'+[w,h,d,r],()=>rounded(w,h,d,r))
    return this.obj(p,geo,paint,x,y,z)
  }
  plane(p:T.Object3D,w:number,h:number,mat:Paint,x=0,y=0,z=0){
    const geo=this.shape('p'+[w,h],()=>new T.PlaneGeometry(w,h))
    return this.obj(p,geo,mat,x,y,z)
  }
  // Cylinders default to the optical axis.
  puck(p:T.Object3D,r:number,d:number,paint:Paint,x=0,y=0,z=0,n=56){
    const geo=this.shape('c'+[r,d,n],()=>new T.CylinderGeometry(r,r,d,n).rotateX(PI/2))
    return this.obj(p,geo,paint,x,y,z)
  }
  orb(p:T.Object3D,r:number,paint:Paint,x=0,y=0,z=0) {
    return this.obj(p,this.shape('s'+r,()=>new T.SphereGeometry(r,24,16)),paint,x,y,z)
  }
  hoop(p:T.Object3D,r:number,thick:number,paint:Paint,x=0,y=0,z=0){
    return this.obj(p,this.shape('t'+[r,thick],()=>new T.TorusGeometry(r,thick,10,72)),paint,x,y,z)
  }
  link(p:T.Object3D,a:T.Vector3,b:T.Vector3,thickness:number,paint:Paint){
    const geo=this.shape('rod',()=>new T.CylinderGeometry(1,1,1,10))
    const rod=this.obj(p,geo,paint)
    rod.position.copy(a).lerp(b,.5);rod.scale.set(thickness,a.distanceTo(b),thickness)
    rod.quaternion.setFromUnitVectors(v(0,1),b.clone().sub(a).normalize())
    return rod
  }
  dispose(){
    const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>()
    this.stage.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)obj.dispose()
      if(obj instanceof T.Mesh||obj instanceof T.Line||obj instanceof T.Points){
        geos.add(obj.geometry)
        for(const m of [obj.material].flat())mats.add(m)
      }
    })
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())
    this.textures.forEach(t=>t.dispose())
    this.stage.clear()
  }
}
