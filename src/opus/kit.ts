import {BufferAttribute,BufferGeometry,Vector3} from 'three'

export type V3=[number,number,number]
export type V2=[number,number]
const vec=(p:V3)=>new Vector3(...p)
export const rgb=(hex:number):V3=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255]

// One kind of paper: the sheet, the ink written on it, and how much light
// it gives off by itself.
export type Stock={paper:number,ink:number,glow?:number,tag?:number}
export const stock=(paper:number,ink:number,glow=0,tag=0):Stock=>({paper,ink,glow,tag})

// Every surface is a flat piece of paper. 'rim' holds the distance to each
// cut edge. It is linear across a sheet, so the edges stay crisp up close.
// 'place' measures the writing in real units across the sheet.
export class Sheets{
  private xyz:number[]=[]
  private normals:number[]=[]
  private paper:number[]=[]
  private ink:number[]=[]
  private place:number[]=[]
  private rim:number[]=[]
  origin:V2=[0,0]
  get count(){return this.xyz.length/3}
  // A convex sheet with three or four corners, counterclockwise from the
  // front. 'open' lists the edges that continue into another sheet.
  leaf(points:V3[],s:Stock,open:number[]=[],uv?:V2[]){
    const [a,b]=[vec(points[0]),vec(points[1])]
    const x=b.clone().sub(a).normalize()
    const n=x.clone().cross(vec(points[points.length-1]).sub(a)).normalize()
    if(!Number.isFinite(n.x)||n.lengthSq()<.5)n.copy(x.clone().cross(vec(points[2]).sub(a)).normalize())
    const y=n.clone().cross(x)
    const flat=points.map((p):V2=>{const d=vec(p).sub(a);return [d.dot(x),d.dot(y)]})
    const edges=points.map((_,i)=>{
      const p=flat[i],q=flat[(i+1)%flat.length]
      const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1
      return (v:V2)=>((q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]))/l
    })
    const c=rgb(s.paper),w=rgb(s.ink)
    const add=(i:number)=>{
      this.xyz.push(...points[i]);this.normals.push(n.x,n.y,n.z)
      this.paper.push(...c,s.glow||0);this.ink.push(...w,s.tag||0)
      const at=uv?uv[i]:flat[i]
      this.place.push(at[0]+this.origin[0],at[1]+this.origin[1])
      for(let k=0;k<4;k++)this.rim.push(edges[k]&&!open.includes(k)?edges[k](flat[i]):9)
    }
    for(let i=1;i<points.length-1;i++){add(0);add(i);add(i+1)}
  }
  // Both faces of a thin sheet, and the cut edge between them.
  board(points:V3[],depth:number,s:Stock,open:number[]=[],back=s){
    const n=vec(points[1]).sub(vec(points[0])).cross(vec(points[points.length-1]).sub(vec(points[0]))).normalize().multiplyScalar(depth)
    const rear=points.map((p):V3=>[p[0]-n.x,p[1]-n.y,p[2]-n.z])
    const count=points.length
    this.leaf(points,s,open)
    this.leaf([...rear].reverse(),back,open.map(i=>(2*count-2-i)%count))
    const cut=stock(0xfff4dc,0xfff4dc,s.glow)
    for(let i=0;i<count;i++){
      if(open.includes(i))continue
      const j=(i+1)%count
      this.leaf([rear[i],rear[j],points[j],points[i]],cut,[0,1,2,3])
    }
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,s:Stock,top=s){
    const [l,r,b,t,k,f]=[x-w/2,x+w/2,y,y+h,z-d/2,z+d/2]
    this.leaf([[l,b,f],[r,b,f],[r,t,f],[l,t,f]],s)
    this.leaf([[r,b,k],[l,b,k],[l,t,k],[r,t,k]],s)
    this.leaf([[r,b,f],[r,b,k],[r,t,k],[r,t,f]],s)
    this.leaf([[l,b,k],[l,b,f],[l,t,f],[l,t,k]],s)
    this.leaf([[l,t,f],[r,t,f],[r,t,k],[l,t,k]],top)
    this.leaf([[l,b,k],[r,b,k],[r,b,f],[l,b,f]],s)
  }
  // A folded paper tube. The writing runs around it without a seam at each fold.
  tube(a:V3,b:V3,r0:number,r1:number,sides:number,s:Stock,twist=0,caps=true,seams=true){
    const p=vec(a),q=vec(b),axis=q.clone().sub(p).normalize()
    const u=axis.clone().cross(Math.abs(axis.y)>.95?new Vector3(0,0,1):new Vector3(0,1,0)).normalize()
    const v=axis.clone().cross(u)
    const ring=(c:Vector3,r:number,i:number):V3=>{
      const k=twist+i/sides*Math.PI*2
      return c.clone().addScaledVector(u,r*Math.cos(k)).addScaledVector(v,r*Math.sin(k)).toArray() as V3
    }
    const long=p.distanceTo(q),wide=2*Math.PI*Math.max(r0,r1)/sides
    for(let i=0;i<sides;i++){
      const A=ring(p,r0,i),B=ring(p,r0,i+1),C=ring(q,r1,i+1),D=ring(q,r1,i)
      const at:V2[]=[[i*wide,0],[i*wide+wide,0],[i*wide+wide,long],[i*wide,long]]
      if(r1<.001)this.leaf([A,B,D],s,[],[at[0],at[1],[i*wide+wide/2,long]])
      else this.leaf([A,B,C,D],s,seams?[]:[0,1,2,3],at)
      if(caps&&r1>.001)this.leaf([D,C,q.toArray() as V3],s,[1,2])
      if(caps&&r0>.001)this.leaf([B,A,p.toArray() as V3],s,[1,2])
    }
  }
  geometry(){
    const g=new BufferGeometry()
    const add=(name:string,list:number[],n:number)=>g.setAttribute(name,new BufferAttribute(new Float32Array(list),n))
    add('position',this.xyz,3);add('normal',this.normals,3);add('paper',this.paper,4)
    add('ink',this.ink,4);add('place',this.place,2);add('rim',this.rim,4)
    g.computeBoundingSphere()
    return g
  }
}

// A sheet cut to a rectangle with openings. The remaining pieces join
// without a crease, and only real cuts catch the light.
export function pierced(out:Sheets,w:number,h:number,holes:[number,number,number,number][],s:Stock,z=0,depth=.05,floor=0){
  const xs=[...new Set([-w/2,w/2,...holes.flatMap(o=>[o[0],o[0]+o[2]])])].sort((a,b)=>a-b)
  const ys=[...new Set([floor,h,...holes.flatMap(o=>[o[1],o[1]+o[3]])])].sort((a,b)=>a-b)
  const cut=(x:number,y:number)=>x<-w/2||x>w/2||y<floor||y>h||holes.some(o=>x>o[0]&&x<o[0]+o[2]&&y>o[1]&&y<o[1]+o[3])
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const [l,r,b,t]=[xs[i],xs[i+1],ys[j],ys[j+1]],x=(l+r)/2,y=(b+t)/2
    if(cut(x,y))continue
    const open=[cut(x,b-.001)?-1:0,cut(r+.001,y)?-1:1,cut(x,t+.001)?-1:2,cut(l-.001,y)?-1:3].filter(n=>n>=0)
    const keep=out.origin
    out.origin=[l+w/2+keep[0],b+keep[1]]
    out.board([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],depth,s,open)
    out.origin=keep
  }
}
