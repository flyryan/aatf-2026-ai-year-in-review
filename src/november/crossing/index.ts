import {type C,TAU,ease,mix,sheet,spot,tint} from '../../overture/paint.ts'
import {at} from '../../august/stage.ts'
import {reveal} from '../../july/frame.ts'
import {dissolve,line,shine} from './stage.ts'
import {hit} from './timing.ts'
import {elements} from './elements.ts'
import {office,groove} from './office.ts'
import {filing,throughGlass} from './filing.ts'
import {cosmos} from './cosmos.ts'
import {mill,finalView,vane,sailPhase,lensOfGlass} from './mill.ts'
import {silicon,packageView} from './silicon.ts'
import {exchange} from './exchange.ts'
import {still} from '../timing.ts'
import type {Shot} from '../art.ts'
export {assets,shots} from './assets.ts'
export const drawReturn=office

// Each turn of the sail becomes an opening in the brass instrument.
// Advance from the actual axle of the little model, after the *full* turn.
function shutter(c:C,b:C,t:number,w:number,h:number,u:number){
  const [x,y]=at(finalView(w,h,t),...vane(0,0,0))
  const a=sailPhase(t-hit.land),r=Math.hypot(w,h)
  const p=new Path2D()
  c.save()
  for(let i=0;i<4;i++){
    const edge=a+TAU*i/4
    p.moveTo(x,y)
    p.arc(x,y,r,edge-u*TAU/4,edge)
    p.closePath()
  }
  c.save();c.clip(p)
  c.drawImage(b.canvas,0,0)
  c.restore()
  dissolve(c,Math.sin(u*Math.PI),()=>{
    c.translate(x,y)
    c.rotate(a)
    for(let i=0;i<4;i++){
      c.rotate(TAU/4)
      line(c,[0,0],[r,0],r*.005,'#8b4a22')
      line(c,[0,0],[r,0],r*.0027,'#ffcd69')
    }
    shine(c,0,0,r*.058)
  })
  c.restore()
}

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
  const g=b.createLinearGradient(x,y,x-(d+band)*.125,y+d+band+.01)
  const other=b.createLinearGradient(x,y,x+(d+band)*.125,y-d-band-.01)
  for(const gradient of [g,other]){
    gradient.addColorStop(0,'#000')
    gradient.addColorStop(Math.max(0,(d-band)/(d+band)),'#000')
    gradient.addColorStop(1,'#0000')
    b.fillStyle=gradient;b.fillRect(0,0,w,h)
  }
  b.restore()
  c.drawImage(b.canvas,0,0)
}

function scan(c:C,b:C,w:number,h:number,u:number,horizontal:boolean){
  const span=horizontal?w:h
  const edge=mix(1.37,-.37,u)*span
  const g=horizontal?
    tint(b,edge+w*.12,h*.51,edge-w*.12,h*.49,'#000','#000a','#0002','#0000'):
    tint(b,w*.533,edge-h*.17,w*.467,edge+h*.17,'#0000','#0003','#000b','#000')
  b.save()
  b.globalCompositeOperation='destination-in'
  b.fillStyle=g
  b.fillRect(0,0,w,h)
  b.restore()
  c.drawImage(b.canvas,0,0)
}

const scenes:Shot[]=[elements,office,filing,cosmos,mill,elements,silicon,exchange]
const cuts=[
  [62.65,63.38],[66.64,67.44],[72.61,73.45],[80.13,81.18],
  [90.31,91.32],[94.99,95.28],[99.62,100.32]
]
let second:C|undefined
export const drawCrossing:Shot=(c,w,h,time,a,low)=>{
  const t=low?still(time):time
  const i=cuts.filter(([,finish])=>t>=finish).length
  const cut=cuts[i]
  const blend=!low&&cut&&t>cut[0]
  c.save()
  scenes[i](c,w,h,t,a,low)
  c.restore()
  if(!blend){
    second=undefined
    return
  }
  if(second?.canvas.width!==w||second.canvas.height!==h)second=sheet(w,h)
  const layer=second
  layer.clearRect(0,0,w,h)
  layer.save()
  scenes[i+1](layer,w,h,t,a,low)
  layer.restore()
  const u=ease(cut[0],cut[1],t)
  switch(i){
    case 1:ruleOfLight(c,layer,t,w,h,u);break
    case 2:reveal(c,layer,...throughGlass(w,h,t),u**2.6,.14);break
    case 3:matchGlass(c,layer,t,w,h);break
    case 4:shutter(c,layer,t,w,h,u);break
    case 5:{
      const chip=packageView(w,h,t)
      reveal(c,layer,chip.x,chip.y,u,.13)
      break
    }
    default:scan(c,layer,w,h,u,i===6)
  }
}
