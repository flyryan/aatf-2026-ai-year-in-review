import {type C,ease,mix,sheet} from '../overture/paint.ts'
import {scene} from '../overture/stream.ts'
import {ahead} from '../overture/plates.ts'
import {falloff} from '../february/desk.ts'
import {July} from '../july/reel.ts'
import {july} from '../july/timing.ts'
import {caption as julyCaption} from '../july/captions.ts'
import {reveal} from '../july/frame.ts'
import {augustArt,type AugustArt} from './art.ts'
import {august,cues,marks} from './timing.ts'
import {caption} from './captions.ts'
import {type Shot,alpha,flare,wipe} from './stage.ts'
import {eye,orbit,prepareOrbit,mist,rider} from './orbit.ts'
import {almanac,meridian,pin,preparePaper,releasePaper} from './almanac.ts'
import {phone,toChart,work} from './window.ts'
import {through as throughScreen} from './passage.ts'
import {boards,ringOut,fromGrid} from './board.ts'
import {astra,vanishing} from './constellation.ts'
import {editor,hub,loadReel} from './projector.ts'
import {watermark} from './wordmark.ts'
import {race,visor,record} from './race.ts'
import {chip,die,pinOut} from './chronograph.ts'
import {network,signal} from './inquiry.ts'
import {sight,lamp,type WindowView} from './vision.ts'

const stills=[4.52,10.6,18.61,24.3,29.12,36.1,43.3,49.87,55.56,64.42,69.85,76.16,83.6,89.5,92.94]
// The two puzzle results share one continuous shot.
const cuts=marks.filter(v=>v!==august.end&&v!==august.arc&&v!==august.patient)
const ranges=[0,1.03,.95,.85,.84,1.18,.93,.91,.89,.97,.92,.97,1.1]
const shots:Shot[]=[astra,orbit,almanac,meridian,editor,phone,work,watermark,boards,race,chip,network,sight]

export class August{
  beyond?:WindowView
  private c:C
  private second?:C
  private fromJuly=false
  private warm:(t:number)=>void
  static async load(canvas:HTMLCanvasElement){
    const [previous,plates]=await Promise.all([July.load(canvas),augustArt()])
    return new August(canvas,previous,{...plates,...previous.playset,passenger:previous.windowSeat})
  }
  constructor(private canvas:HTMLCanvasElement,private previous:July,private a:AugustArt){
    this.c=canvas.getContext('2d',{alpha:false})!
    const flight=[a.cyclone,a.earth,a.passenger]
    const entries=[[a.causeway,a.passenger],flight,[a.calendar],[a.ring],[a.editor,a.skylight],
      [a.cloudport,a.skylight,a.handset,a.interpreter,a.wave],[],[a.tray],[a.arcade,a.board,a.plaster],[a.track],[a.chronograph],
      [a.isolation],[a.clinic,a.thames,a.lookout]]
    // A direct visit starts above the viaduct. The preceding landscape
    // is already available when the train actually comes from July.
    scene(august.start,entries[0])
    const prepare=new Map<Shot,()=>void>([[orbit,prepareOrbit],[almanac,preparePaper],[editor,loadReel]])
    entries.forEach((images,i)=>{
      if(!i)return
      const prep=prepare.get(shots[i])
      const t=august.start+cuts[i]
      scene(t-ranges[i]-.04,[...entries[i-1],...images],prep)
      scene(t+ranges[i]+.04,images,prep)
    })
    this.warm=ahead(entries.map((images,i)=>[cuts[i]-ranges[i],(cuts[i+1]??august.end)+(ranges[i+1]??0),...images]))
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(t:number){this.previous.prepareNext(t);this.warm(t-august.start)}
  get character(){return this.previous.character}
  get london(){return {thames:this.a.thames,lookout:this.a.lookout,clinic:this.a.clinic}}
  get playset(){return this.previous.playset}
  private layer(w:number,h:number){
    if(this.second?.canvas.width!==w||this.second.canvas.height!==h)this.second=sheet(w,h)
    this.second.clearRect(0,0,w,h)
    return this.second
  }
  private paint(c:C,w:number,h:number,t:number,low:boolean){
    const a=this.a
    const next=cuts.findIndex((cut,i)=>i>0&&t<cut+(low?0:ranges[i]))
    // The glass fills the frame at the seam. Render one camera here,
    // including on a seek, so there is never a double skyline.
    if(cuts[next]===august.sign){
      const active=t<(low?august.sign:throughScreen)?editor:phone
      active(c,w,h,t,a,low)
      return
    }
    if(this.fromJuly&&!low&&t<1.8){
      this.previous.landscape(t,false)
      const layer=this.layer(w,h)
      astra(layer,w,h,t,a,false)
      alpha(c,ease(.11,1.56,t),()=>c.drawImage(layer.canvas,0,0))
      mist(c,w,h,t)
    }else if(next<0)sight(c,w,h,t,a,low,this.beyond)
    else shots[next-1](c,w,h,t,a,low)
    // Hold the passenger and the sill together as the storm fills the
    // window. The same circular reveal takes both into the station.
    if(!low&&t>cues.zoom+.15&&t<cues.tray)fromGrid(c,this.layer(w,h),w,h,t,a)
    if(next===2)rider(c,w,h,t,a.passenger,low)
    if(next===-1||low||t<=cuts[next]-ranges[next])return
    const layer=this.layer(w,h)
    shots[next](layer,w,h,t,a,false)
    const p=.5+.5*(t-cuts[next])/ranges[next],u=ease(0,1,p)
    function through([x,y]:number[],[endX,endY]:number[],light=0){
      const xx=mix(x,endX,u),yy=mix(y,endY,u)
      reveal(c,layer,xx,yy,u**1.34,.218)
      if(light)flare(c,xx,yy,.255*Math.min(w,h),'#ffecb3',Math.sin(Math.PI*u)**2*light)
    }
    switch(next){
      case 1: through(vanishing(w,h,t),eye(w,h,t),.23); break
      case 2: reveal(c,layer,...eye(w,h,t),u**1.28,.23);break
      case 3: wipe(c,layer,p,1,.07);break
      case 4: through(pin(w,h,t),hub(w,h,t),.5);break
      case 6: toChart(c,layer,w,h,t);break
      case 7: wipe(c,layer,p,1,-.04);break
      case 8: wipe(c,layer,p,-1,-.22);break
      case 9: ringOut(c,layer,w,h,t);break
      case 10: through(visor(w,h,t),die(w,h,t),.49);break
      case 11: through(pinOut(w,h,t),signal(w,h,t));break
      case 12: through(signal(w,h,t),lamp(w,h,t),.32);break
    }
  }
  frameAt(time:number,low=false){
    const t=time-august.start
    if(t< -3||t>21.2)releasePaper()
    if(t<0){
      this.fromJuly=t>=-1.8
      this.previous.frameAt(time,low)
      return
    }
    if(t>=1.8)this.fromJuly=false
    if(this.fromJuly&&!low&&t===0){this.previous.frameAt(time,false);return}
    const {width:w,height:h}=this.canvas,c=this.c
    c.save()
    const moment=low?stills[marks.slice(0,-1).findLastIndex(v=>t>=v)]:t
    this.paint(c,w,h,moment,low)
    if(moment<cuts[1]+(low?0:ranges[1]))rider(c,w,h,moment,this.a.passenger,low)
    falloff(c,w,h)
    if(this.fromJuly&&!low&&t<.52)alpha(c,1-ease(0,.49,t),()=>julyCaption(c,w,h,july.end,false))
    caption(c,w,h,t,low)
    if(t>=august.race&&t<august.chip)record(c,w,h,moment,low)
    c.restore()
  }
}
