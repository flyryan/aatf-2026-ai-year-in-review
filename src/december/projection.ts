import {type C,type Draw,type Set,ease,sheet,dissolve} from './stage.ts'
import {falloff} from '../february/desk.ts'
import {headline} from './captions.ts'
import {track,captionAt,at,settling,type Id} from './timing.ts'
import {type Guest} from './guest.ts'
import {emptied} from '../overture/kept.ts'

export type Shot=readonly [Id,Draw,number]
function shoot(s:Set,[id,draw]:Shot){
  s.c.save()
  draw({...s,t:s.t-at[id]})
  s.c.restore()
}
// Expose each plate at full density before blending them. A global
// alpha on the individual strokes lets the back of a machine bleed
// through its own face and makes the caption shade jump at every cut.
export function project(s:Set,reel:Shot[],layer:()=>C,carry=false,guest?:Guest){
  const {w,h,c,low,t}=s
  if(low)s={...s,t:track[captionAt(t)].still}
  const i=Math.max(0,reel.findLastIndex(([id,,d])=>s.t>=at[id]-(low?0:d)))
  const [id,,d]=reel[i]
  const mix=low||!i||d<=0?1:ease(at[id]-d,at[id]+d,s.t)
  let arriving=false
  if(mix<1){
    shoot(s,reel[i-1])
    const q=layer()
    q.clearRect(0,0,w,h)
    shoot({...s,c:q},reel[i])
    dissolve(c,mix,()=>c.drawImage(q.canvas,0,0))
  }else if(guest)arriving=guest.handOver(s,()=>shoot(s,reel[i]))
  else shoot(s,reel[i])
  c.save()
  dissolve(c,low?1:arriving?settling(t):ease(at.scanner,at.scanner+.46,t)+(t<at.scanner?1:0),()=>falloff(c,w,h))
  headline(c,w,h,t,low,carry,arriving)
  c.restore()
}

export function layer(){
  let q:C|undefined
  emptied(()=>{q=undefined})
  return (w:number,h:number)=>{
    if(!q)q=sheet(w,h)
    if(q.canvas.width!==w||q.canvas.height!==h){
      q.canvas.width=w;q.canvas.height=h
    }
    return q
  }
}
