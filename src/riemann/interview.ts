import take from '../../art/riemann/numberphile.json' with {type:'json'}
import edit from '../../art/riemann/edit.json' with {type:'json'}
import {Footage} from '../overture/footage.ts'
import {type C,type as text,TAU,ease,windowed} from '../overture/paint.ts'
import {dissolve,type View} from './light.ts'

// Pause the choreography in two places without changing its tempo.
// The letters, then the documentary, run on the audience's clock.
const {hold,interview:insert}=edit
const elapsed=(s:number,p:{at:number,duration:number})=>Math.max(0,Math.min(p.duration,s-p.at))
export const sceneTime=(s:number)=>s-elapsed(s,hold)
export const stageTime=(s:number)=>sceneTime(s)-elapsed(s,insert)
export const filmTime=(t:number)=>t+(t>=hold.at?hold.duration:0)+(t>=insert.at-hold.duration?insert.duration:0)
export const excerpt={at:insert.at+take.lead,clip:new Footage(take.movie,take.fps,take.frames)}
export const lastFrame=excerpt.at+take.frames/take.fps
export const outlook=2050-2026
export const closeUp=(s:number)=>windowed(s,excerpt.at-.61,excerpt.at-.03,lastFrame+.12,lastFrame+1.53)
export const squareOn=(s:number)=>windowed(sceneTime(s),43.39,43.79,55.12,56.1)
export const imageLevel=(s:number)=>windowed(s,excerpt.at-.21,excerpt.at,lastFrame,lastFrame+.24)

export const comparison=(s:number)=>ease(54.42,55.12,sceneTime(s))

export function documentary(c:C,still:HTMLImageElement|HTMLCanvasElement,s:number,low:boolean){
  // Screen the original, unwarped square frame inside the chapter ring.
  // Both fades lie outside the 224 exposures, including the final breath.
  dissolve(c,imageLevel(s),()=>{
    const r=306
    c.beginPath();c.arc(0,0,r,0,TAU);c.clip()
    c.drawImage(excerpt.clip.frame(still,low),-r,-r,r*2,r*2)
  })
}
export function credit(c:C,v:View,s:number,cx:number,cy:number,k:number){
  const em=Math.min(v.w*.051,v.h*.043,42),w=Math.min(v.w*.88,v.h*.59)
  const base=cy+410*k+em*1.12
  dissolve(c,windowed(s,excerpt.at-.21,excerpt.at+.19,lastFrame,lastFrame+.29),()=>{
    const g=c.createRadialGradient(cx,base,0,cx,base,w*.74)
    g.addColorStop(0,'#061020fc');g.addColorStop(.53,'#071629ef');g.addColorStop(1,'#09183300')
    c.save()
    c.translate(cx,base+em*.21);c.scale(1,.31);c.translate(-cx,-base)
    c.fillStyle=g;c.fillRect(cx-w,base-w,w*2,w*2)
    c.restore()
    text(c,'Terence Tao',cx,base,em,'#fff8e8','700 Gotham','center',w)
    text(c,'Numberphile  ·  October 15, 2026',cx,base+em*1.1,em*.641,'#ffdb92','600 Jet','center',w)
  })
}
