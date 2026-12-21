import {type C, TAU, paint} from '../overture/paint.ts'
import {center, crossing, marbleRadius, rise, scale, tilt} from './geometry.ts'
import {MILL} from './puzzle.ts'
import type {Frame} from './replay.ts'

// A curled strand of amber inside the sphere. Front and rear halves are
// projected separately so the strand can roll behind the red glass.
const steps=56
const twist=Array.from({length:steps},(_,i)=>{
  const a=i*TAU/steps, u=Math.sin(a), v=Math.cos(a)
  const latitude=.22*Math.sin(3.1*u)-.157*v
  return [-.102,.09].map(offset=>{
    const t=latitude+offset, r=marbleRadius*Math.cos(t)
    return [r*u,marbleRadius*Math.sin(t),r*v]
  })
})

export function direction(f:Frame){
  const a=f.move===MILL?crossing(f.progress-.001):center(f.state.at)
  const b=f.move===MILL?crossing(f.progress+.001):center(f.next.at)
  const x=b[0]-a[0], y=(b[1]-a[1])/tilt
  const length=Math.hypot(x,y)||1
  return [x/length,y/length]
}

export function roll(c:C,f:Frame){
  // Resolve each point into travel, vertical, and axle directions.
  // Turn the first two around the axle. Window reflections stay put.
  const [dx,dy]=direction(f)
  const a=f.move==='turn'?0:f.progress*TAU
  const sin=Math.sin(a), cos=Math.cos(a)-1, s=rise/scale
  function rotate([x,y,z]:number[]){
    const along=x*dx+(y*tilt+z*s)*dy, up=z*tilt-y*s
    const delta=along*cos+up*sin, lift=up*cos-along*sin
    return [x+dx*delta,y+dy*tilt*delta-s*lift,z+dy*s*delta+tilt*lift]
  }
  const points=twist.map(pair=>pair.map(rotate))
  for(const front of [false,true]){
    const strip=new Path2D(), edge=new Path2D()
    for(let i=0;i<steps;i++){
      const [l,r]=points[i], [m,n]=points[(i+1)%steps]
      if((l[2]+m[2]>0)!==front)continue
      strip.moveTo(l[0],l[1])
      strip.lineTo(m[0],m[1])
      strip.lineTo(n[0],n[1])
      strip.lineTo(r[0],r[1])
      strip.closePath()
      edge.moveTo(l[0],l[1])
      edge.lineTo(m[0],m[1])
    }
    paint(c,strip,front?'#ffae546e':'#ffab481b')
    if(front)paint(c,edge,null,.95,'#ffd28c9c')
  }
}
