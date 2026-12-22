import {mix,ease,type Point} from './stage.ts'
import type {V} from './space.ts'

// Stock coordinates stay attached to the sheet through every crease.
// All three creases meet at its nose. Positive z faces the reader.
export const nose=300,edge=192
const angles=[Math.PI/4,Math.PI/8,.125]
export type Leaf={side:number,uv:Point[],active:boolean[]}
const all=[1,1,1,1]
function hinge([x,y,z]:V,a:number,b:number):V{
  const u=-Math.cos(a),v=Math.sin(a),c=Math.cos(b),s=Math.sin(b)
  const dx=x-nose
  const dot=u*dx+v*y
  return [nose+dx*c+v*z*s+u*dot*(1-c),y*c-u*z*s+v*dot*(1-c),z*c+(u*y-v*dx)*s]
}
export function point(f:Leaf,uv:Point,progress=all):V{
  let p:V=[uv[0],uv[1],0]
  for(let j=0;j<f.active.length;j++){
    if(f.active[j])p=hinge(p,angles[j]*f.side,progress[j]*f.side*(j===2?1.131:-Math.PI))
  }
  if(f.active.length===3)p=hinge(p,0,-1.39*f.side*progress[3])
  return p
}
function cut(f:Leaf,angle:number){
  const half=(hit:boolean)=>{
    const poly:Point[]=[]
    const height=(q:Point)=>{
      const [x,y]=point(f,q)
      const v=y*f.side-(nose-x)*Math.tan(angle)
      return Math.abs(v)<1e-6?0:hit?v:-v
    }
    for(let j=0;j<f.uv.length;j++){
      const a=f.uv[j],b=f.uv[(j+1)%f.uv.length]
      const u=height(a),v=height(b)
      if(u>=0)poly.push(a)
      if(v*u<0)poly.push([mix(a[0],b[0],u/(u-v)),mix(a[1],b[1],u/(u-v))])
    }
    return {side:f.side,active:[...f.active,hit],uv:poly}
  }
  return [half(true),half(false)].filter(part=>part.uv.length>=3)
}
function shape(side:number){
  const vertices:Point[]=[[-nose,0],[nose,0],[nose,edge*side],[-nose,edge*side]]
  let pieces:Leaf[]=[{side,uv:side>0?vertices:vertices.reverse(),active:[]}]
  for(const a of angles)pieces=pieces.flatMap(f=>cut(f,a))
  return pieces
}
export const parts=[...shape(1),...shape(-1)]
export const foldProgress=(t:number)=>[ease(.023,.83,t),ease(.86,1.69,t),ease(1.95,2.79,t),ease(1.74,2.62,t)]
