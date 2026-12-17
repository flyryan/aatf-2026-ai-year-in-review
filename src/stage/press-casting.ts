import * as T from 'three'
import { rounded, type SetDesign } from './set.ts'

// The brass and enamel assemblies have many small, differently coloured parts.
// Bake their local transforms and pigments into one surface per moving part.
export class Casting {
  private positions:number[]=[]
  private normals:number[]=[]
  private pigments:number[]=[]
  private vertex=new T.Vector3()
  private axis=new T.Euler()
  private tint=new T.Color()
  private parts=new Map<string,T.BufferGeometry>()
  private piece(key:string,make:()=>T.BufferGeometry) {
    if(!this.parts.has(key))this.parts.set(key,make())
    return this.parts.get(key)!
  }
  private add(g:T.BufferGeometry,tint:number,x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),idx=g.index
    this.tint.set(tint)
    this.axis.set(rx,ry,rz)
    const q=new T.Quaternion().setFromEuler(this.axis)
    const a=this.vertex
    for(let i=0;i<(idx?.count??p.count);i++){
      const j=idx?idx.getX(i):i
      a.fromBufferAttribute(p,j).applyQuaternion(q)
      this.positions.push(a.x+x,a.y+y,a.z+z)
      a.fromBufferAttribute(n,j).applyQuaternion(q)
      this.normals.push(a.x,a.y,a.z)
      this.pigments.push(this.tint.r,this.tint.g,this.tint.b)
    }
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rz=0,ry=0,rx=0){
    this.add(this.piece('b'+[w,h,d,r],()=>rounded(w,h,d,r,r>.09?2:1)),c,x,y,z,rx,ry,rz)
  }
  pin(c:number,x:number,y:number,z:number,r:number,d:number,ry=0,rx=0) {
    const shape=this.piece('p'+[r,d],()=>new T.CylinderGeometry(r,r,d,r>.15?48:14).rotateX(Math.PI*.5))
    this.add(shape,c,x,y,z,rx,ry,0)
  }
  ring(c:number,x:number,y:number,z:number,r:number,gauge:number) {
    this.add(this.piece('r'+[r,gauge],()=>new T.TorusGeometry(r,gauge,8,48)),c,x,y,z,0,0,0)
  }
  rivet(x:number,y:number,z:number,r=.041){
    this.pin(0x061126,x,y,z,r*1.22,.022)
    this.pin(0xffbe54,x,y,z+.016,r,.02)
    this.box(0x703d22,x,y,z+.027,r*1.45,r*.31,.008,0,1.6*x+3*y)
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.pigments,3))
    this.parts.forEach(p=>p.dispose())
    this.parts.clear()
    this.positions=[];this.normals=[];this.pigments=[]
    return g
  }
}

export const lacquer=()=>new T.MeshPhongMaterial({vertexColors:true,specular:0x404559,shininess:52})

export function printSurface(set:SetDesign,w:number,h:number) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')!
  const map=set.tex(canvas)
  return {c,map,face:new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide})}
}

// Glass face with half-tone scan lines and a reflected streak along the bevel.
export function dial(set:SetDesign,w:number,h:number){
  const {c,map,face}=printSurface(set,w,h)
  const shade=c.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#070e20');shade.addColorStop(.24,'#162a41')
  shade.addColorStop(.74,'#0b1930');shade.addColorStop(1,'#224160')
  let previous=''
  return {face,write(text:string,colour:string){
    if(previous===text+colour)return
    previous=text+colour
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    c.fillStyle='#ffffff0c'
    for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1)
    c.fillStyle='#c9feff12'
    c.beginPath();c.moveTo(0,7);c.lineTo(w*.52,7);c.lineTo(w*.36,h);c.lineTo(0,h);c.fill()
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=colour
    c.font='800 '+h*.85+'px Cond, sans-serif'
    c.shadowColor=colour;c.shadowBlur=h*.055
    c.fillText(text,w/2,h*.535,w*.91)
    c.shadowBlur=0;map.needsUpdate=true
  }}
}

// Depth-tested billboards for bloom without an extra render pass.
export function halo(set:SetDesign) {
  const {c,map}=printSurface(set,64,64)
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffff');g.addColorStop(.18,'#ffffff8d')
  g.addColorStop(.52,'#ffffff29');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  return new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
}
