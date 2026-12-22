import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import body from '../../art/astra/humpback.json' with {type:'json'}
import {TAU} from '../stage/math.ts'
import type {Pt} from './route.ts'

export const spineLength=21,finLength=7
export const jointCount=spineLength+2*finLength
export const axle=1.45,spacing=.536
export const finBase=(side:number)=>spineLength+(side>0?0:finLength)
export const jointAt=(x:number)=>Math.max(0,Math.min(spineLength-1,(axle-x)/spacing))
export const finAt=(side:number,s:number)=>finBase(side)+(finLength-1)*s

export function finRest(side:number,s:number):Pt{
  return [2.405-2.648*s**1.38-.535*s**4,-.334-.985*s-.365*Math.sin(Math.PI*s),side*(1.186+3.806*s-.442*s*s)]
}

function unpack(encoded:string){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const reader=new DataView(bytes.buffer)
  const p:number[]=[]
  for(let i=0;i<bytes.length;i+=2)p.push(reader.getInt16(i,true)/body.units)
  return p
}

// Blender stores closed rings between two poles. Recover connectivity in
// the same order, with no seams at the top of the head or along the fins.
// A single draw also includes the irises, catchlights and rostral knobs.
export function singer(){
  const v:number[]=[],guide:number[]=[],indices:number[]=[]
  function append(part:number,rows:number,sides:number,flip:boolean,coords:number[]){
    const first=v.length/3,last=first+(rows-1)*sides+1
    if((last-first+1)*3!==coords.length)throw new Error('Incorrect vertex count in whale surface')
    for(let j=0;j<coords.length;j+=3){
      const i=j/3,u=coords[j]
      const pole=i===0||i===last-first
      const theta=pole?0:TAU*((i-1)%sides)/sides
      const progress=pole?Number(i>0):(Math.floor((i-1)/sides)+1)/rows
      const f=.5-.5*Math.cos(Math.PI*progress)
      const joint=part===1||part===2?finAt(part===1?1:-1,f):jointAt(u)
      v.push(u,coords[j+1],coords[j+2])
      guide.push(part,progress,Math.min(theta,TAU-theta),joint)
    }
    const face=(a:number,b:number,c:number)=>indices.push(a,flip?c:b,flip?b:c)
    for(let r=0;r<rows;r++)for(let k=0;k<sides;k++){
      const at=first+1+(r-1)*sides
      const i=at+k,j=at+(k+1)%sides
      if(r===0)face(first,j+sides,i+sides)
      else if(r===rows-1)face(i,j,last)
      else{face(i,j,j+sides);face(i,j+sides,i+sides)}
    }
  }
  for(const {part,rows,sides,vertices,flip} of body.forms)append(part,rows,sides,flip,unpack(vertices))
  for(const [part,x,y,z,a,b,c] of body.marks){
    const rows=part===5?6:10,sides=part===5?10:21
    const points=[x,y+b,z]
    for(let r=1;r<rows;r++){
      const p=r*Math.PI/rows
      for(let k=0;k<sides;k++){
        const angle=k*TAU/sides
        points.push(x+a*Math.sin(p)*Math.cos(angle),y+b*Math.cos(p),z+c*Math.sin(p)*Math.sin(angle))
      }
    }
    points.push(x,y-b,z)
    append(part,rows,sides,false,points)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(v,3))
  g.setAttribute('guide',new Float32BufferAttribute(guide,4))
  g.setIndex(indices)
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

export const eye=new Vector3(...body.marks.find(m=>m[0]===8&&m[3]>0)!.slice(1,4) as Pt)
