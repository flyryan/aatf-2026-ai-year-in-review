import {TAU} from '../stage/math.ts'
import type {Build,Surface} from './build.ts'
import type {Pt} from './route.ts'

type Section=readonly [radius:number,level:number,surface?:Surface,crease?:boolean]

// Turn a section like a lathe. Go up the outside, then down along the
// inside of the casting. A shoulder can break the normal at either end.
export function turn(b:Build,profile:readonly Section[],surface:Surface,n=48){
  const tangents=profile.slice(1).map(([r,y],i)=>{
    const [radius,level]=profile[i]
    const u=y-level,v=radius-r,a=Math.hypot(u,v)
    return [u/a,v/a]
  })
  function tangent(i:number,j:number){
    if(i===0||i===profile.length-1||profile[i][3])return tangents[j]
    const a=tangents[i-1],c=tangents[i]
    const x=a[0]+c[0],y=a[1]+c[1]
    if(Math.hypot(x,y)<.01)return tangents[j]
    return [x/Math.hypot(x,y),y/Math.hypot(x,y)]
  }
  for(let j=0;j<profile.length-1;j++){
    const [r0,y0,style]=profile[j],[r1,y1]=profile[j+1]
    const lo=tangent(j,j),hi=tangent(j+1,j)
    const s=style??surface
    const base=b.xyz.length/3
    for(let i=0;i<=n;i++){
      const a=i/n*TAU,c=Math.cos(a),z=Math.sin(a)
      const norm=(t:number[]):Pt=>[c*t[0],t[1],z*t[0]]
      b.vertex([c*r0,y0,z*r0],norm(lo),s,i/n,y0)
      b.vertex([c*r1,y1,z*r1],norm(hi),s,i/n,y1)
      if(i<n){
        const p=base+2*i
        if(r1)b.indices.push(p,p+1,p+3)
        if(r0)b.indices.push(p,p+3,p+2)
      }
    }
  }
}
