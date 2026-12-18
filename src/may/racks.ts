import {mix} from '../overture/paint.ts'

// Each quadrilateral runs from the aisle entrance (u=0) to its far
// edge (u=1). The upper and lower racks have different vanishing lines.
export const banks=[
  [101,203,324,333,68,494,319,486],
  [32,-127,327,127,49,44,328,262],
  [385,374,437,411,384,483,436,478],
  [386,237,434,317,386,331,434,396],
  [883,147,660,331,927,504,673,485],
  [795,-146,655,126,829,8,652,248],
  [619,377,579,408,625,479,582,475],
  [603,245,568,316,602,334,565,386]
]
export function panel(k:number,u:number,v:number){
  const [x0,y0,x1,y1,x2,y2,x3,y3]=banks[k]
  const p=u/(.58+u*.42)
  return {x:mix(mix(x0,x1,p),mix(x2,x3,p),v),y:mix(mix(y0,y1,p),mix(y2,y3,p),v)}
}

// Four streams, one per side and level. Each crosses the pillar between
// the two banks. Dates here are contacts, in seconds since entering the hall.
export const sweepAt=(k:number)=>(k%4>=2?5.57:2.79)+(k%2)*.36+(k>=4?.17:0)
export const traversal=(k:number)=>k%4>=2?2.27:2.16
const strikeRow=(k:number)=>k%2?.72:.48
export const contact=(k:number,u:number,v=strikeRow(k))=>sweepAt(k)+traversal(k)*u+Math.abs(v-strikeRow(k))*.48
export function progress(k:number,t:number,v:number){
  return Math.max(0,Math.min(1,(t-contact(k,0,v))/traversal(k)))
}
// The emitting sparkle lands at the very same position used to expose
// the lamps. It crosses the closed pillar without illuminating the wall.
export function target(lane:number,arrival:number){
  const first=contact(lane,0),pier=contact(lane,1),next=contact(lane+2,0),last=contact(lane+2,1)
  const d=Math.max(0,Math.min(1,(arrival-first)/(last-first)))
  const duration=1.32-.81*d+(lane%2)*.13
  const p=strikeRow(lane)
  let dest
  if(arrival<=pier)dest=panel(lane,progress(lane,arrival,p),p)
  else if(arrival>=next)dest=panel(lane+2,progress(lane+2,arrival,p),p)
  else {
    const a=panel(lane,1,p),b=panel(lane+2,0,p),k=(arrival-pier)/(next-pier)
    dest={x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)}
  }
  return {...dest,d,duration,start:arrival-duration,first,last}
}
