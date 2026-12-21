import {type C,ease,type as label} from '../overture/paint.ts'
import {shadow,riverReach} from '../riemann/story.ts'
import {approach} from '../riemann/river.ts'
import {view} from '../riemann/light.ts'
import {alpha} from '../august/stage.ts'
import {layout,headline as october} from '../october/captions.ts'
import {end as last} from '../october/timing.ts'
import {shadeDepth} from '../september/headline.ts'
import {end} from './timing.ts'
import {track} from './cards.ts'

function read(c:C,w:number,h:number,i:number){
  const card=track[i]?.card
  if(card)return layout(c,w,h,card,view(w,h).portrait)
}

// Carry the pool of shade as the pictures move underneath. The gaps
// between lines of copy have a full musical beat of unobstructed action.
export function headline(c:C,w:number,h:number,t:number,low=false,joining=false){
  const index=track.findLastIndex(s=>t+1e-9>=s.start)
  const {start:from,id,contact}=track[index],next=track[index+1]?.start??end
  const copy=read(c,w,h,index)
  if(!copy)return
  const carry=joining&&index===0&&!low
  const old=carry?1-ease(0,.51,t):0
  if(old>0)alpha(c,old,()=>october(c,w,h,last+t,false))
  // Let October’s prototype shrink to a point before naming SpaceX.
  const v=view(w,h)
  const spire=id==='unforced'&&v.portrait
  const enter=contact?from:carry?.82:from===0?0:from+(id==='orbit'?1.33:spire?.94:.2)
  const exit=id==='bell'?next-1.72:next-.2
  const show=low?1:ease(enter,enter+(contact?.18:.31),t)*(next===end?1:1-ease(exit-.36,exit,t))
  const shade=low?1:(1-old)*(id==='unforced'?ease(from+(spire?.76:0),from+(spire?1.23:.57),t):1)
  const depth=v.portrait?shadeDepth(h,t,from,next,copy.bottom,
    d=>read(c,w,h,index+d)?.bottom??copy.bottom,low):riverReach(v)*v.q
  const clearRiver=id==='bell'&&!low?ease(next-approach,next-1.1,t):0
  c.save()
  c.scale(v.q,v.q)
  shadow(c,v,shade*(1-clearRiver),0,depth/v.q)
  c.restore()
  alpha(c,show,()=>{
    const {rows,x,top,em}=copy
    const detail=low?1:ease(from+(copy.detailAt??0),from+(copy.detailAt??0)+.34,t)
    for(const row of rows){
      const write=()=>label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font)
      if(row.late)alpha(c,detail,write);else write()
    }
  })
}
