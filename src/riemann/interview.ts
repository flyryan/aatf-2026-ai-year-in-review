import take from '../../art/riemann/numberphile.json' with {type:'json'}
import edit from '../../art/riemann/edit.json' with {type:'json'}
import {Footage} from '../overture/footage.ts'
import {type C,type as text,TAU,ease,mix,oval} from '../overture/paint.ts'
import {dissolve,type View} from './light.ts'
import {sky,glass} from '../october/shutters.ts'
import {coaster} from './tavern.ts'
import {ring} from './brass.ts'
import type {Art} from './art.ts'

// All of the extra screen time now precedes the footnote. After it
// the music, the dial and the birds move in time with each other.
const {hold,leadIn,cuts}=edit
const rest=(t:number,at:number,d:number)=>Math.max(0,Math.min(d,t-at))
export const stageTime=(s:number)=>s-rest(s,cuts.post-leadIn,leadIn)-rest(s,hold.at,hold.duration)
export const filmTime=(t:number)=>t+(t>=cuts.post-leadIn?leadIn:0)+(t>=hold.at-leadIn?hold.duration:0)
export const excerpt={at:cuts.numberphile,clip:new Footage(take.movie,take.fps,take.frames)}
export const lastFrame=excerpt.at+take.frames/take.fps
export const imageLevel=(s:number)=>ease(excerpt.at-.44,excerpt.at,s)*(1-ease(edit.switchOff+.21,cuts.black,s))

// Carry the circle from Thorne’s coaster through the same observatory
// seen in October. The two edges narrow but remain visibly apart.
export const rise=12.24,settle=15.5
export function aperture(v:View,s:number){
  const {w,h,portrait:p}=v,from=coaster(v,Math.min(s,settle)),u=ease(rise,settle,s)
  const k=Math.min(w*(p?.43:.238),h*(p?.217:.371))/410
  return {x:mix(from.x,w*(p?.5:.714),u),y:mix(from.y,h*(p?.628:.43),u),
    k:mix(from.r/355,k,u),tilt:mix(from.ratio,1,u)}
}
export function recollection(c:C,v:View,art:Art,s:number,low:boolean){
  const {x,y,k,tilt}=aperture(v,s)
  const veil=ease(rise,settle,s)
  dissolve(c,veil,()=>{
    const g=c.createRadialGradient(x,y,0,x,y,765*k)
    g.addColorStop(0,'#16354a');g.addColorStop(.49,'#113048');g.addColorStop(1,'#050f1d')
    c.fillStyle=g;c.fillRect(0,0,v.w,v.h)
  })
  dissolve(c,ease(rise,rise+.94,s),()=>{
    c.translate(x,y);c.scale(k,k*tilt)
    oval(c,0,0,356,356,'#051526')
    c.save()
    // The rim drawn last covers this cut. A cut exactly as wide as the square
    // picture let its edge show past the ring as a thin line in some runs.
    c.beginPath();c.arc(0,0,305,0,TAU);c.clip()
    if(s<excerpt.at){
      c.save();c.scale(306/glass.rx,306/glass.ry);c.translate(-glass.x,-glass.y)
      c.drawImage(art.vault,0,0,1000,750)
      sky(c,21.94+(s-cuts.quasi)*1.07,30)
      c.restore()
    }
    // Fade in on the first exposure and hold the last through power-off.
    dissolve(c,imageLevel(s),()=>c.drawImage(excerpt.clip.frame(art.numberphile,low),-306,-306,612,612))
    c.restore()
    ring(c,art,0,388,.12+.083*(s-rise))
    oval(c,0,0,306,306,'#0000',0,3,'#cf9859')
  })
  credit(c,v,s,x,y,k)
}
function credit(c:C,v:View,s:number,cx:number,cy:number,k:number){
  const em=Math.min(v.w*.051,v.h*.043,42),w=Math.min(v.w*.88,v.h*.59)
  const base=cy+410*k+em*1.12
  dissolve(c,ease(excerpt.at-.31,excerpt.at+.17,s),()=>{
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
