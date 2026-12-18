import {type C,ease,pulse,sheet,spot,TAU} from '../overture/paint.ts'
import {falloff} from '../february/desk.ts'
import {May} from '../may/reel.ts'
import {june} from './timing.ts'
import {type JuneArt,juneArt} from './art.ts'
import {station} from './station.ts'
import {bezel} from './framing.ts'
import {afterglow,watch} from './clock.ts'
import {laboratory,lensCenter} from './lab.ts'
import {chart} from './gene.ts'
import {crossing} from './window.ts'
import {factory} from './seam.ts'
import {chip,prepareChip} from './silicon.ts'
import {caption} from './captions.ts'

export {length} from './timing.ts'

const shots=[station,watch,laboratory,chart,factory,chip]
// The first three stories play on the same railway, with no cut for
// either change of date. These windows leave one set of captions on top.
export const joins=[
  [34.62,june.proof,35.48],
  [47.14,june.lab,48.79],
  [57.12,june.case,58.66],
  [67.18,june.seam,68.26]
] as const

// Collect light at the surface of the second cylinder. A widening
// reflection carries the camera through the glass to the test result.
function refraction(c:C,next:C,w:number,h:number,t:number,u:number){
  const [x,y]=lensCenter(w,h,t)
  const reach=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
  const radius=(u*.34+u*u*.78)*reach
  const bevel=Math.min(radius*.48,Math.min(w,h)*.079)
  if(!bevel)return
  const inner=radius-bevel,outer=radius+bevel
  next.save()
  next.globalCompositeOperation='destination-in'
  const g=next.createRadialGradient(x,y,inner,x,y,outer)
  g.addColorStop(0,'#000');g.addColorStop(.51,'#0008');g.addColorStop(1,'#0000')
  next.fillStyle=g;next.fillRect(0,0,w,h)
  next.restore()
  c.drawImage(next.canvas,0,0)
  c.save();c.globalCompositeOperation='screen'
  const glass=c.createRadialGradient(x,y,inner,x,y,outer)
  glass.addColorStop(0,'#10576300');glass.addColorStop(.37,'#39b5d02e')
  glass.addColorStop(.62,'#cbffe973');glass.addColorStop(1,'#107c7e00')
  c.fillStyle=glass;c.fillRect(0,0,w,h)
  c.beginPath();c.arc(x,y,radius+.14*bevel,-.86*TAU,-.57*TAU)
  c.strokeStyle='#edfff8b1';c.lineWidth=bevel*.048;c.stroke()
  c.restore()
}

export class June{
  private c:C
  private composite?:C
  static async load(canvas:HTMLCanvasElement){
    const [previous,plates]=await Promise.all([May.load(canvas),juneArt()])
    return new June(canvas,previous,{...previous.newsroom,...plates})
  }
  constructor(private canvas:HTMLCanvasElement,private previous:May,private a:JuneArt){
    this.c=canvas.getContext('2d',{alpha:false})!
    prepareChip(a.chip)
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare();prepareChip(this.a.chip)}
  get playset(){return this.previous.playset}
  private draw(c:C,w:number,h:number,t:number,low:boolean,i:number){
    c.save()
    c.fillStyle='#081929';c.fillRect(0,0,w,h)
    shots[i](c,w,h,t,low,this.a)
    if(i===2&&!low&&t<48.96)afterglow(c,w,h,t)
    c.restore()
  }
  frameAt(time:number,low=false){
    const t=time-june.start
    if(t<0||(!low&&t===0)){this.previous.frameAt(time,low);return}
    this.previous.leaveInstrument(low)
    const {width:w,height:h}=this.canvas,c=this.c
    const i=t>=june.silicon?5:joins.findLastIndex(([,at,out])=>t>=(low?at:out))+1
    const join=joins[i]
    c.save()
    if(!low&&i===4){
      crossing(c,w,h,t,this.a.character.skyline,()=>this.draw(c,w,h,t,false,4),()=>this.draw(c,w,h,t,false,5))
    }else this.draw(c,w,h,t,low,i)
    if(!low&&join&&t>join[0]){
      const [from,at,to]=join,u=ease(from,to,t)
      if(this.composite?.canvas.width!==w||this.composite.canvas.height!==h)this.composite=sheet(w,h)
      const next=this.composite
      this.draw(next,w,h,t,false,i+1)
      if(at===june.case)refraction(c,next,w,h,t,u)
      else{
        c.save();c.globalAlpha=u;c.drawImage(next.canvas,0,0);c.restore()
        if(at===june.proof){
          const {x,y,main}=bezel(w,h,t)
          c.save();c.globalCompositeOperation='screen'
          c.globalAlpha=.49*pulse(t,35.03,.18)
          spot(c,x,y,main*1.53,main*1.53,'#ffc879','#f3a337b9','#faa43200')
          c.restore()
        }
      }
    }
    falloff(c,w,h)
    caption(c,w,h,t,low)
    c.restore()
  }
}
