import {type Point,ease,mix,pulse} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {events} from './timing.ts'

// The four measured corners of the enamel inset. Work in its local
// coordinates, including the brasswork, so a push never separates a lamp
// from its socket. The near end of the face is taller in perspective.
export function onPanel(x:number,y:number):Point{
  const u=x/520+.5,v=y/400+.5
  return [228+491*u+141*v+17*u*v,151-37*u+405*v-72*u*v]
}
const lightsPerBank=7
export const banks=Array.from({length:16},(_,i)=>{
  const side=i%2===1?1:-1,k=Math.floor(i/2)
  const y=(k-3.5)*47,d=Math.abs(k-3.5)
  const x=(d<1?100:d<2?90:d<3?76:58)*side
  const out=(k-3.5)*12
  const line:Point[]=[[22*side,out],[side*(60-10*d),out],[side*(79-d*8),y],[x,y]]
  if(d>=2)line.splice(2,0,[side*(45-d*6),Math.sign(y)*(d*47-27)])
  const distance=2*(d-.5)+Number(side===1)*8
  const end=events.flow+.125*distance
  const lamps=Array.from({length:lightsPerBank},(_,j)=>{
    const u=mix(x+12*side,227*side,j/(lightsPerBank-1))
    const [a,b]=onPanel(u,y)
    return {a,b,fail:1.56+.34*rand(i*91+j*16)+d*.28+.046*(6-j),restore:end+.125*j}
  })
  return {line,x,y,side,lamps,end}
})

// A hinged brass toggle follows a circular arc, with its apparent
// length contracting as the handle passes through the mid position.
export function toggle(t:number){
  const active=ease(events.toggle-.144,events.toggle+.027,t)
  const angle=1.04-2.08*active-.097*pulse(t,events.toggle+.038,.042)
  return {x:22*Math.cos(angle),y:43*Math.sin(angle)+12*Math.cos(angle),active}
}
