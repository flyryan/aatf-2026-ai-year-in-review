import {type C,ease,sheet,spot} from '../../overture/paint.ts'
import {reveal} from '../../july/frame.ts'
import {dissolve} from './stage.ts'
import {elements,observatory,rack} from './elements.ts'
import {office,groove,slope,deskTime} from './office.ts'
import {filing,throughGlass,lightAcrossDesk} from './filing.ts'
import {hit} from './timing.ts'
import {cosmos} from './cosmos.ts'
import {mill,throughAxle,lensOfGlass} from './mill.ts'
import {silicon,packageView} from './silicon.ts'
import {exchange,counter,printOverChip} from './exchange.ts'
import {stageTime,at} from '../timing.ts'
import {manifest,releaseMap} from '../manifest.ts'
import type {Shot} from '../art.ts'
import {emptied} from '../../overture/kept.ts'
export {assets,shots} from './assets.ts'

function matchGlass(c:C,b:C,t:number,w:number,h:number){
  const {x,y,r}=lensOfGlass(w,h,t)
  const ignition=ease(80.13,80.52,t)
  const room=ease(80.5,81.18,t)**2
  const inner=r*.983+room*Math.hypot(w,h)
  const outer=inner+room*Math.min(w,h)
  b.save()
  b.globalCompositeOperation='destination-in'
  const g=b.createRadialGradient(x,y,inner*.99,x,y,outer)
  g.addColorStop(0,'#000')
  g.addColorStop(1,'#0000')
  b.fillStyle=g
  b.fillRect(0,0,w,h)
  b.restore()
  dissolve(c,ignition,()=>c.drawImage(b.canvas,0,0))
  const hold=ignition*(1-ease(80.45,80.85,t))
  dissolve(c,hold,()=>{
    c.globalCompositeOperation='screen'
    spot(c,x-r*.4,y-r*.57,r*.86,r*.52,'#ffde847b','#ff8e1300')
  })
}

function ruleOfLight(c:C,b:C,t:number,w:number,h:number,u:number){
  const [x,y]=groove(w,h,t)
  const band=h*.087
  const d=u*(Math.max(y,h-y)+w*.152+band*2)-band
  b.save()
  b.globalCompositeOperation='destination-in'
  const g=b.createLinearGradient(x,y,x-(d+band)*slope,y+d+band+.01)
  const other=b.createLinearGradient(x,y,x+(d+band)*slope,y-d-band-.01)
  for(const gradient of [g,other]){
    gradient.addColorStop(0,'#000')
    gradient.addColorStop(Math.max(0,(d-band)/(d+band)),'#000')
    gradient.addColorStop(1,'#0000')
    b.fillStyle=gradient;b.fillRect(0,0,w,h)
  }
  b.restore()
  c.drawImage(b.canvas,0,0)
}

const dossier:Shot=(c,w,h,time,a,low)=>manifest(c,w,h,time-at.departure,a,low)
export function departureView(time:number){
  return {fade:ease(at.departure+5.46,at.departure+6.22,time),desk:deskTime(time,0)}
}
const scenes:Shot[]=[elements,office,filing,cosmos,mill,elements,silicon,exchange]
const cuts=[
  [62.65,63.38],[66.64,67.44],[72.61,73.45],[80.13,81.18],
  [90.31,91.32],[94.99,95.28],[99.62,100.32]
]
let second:C|undefined
emptied(()=>{second=undefined})
export const drawCrossing:Shot=(c,w,h,time,a,low)=>{
  const t=stageTime(time)
  const i=cuts.filter(([,finish])=>t>=finish).length
  const cut=cuts[i]
  const blend=!low&&cut&&t>cut[0]
  // The rack lifts off the chip dossier. Do not run the grip on the
  // original stage clock during the added eight seconds.
  if(i===1){
    const {fade,desk}=departureView(time)
    if(fade<1){
      dossier(c,w,h,time,a,low)
      if(fade>0){
        if(second?.canvas.width!==w||second.canvas.height!==h)second=sheet(w,h)
        office(second,w,h,desk,a,low)
        dissolve(c,fade,()=>c.drawImage(second!.canvas,0,0))
      }
      return
    }
    office(c,w,h,desk,a,low)
  }else{
    const first=blend&&i===0?observatory:scenes[i]
    c.save()
    first(c,w,h,t,a,low)
    c.restore()
  }
  if(i!==0||!blend)releaseMap()
  if(!blend){
    second=undefined
    if(!low&&t>65.92&&t<hit.fracture+.045)lightAcrossDesk(c,w,h,t)
    return
  }
  if(second?.canvas.width!==w||second.canvas.height!==h)second=sheet(w,h)
  const layer=second
  layer.clearRect(0,0,w,h)
  layer.save()
  const incoming=i===0?dossier:i===6?counter:scenes[i+1]
  incoming(layer,w,h,t,a,low)
  layer.restore()
  const u=ease(cut[0],cut[1],t)
  switch(i){
    case 0:
      dissolve(c,ease(0,.48,u),()=>c.drawImage(layer.canvas,0,0))
      rack(c,w,h,t,a,low)
      break
    case 1:
      ruleOfLight(c,layer,t,w,h,u)
      lightAcrossDesk(c,w,h,t)
      break
    case 2:reveal(c,layer,...throughGlass(w,h,t),u**2.6,.14);break
    case 3:matchGlass(c,layer,t,w,h);break
    case 4:throughAxle(c,layer,t,w,h);break
    case 5:{
      const chip=packageView(w,h,t)
      reveal(c,layer,chip.x,chip.y,u,.13)
      break
    }
    case 6:printOverChip(c,layer,w,h,t,u)
  }
}
