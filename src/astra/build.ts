import {BufferAttribute,BufferGeometry,Vector3} from 'three'
import type {Pt} from './route.ts'

export type Surface=number|readonly [color:number,finish:number,tag?:number]
export const metal=(color:number):Surface=>[color,1]
export const snow:Surface=[0xb9caef,2]
export const windowBay=(atlas:number,block=0):Surface=>[0xffffff,3,atlas+4*block]
export const inlay=(atlas:number):Surface=>[0xffffff,7,atlas]
export const pathSnow:Surface=[0xb9caef,8]
export const fir:Surface=[0x204f5b,9]
export const light=(color:number,t=-60):Surface=>[color,4,t]
export const chime=(color:number,t:number):Surface=>[color,5,t]
export const masonry=(color:number):Surface=>[color,6]
export const copper=metal(0xbd7740),gold=metal(0xe6b266),champagne=metal(0xffdb96)
export const iron=metal(0x334760),blue=metal(0x316879),slate=0x253658,black=0x16182a
export const lamp=light(0xffdb8a)
const TAU=Math.PI*2
const vec=(p:Pt)=>new Vector3(...p)
const normal=(a:Pt,b:Pt,c:Pt):Pt=>vec(b).sub(vec(a)).cross(vec(c).sub(vec(a))).normalize().toArray()

// A packed draw for each moving assembly. Pigment is in the same colour
// space as the painted backplates. 'Detail' carries the surface coordinates
// and a separate atlas index or time of impact where applicable.
export class Build{
  xyz:number[]=[]
  normals:number[]=[]
  pigment:number[]=[]
  details:number[]=[]
  indices:number[]=[]
  vertex(p:Pt,n:Pt,s:Surface,u=0,v=0){
    const i=this.xyz.length/3
    this.xyz.push(...p);this.normals.push(...n)
    const c=typeof s==='number'?s:s[0]
    this.pigment.push(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,typeof s==='number'?0:s[1])
    this.details.push(u,v,typeof s==='number'?0:(s[2]??0))
    return i
  }
  geometry(){
    const g=new BufferGeometry()
    const add=(k:string,arr:number[],n=3)=>g.setAttribute(k,new BufferAttribute(new Float32Array(arr),n))
    add('position',this.xyz);add('normal',this.normals)
    add('pigment',this.pigment,4);add('detail',this.details)
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    return g
  }
  tri(a:Pt,b:Pt,c:Pt,s:Surface){
    const n=normal(a,b,c)
    this.indices.push(this.vertex(a,n,s),this.vertex(b,n,s),this.vertex(c,n,s))
  }
  // Clockwise in texture space. First point at lower left, then lower right.
  face(a:Pt,b:Pt,c:Pt,d:Pt,s:Surface,u=1,v=1){
    const n=normal(a,b,c),i=this.vertex(a,n,s,0,v)
    this.vertex(b,n,s,u,v);this.vertex(c,n,s,u,0);this.vertex(d,n,s,0,0)
    this.indices.push(i,i+1,i+2,i+2,i+3,i)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,s:Surface,cap?:Surface){
    this.taper(x,y-h/2,z,w,d,y+h/2,w,d,s,cap)
  }
  taper(x:number,y:number,z:number,w:number,d:number,top:number,w2:number,d2:number,s:Surface,cap=s,u=1,v=1){
    const a:Pt=[x-w/2,y,z+d/2],b:Pt=[x+w/2,y,z+d/2],c:Pt=[x+w/2,y,z-d/2],e:Pt=[x-w/2,y,z-d/2]
    const A:Pt=[x-w2/2,top,z+d2/2],B:Pt=[x+w2/2,top,z+d2/2],C:Pt=[x+w2/2,top,z-d2/2],E:Pt=[x-w2/2,top,z-d2/2]
    this.face(a,b,B,A,s,u,v);this.face(b,c,C,B,s,u,v)
    this.face(c,e,E,C,s,u,v);this.face(e,a,A,E,s,u,v)
    this.face(A,B,C,E,cap);this.face(a,e,c,b,s)
  }
  // A rectangular strap with width perpendicular to 'up' and its long axis.
  beam(a:Pt,b:Pt,width:number,depth:number,s:Surface,up:Pt=[0,1,0]){
    const n=vec(b).sub(vec(a)).normalize()
    const side=n.clone().cross(vec(up))
    if(side.lengthSq()<1e-10)side.crossVectors(n,new Vector3(0,0,1))
    side.normalize()
    const v=side.clone().cross(n)
    const at=(p:Pt,i:number,j:number):Pt=>vec(p).addScaledVector(side,i*width/2).addScaledVector(v,j*depth/2).toArray()
    const A=at(a,-1,-1),B=at(b,-1,-1),C=at(b,1,-1),D=at(a,1,-1)
    const E=at(a,-1,1),F=at(b,-1,1),G=at(b,1,1),H=at(a,1,1)
    this.face(A,B,C,D,s);this.face(H,G,F,E,s);this.face(E,F,B,A,s)
    this.face(B,F,G,C,s);this.face(C,G,H,D,s);this.face(D,H,E,A,s)
  }
  // Cones, fluting, rods and tyres use the same axis convention.
  rod(a:Pt,b:Pt,r0:number,s:Surface,N=8,r1=r0,ends=true){
    const dir=vec(b).sub(vec(a)),length=dir.length()
    if(length<1e-6)return
    dir.normalize()
    const n=dir.clone().cross(new Vector3(0,Math.abs(dir.y)>.98?0:1,Math.abs(dir.y)>.98?1:0)).normalize()
    const m=dir.clone().cross(n),slope=(r0-r1)/length
    const base=this.xyz.length/3
    const bottom:Pt[]=[],top:Pt[]=[]
    for(let i=0;i<N;i++){
      const theta=i*TAU/N
      const radial=n.clone().multiplyScalar(Math.cos(theta)).addScaledVector(m,Math.sin(theta))
      const norm=radial.clone().addScaledVector(dir,slope).normalize().toArray() as Pt
      const u=vec(a).addScaledVector(radial,r0).toArray() as Pt
      const v=vec(b).addScaledVector(radial,r1).toArray() as Pt
      this.vertex(u,norm,s);this.vertex(v,norm,s)
      if(ends){bottom.push(u);top.push(v)}
      const j=base+2*i,k=base+2*((i+1)%N)
      this.indices.push(j,k,k+1,k+1,j+1,j)
    }
    if(!ends)return
    const p=this.xyz.length/3
    const hi=dir.toArray() as Pt,lo=dir.negate().toArray() as Pt
    for(let i=0;i<N;i++){this.vertex(bottom[i],lo,s);this.vertex(top[i],hi,s)}
    for(let i=1;i<N-1;i++){
      const j=p+i*2
      this.indices.push(p,j+2,j,p+1,j+1,j+3)
    }
  }
  wire(line:Pt[],r:number,s:Surface,N=6){
    for(let i=1;i<line.length;i++)this.rod(line[i-1],line[i],r,s,N,r,false)
  }
  bead(x:number,y:number,z:number,rx:number,ry:number,rz:number,s:Surface,N=12,H=8){
    const start=this.xyz.length/3
    for(let j=0;j<=H;j++){
      const phi=Math.PI*(j/H-.5),v=Math.sin(phi),k=Math.cos(phi)
      for(let i=0;i<N;i++){
        const a=TAU*i/N,u=k*Math.cos(a),w=k*Math.sin(a)
        const norm=new Vector3(u/rx,v/ry,w/rz).normalize().toArray() as Pt
        this.vertex([x+rx*u,y+ry*v,z+rz*w],norm,s,i/N,j/H)
        if(j>0){
          const p=start+(j-1)*N+i,q=start+(j-1)*N+(i+1)%N
          if(j>1)this.indices.push(p,p+N,q)
          if(j<H)this.indices.push(q,p+N,q+N)
        }
      }
    }
  }
}
