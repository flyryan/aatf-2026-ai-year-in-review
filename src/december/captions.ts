import {type C,ease,type as label} from '../overture/paint.ts'
import {shadow,riverReach} from '../riemann/story.ts'
import {view,dissolve} from '../riemann/light.ts'
import {layout} from '../october/captions.ts'
import {shadeDepth} from '../september/headline.ts'
import {headline as november} from '../november/captions.ts'
import {end as last} from '../november/timing.ts'
import {track,captionAt,end,at,settling,unveiled} from './timing.ts'

export function headline(c:C,w:number,h:number,t:number,low:boolean,carry:boolean,arriving=false){
  const v=view(w,h)
  const i=captionAt(t),{start:from,id,card}=track[i]
  const next=track[i+1]?.start??end
  const page=layout(c,w,h,card,v.portrait)
  const before=carry&&i===0&&!low?1-ease(0,.48,t):0
  if(before>0)dissolve(c,before,()=>november(c,w,h,last+t))
  const start=i===0?(carry?.56:0):from+(id==='scanner'?.53:arriving?unveiled:.10)
  const show=low?1:ease(start,start+.29,t)*(next===end?1:1-ease(next-.42,next-.09,t))
  // Preserve the shade through every ordinary cut. Astra takes over the
  // same space for its own titles. The scanner comes back into focus first.
  const shade=low?1:arriving?settling(t):(1-before)*(t>=at.scanner?ease(at.scanner+.12,at.scanner+.61,t):1)
  const depth=v.portrait?shadeDepth(h,t,from,next,page.bottom,d=>{
    // Claude's film carries no shade. Settle towards the headline past it.
    const other=(track[i+d]?.id==='opus'?track[i+2*d]:track[i+d])?.card
    return other?layout(c,w,h,other,true).bottom:page.bottom
  },low):riverReach(v)*v.q
  c.save()
  c.scale(v.q,v.q)
  shadow(c,v,shade,0,depth/v.q)
  c.restore()
  dissolve(c,show,()=>{
    for(const row of page.rows)label(c,row.text,page.x,page.top+page.em*row.y,page.em*row.k,row.color,row.font)
  })
}
