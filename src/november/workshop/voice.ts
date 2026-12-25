import type {Art,Shot} from '../art.ts'
import {type C,type Point,ease,mix,sheet,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {type Frame,shot,cubic,filament} from '../../august/stage.ts'
import {aurora,arcticFrame} from '../../october/sky/aurora.ts'
import {travel} from '../../september/camera.ts'
import {alpha,at,camera,dust,edge,flare,phosphor,room,wire} from './stage.ts'
import {listening} from './listener.ts'
import {faceX,faceY,pose,speaker,trace} from './speaker.ts'
import {hits} from './timing.ts'
import {emptied} from '../../overture/kept.ts'

const windowView=(w:number,h:number)=>shot(w,h,652,219,Math.min(149,189*w/h),.5,.5)
export function benchView(w:number,h:number,t:number){
  const wide=travel(t,[[.79,0],[1.36,.91],[1.65,.94],[2.29,1],[3.32,.973],[3.97,.935],[4.35,.862],[5.24,.145],[5.7,0]])
  const x=faceX+142*wide,y=faceY+8-11*wide
  const f=camera(w,h,x,y,316+239*wide,271+61*wide)
  if(t<1.36){
    const start=windowView(w,h),u=ease(.274,1.36,t)
    const width=start.width*(f.width/start.width)**u
    const cx=mix(652,x,u),cy=mix(219,y,u)
    return shot(w,h,cx,cy,width,mix(.5,(x-f.left)/f.width,u),mix(.5,(y-f.top)/f.width*w/h,u))
  }
  if(t<4.37)return f
  const focus=pose(t).world(trace(ease(...hits.trace,t)))
  const move=travel(t,[[4.37,0],[5.25,.076],[5.86,.465],[6.41,1]])
  const final=phosphor.width*phosphor.start*phosphor.trace/phosphor.screen
  const k=travel(t,[[4.37,0],[5.4,-.29],[5.92,-.75],[6.46,-1.24],[6.87,-1.59],[7.2,-2.1],[7.45,Math.log(final/316)]])
  const high=mix(271+61*wide,316*phosphor.height/phosphor.width,ease(7.07,7.45,t))
  return camera(w,h,mix(x,focus[0],move),mix(y,focus[1],move),(316+239*wide)*Math.exp(k),high*Math.exp(k))
}

// October's exact final camera starts inside the attic window. As we
// pull back, the painted mullions interrupt the reflected landscape.
let reflection:C|undefined
emptied(()=>{reflection=undefined})
function glass(c:C,w:number,h:number,t:number,a:Art){
  const f=windowView(w,h),stage=221+t
  if(t>=.893)reflection=undefined
  c.save()
  c.clip(new Path2D('M564 151C564 48 739 45 739 151L739 323L564 326Z'))
  alpha(c,1-ease(.341,.893,t),()=>{
    if(reflection?.canvas.width!==w||reflection.canvas.height!==h)reflection=sheet(w,h)
    const b=reflection
    b.clearRect(0,0,w,h)
    aurora(b,w,h,stage,a,false)
    // Feather the reflection as the corners of the painted glass enter.
    b.save()
    b.globalCompositeOperation='destination-in'
    const m=.172*ease(.22,.321,t)
    for(const [u,v] of [[w,0],[0,h]]){
      const g=b.createLinearGradient(0,0,u,v)
      for(const p of [0,.1,.3,.59,.8,1])g.addColorStop(m*p,'rgba(0,0,0,'+ease(0,1,p)+')')
      for(const p of [1,.8,.59,.3,.1,0])g.addColorStop(1-m*p,'rgba(0,0,0,'+ease(0,1,p)+')')
      b.fillStyle=g;b.fillRect(0,0,w,h)
    }
    b.restore()
    c.drawImage(b.canvas,f.left,f.top,f.width,f.width*h/w)
  })
  alpha(c,windowed(t,.31,.52,.86,1.07),()=>{
    for(const x of [608,649,694])edge(c,[x,83],[x,322],6,'#372c27')
    for(const y of [151,206,267])edge(c,[560,y],[740,y],6,'#372c27')
  })
  alpha(c,.39*ease(.7,1.4,t),()=>{
    c.globalCompositeOperation='screen'
    for(let i=0;i<52;i++){
      const x=565+3.46*i,y=146+9*Math.cos(i*.29+t)+17*Math.sin(i*.091+t*.7)
      c.fillStyle=tint(c,x,77,x,y,'#69ffdc00','#8effe736','#6efcda55','#9effdd00')
      c.fillRect(x,77,3.54,y-76)
    }
  })
  c.restore()
  const [x,y]=at(arcticFrame(w,h,stage).f,724,326)
  return [f.left+x*f.width/w,f.top+y*f.width/w] as Point
}

function signal(c:C,t:number,f:Frame,point:Point){
  const u=ease(hits.signal,hits.speaker[0],t)
  const v=windowed(t,.215,.376,1.412,1.583)
  if(!v)return
  const route=(q:number)=>cubic(point,[666,209],[493,249],pose(t).world([0,0]),q)
  const from=Math.max(0,u-.246),k=Math.min(1,f.width/540)
  alpha(c,v,()=>{
    filament(c,route,from,u,'#ffe199',1.63*k)
    flare(c,...route(u),29*k,'#ffc961',.99)
  })
}

export const voice:Shot=(c,w,h,t,a)=>{
  if(t<=.22){aurora(c,w,h,221+t,a,false);return}
  const f=benchView(w,h,t)
  room(c,f,a['winter-bench'])
  const point=glass(c,w,h,t,a)
  if(t>.365){
    // As the lens retreats, the near bench passes below it more quickly
    // than the distant window. Axle, paws and shadows share the same plane.
    c.save()
    const scale=1+1.72*(1-ease(.35,1.31,t))
    c.translate(644,107)
    c.scale(scale,scale)
    c.translate(-644,-107)
    const level=hits.speaker.reduce((s,x)=>s+pulse(t,x,.174),0)
    alpha(c,.15+.13*level,()=>spot(c,475,475,286,92,'#ffca62','#ffdc9200'))
    wire(c,'M478 489C378 478 403 532 293 519Q221 511 226 491T158 478',6,'#63291e','#f7a051')
    wire(c,'M438 484Q383 471 348 482T188 489Q140 490 130 516',5,'#192024','#4f5c62')
    listening(c,t,a['people-maker'])
    speaker(c,t)
    dust(c,t,489,351,519,369,65)
    c.restore()
  }
  signal(c,t,f,point)
  c.restore()
}
