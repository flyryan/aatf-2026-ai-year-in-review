import {type C,ease,pulse,sheet,spot,TAU} from '../overture/paint.ts'
import {falloff} from '../february/desk.ts'
import {May} from '../may/reel.ts'
import {june,onFilm,railAt,windowOffset} from './timing.ts'
import {passingPier} from './camera.ts'
import {prepareSwitch,switchboard} from './switchboard.ts'
import {fleet} from './fleet.ts'
import {globe} from './globe.ts'
import {signals} from './signals.ts'
import {lowerShelf,indicator,oscilloscope,bearing} from './handoffs.ts'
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

const track=(t:number)=>t
const skyline=(t:number)=>t-windowOffset
const shots=[
  [switchboard,track],[station,railAt],[watch,railAt],[laboratory,railAt],[chart,railAt],
  [fleet,track],[globe,track],[factory,skyline],[chip,skyline],[signals,track]
] as const
// Joins belong to the outgoing shot. The train and board share a set
// and do not cut for the two intervening changes of headline.
const joins=[
  [8.19,june.launch,9.94],
  [onFilm(34.62),june.proof,onFilm(35.48)],
  [onFilm(47.14),june.lab,onFilm(48.79)],
  [onFilm(57.12),june.case,onFilm(58.66)],
  [68.19,june.fleet,69.73],
  [78.32,june.security,79.41],
  [89.23,june.seam,90.28],
  [100.25,june.silicon,104.48],
  [112.36,june.signals,113.38]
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
    prepareChip(a.chip);prepareSwitch(a.panel)
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare();prepareChip(this.a.chip)}
  get playset(){return this.previous.playset}
  private draw(c:C,w:number,h:number,t:number,low:boolean,i:number){
    c.save()
    c.fillStyle='#081929';c.fillRect(0,0,w,h)
    const [paint,clock]=shots[i]
    const at=clock(t)
    paint(c,w,h,at,low,this.a)
    if(paint===laboratory&&!low&&at<48.96)afterglow(c,w,h,at)
    c.restore()
  }
  frameAt(time:number,low=false){
    const t=time-june.start
    if(t<0||(!low&&t===0)){this.previous.frameAt(time,low);return}
    this.previous.leaveInstrument(low)
    const {width:w,height:h}=this.canvas,c=this.c
    const i=joins.findLastIndex(([,at,out])=>t>=(low?at:out))+1
    const join=joins[i]
    const current=()=>this.draw(c,w,h,t,low,i)
    const following=()=>this.draw(c,w,h,t,low,i+1)
    c.save()
    if(low||!join||t<=join[0])current()
    else{
      const [from,at,to]=join,p=(t-from)/(to-from),u=ease(from,to,t)
      if(at===june.launch)passingPier(c,w,h,p,current,following)
      else if(at===june.fleet)lowerShelf(c,w,h,u,current,following)
      else if(at===june.silicon)crossing(c,w,h,skyline(t),this.a.character.skyline,current,following)
      else{
        current()
        if(this.composite?.canvas.width!==w||this.composite.canvas.height!==h)this.composite=sheet(w,h)
        const next=this.composite
        this.draw(next,w,h,t,false,i+1)
        if(at===june.case)refraction(c,next,w,h,railAt(t),u)
        else if(at===june.security)indicator(c,next,w,h,t,u)
        else if(at===june.seam)bearing(c,next,w,h,t,u)
        else if(at===june.signals)oscilloscope(c,next,w,h,t,u)
        else{
          c.save();c.globalAlpha=u;c.drawImage(next.canvas,0,0);c.restore()
          if(at===june.proof){
            const q=railAt(t),{x,y,main}=bezel(w,h,q)
            c.save();c.globalCompositeOperation='screen'
            c.globalAlpha=.49*pulse(q,35.03,.18)
            spot(c,x,y,main*1.53,main*1.53,'#ffc879','#f3a337b9','#faa43200')
            c.restore()
          }
        }
      }
    }
    falloff(c,w,h)
    caption(c,w,h,t,low)
    c.restore()
  }
}
