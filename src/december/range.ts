import {rand,mix,sat} from '../stage/math.ts'
// The pins of the lock as a landscape. X runs to the right, z away from us, heights up.
// Every pin has two halves, as in any cylinder lock: a brass one that stands on the floor
// and a steel one above it, pressed down by a spring. Between them is the shear gap.
// The light starts at `start`. There is exactly one direction in which it reaches `home`,
// the keyhole on the other side.
export interface Pin{x:number,z:number,r:number,tall:number,gap:number,upper:number,kind:number,over:number,seed:number}
export const start={x:-.55,z:.4,e:1.1},home={x:.9,z:36,e:7.3,size:9.4}
export const across=Math.hypot(home.x-start.x,home.z-start.z)
export const found=Math.atan2(home.x-start.x,home.z-start.z)
export const rayHeight=(d:number)=>mix(start.e,home.e,d/across)
export const natural=[1.44,2.18,1.72,2.41,1.95]
export const pins:Pin[]=(()=>{
  const list:Pin[]=[],dx=Math.sin(found),dz=Math.cos(found)
  for(let n=0;n<4200;n++){
    const seed=n*7+3,z=7.5+24*rand(seed)**.9
    const x=-(1.0*z+8)+rand(seed+1)*((1.0*z+8)+(.5*z+6))
    const axis=start.x+(z-start.z)*dx/dz,far=Math.abs(x-axis),deep=sat((z-7.5)/24)
    // The brass halves rise and fall like a range, higher away from the pass.
    const ridge=.5+.5*Math.sin(x*.62+z*.23+2.1)*Math.cos(z*.38-x*.1)
    const r=.66+.24*deep+.1*rand(seed+4)
    const tall=(1.5+1.9*deep+3.3*ridge+.9*rand(seed+6))*mix(.72,1.12,sat((far-1)/7))
    const kind=natural.reduce((best,v,i)=>Math.abs(v-tall/r/2)<Math.abs(natural[best]-tall/r/2)?i:best,0)
    const off=(x-start.x)*dz-(z-start.z)*dx
    // Nobody made the way. It is what is left over between them.
    const room=r+.2+.95*((z+7)/43)**1.3+.12*rand(seed+5),at=Math.abs(off)<room?x+(off<0?-room-off:room-off)/dz:x
    if(list.some(p=>Math.hypot(p.x-at,p.z-z)<p.r+r+1.45+.55*(1-deep)))continue
    list.push({x:at,z,r,tall,gap:.5+.3*rand(seed+8),upper:r*2*1.25,kind,over:5+Math.floor(5*rand(seed+9)),seed})
  }
  // Any other direction that happens to be open gets a pin of its own.
  for(let a=-.5;a<.5;a+=.0004){
    if(Math.abs(a-found)<.05||look(list,a).far<across)continue
    for(let d=30;d>12;d-=.5){
      const seed=Math.round(a*1e4)+9000,x=start.x+Math.sin(a)*d,z=start.z+Math.cos(a)*d,r=.86,off=(x-start.x)*dz-(z-start.z)*dx
      if(Math.abs(off)<r+.3+.95*((z+7)/43)**1.3||list.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+r+.45))continue
      list.push({x,z,r,tall:3.9+1.4*rand(seed),gap:.6,upper:r*2.5,kind:Math.floor(5*rand(seed+2)),over:5+Math.floor(5*rand(seed+3)),seed})
      break
    }
  }
  return list.sort((a,b)=>b.z-a.z)
})()
// The first pin in this direction, and how far away it is. Light passes a pin only
// beside it or through the gap between its halves.
export const cast=(angle:number)=>look(pins,angle)
function look(pins:Pin[],angle:number):{far:number,pin?:Pin}{
  const dx=Math.sin(angle),dz=Math.cos(angle)
  let far=across,pin:Pin|undefined
  for(const p of pins){
    const x=p.x-start.x,z=p.z-start.z,along=x*dx+z*dz,off=x*dz-z*dx
    if(along<0||Math.abs(off)>=p.r)continue
    const d=along-Math.sqrt(p.r*p.r-off*off),e=rayHeight(d)
    if(d<far&&(e<p.tall||e>p.tall+p.gap)){far=d;pin=p}
  }
  return {far,pin}
}
