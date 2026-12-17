import {type C,ease,sheet} from '../overture/paint.ts'
import {falloff} from '../february/desk.ts'
import {April,length as start} from '../april/reel.ts'
import {caption as previousCaption} from '../april/captions.ts'
import {may,starts} from './timing.ts'
import {type Art,mayArt} from './art.ts'
import {documents} from './desk.ts'
import {colossus,funding} from './colossus.ts'
import {prepareWinter,winter} from './winter.ts'
import {compass} from './compass.ts'
import {hall,lamps} from './hall.ts'
import {workflows} from './workflows.ts'
import {caption} from './captions.ts'
import {tiltAt} from './pins.ts'

export {length} from './timing.ts'
const cuts=[0,0,.71,.61,.64,.81,.65,.59]

export class May{
  private c:C
  private composite?:C
  private onBoard=0
  private low=false
  private manual?:number
  private active=false
  private slider=document.querySelector<HTMLInputElement>('#tilt input')
  static async load(canvas:HTMLCanvasElement){
    const [april,plates]=await Promise.all([April.load(canvas),mayArt()])
    return new May(canvas,april,{...april.newsroom,...plates})
  }
  constructor(private canvas:HTMLCanvasElement,private previous:April,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    const slider=this.slider
    if(!slider)return
    slider.oninput=()=>{
      this.manual=slider.valueAsNumber
      this.frameAt(start+this.onBoard,this.low)
    }
    slider.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))e.stopPropagation()
    }
    // A paused frame is not repainted by the film clock. Only refresh
    // it when the viewer can actually work with the instrument.
    const observe=new MutationObserver(()=>{
      if(this.onBoard)this.frameAt(start+this.onBoard,this.low)
    })
    observe.observe(document.body,{attributes:true,attributeFilter:['data-state']})
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare();prepareWinter(this.a);lamps(this.a)}
  get playset(){return this.previous.playset}
  private instrument(t:number,low:boolean){
    const slider=this.slider
    if(!slider)return
    const show=t>=44.08&&t<51.98
    const active=show&&document.body.dataset.state==='paused'
    if(active!==this.active){
      this.active=active
      document.getElementById('tilt')!.hidden=!active
    }
    if(!active||this.onBoard!==t)this.manual=undefined
    this.onBoard=show?t:0
    this.low=low
    if(!active)return
    this.manual??=low?(t<48.05?0:30):Math.round(tiltAt(t)*10)/10
    const angle=this.manual
    slider.value=String(angle)
    const pairs=this.manual===30?9:7
    slider.setAttribute('aria-valuetext',angle+' degrees, '+pairs+' pairs one unit apart')
    document.querySelector('#tilt output')!.textContent=angle+'°'
  }
  private paint(c:C,w:number,h:number,t:number,low:boolean,i:number){
    const age=t-starts[i],a=this.a
    c.fillStyle='#081929';c.fillRect(0,0,w,h)
    if(i<=1)documents(c,w,h,t,low,a)
    else if(i===2)colossus(c,w,h,age,low,a)
    else if(i===3)winter(c,w,h,Math.max(0,age),low,a)
    else if(i===4)compass(c,w,h,t,low,a,this.manual)
    else if(i===5)hall(c,w,h,age,low,a)
    else if(i===6)funding(c,w,h,age,low,a)
    else workflows(c,w,h,Math.max(0,age),low,a)
  }
  frameAt(time:number,low=false){
    const t=time-start
    this.instrument(t,low)
    if(t<0){this.previous.frameAt(time,low);return}
    const {width:w,height:h}=this.canvas,c=this.c
    const i=starts.findLastIndex(at=>at<=t)
    // Share the desk across the first two shots. At other cuts composite
    // two fully opaque frames, then add the single live caption layer.
    const b=t<starts[i]+cuts[i]?i:t>starts[i+1]-cuts[i+1]?i+1:0
    c.save()
    if(!low&&b){
      const k=ease(starts[b]-cuts[b],starts[b]+cuts[b],t)
      this.paint(c,w,h,t,low,b-1)
      if(this.composite?.canvas.width!==w||this.composite.canvas.height!==h)this.composite=sheet(w,h)
      const next=this.composite
      next.save()
      this.paint(next,w,h,t,low,b)
      next.restore()
      c.save();c.globalAlpha=k;c.drawImage(next.canvas,0,0);c.restore()
    }else this.paint(c,w,h,t,low,i)
    falloff(c,w,h)
    if(!low&&t<.58){
      c.save();c.globalAlpha=1-ease(0,.58,t)
      previousCaption(c,w,h,start,false);c.restore()
    }
    caption(c,w,h,t,low,this.manual)
    c.restore()
  }
}
