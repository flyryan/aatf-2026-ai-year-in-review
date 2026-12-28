import {type C,ease,mix,sheet,spot} from '../overture/paint.ts'
import {scene,streaming} from '../overture/stream.ts'
import {ahead} from '../overture/plates.ts'
import {falloff} from '../february/desk.ts'
import {June} from '../june/reel.ts'
import {june} from '../june/timing.ts'
import {signals,signalView} from '../june/signals.ts'
import {caption as juneCaption} from '../june/captions.ts'
import {julyArt,type JulyArt} from './art.ts'
import {july,leaving} from './timing.ts'
import {caption} from './captions.ts'
import {broadcast,departure,express,trainPose} from './express.ts'
import {highPoint,stadium} from './final.ts'
import {archive,archCentre} from './archive.ts'
import {prepareVault,releaseVault} from './vault.ts'
import {hall,outOfHall,prepareBrass,releaseBrass} from './armillary.ts'
import {city,ballparkAt,inkAt} from './letter.ts'
import {silicon,contactAt,waferAt} from './chip.ts'
import {pivot,returnTrip} from './return.ts'
import {launch} from './flock.ts'
import {reveal} from './frame.ts'
import {emptied,gone} from '../overture/kept.ts'

export class July{
  private c:C
  private second?:C
  private warm:(t:number)=>void
  static async load(canvas:HTMLCanvasElement){
    const [previous,plates]=await Promise.all([June.load(canvas),julyArt()])
    const a={...previous.railcar,...plates,game:previous.playset.board}
    return new July(canvas,previous,a)
  }
  constructor(private canvas:HTMLCanvasElement,private previous:June,private a:JulyArt){
    emptied(me=>{gone(me.second);me.second=undefined},this,'july')
    this.c=canvas.getContext('2d',{alpha:false})!
    const train=[a.engine,a.coach,a.waterfront]
    const pitch=[a.stadium,a.passenger]
    const archive=[a.locker,a.strongroom,a['door-front'],a['door-back']]
    const light=[a.rotunda,a['rotunda-crown'],a.armillary]
    const game=[a.game,a.plaster]
    // Start the next load before the first frame of each camera move.
    const mark=(t:number,images:HTMLImageElement[])=>scene(july.start+t,images)
    mark(0,[...train,a.listening,a['empty-keys'],a.sensor,a.meadow,a.coast,a.plaster])
    mark(1.2,train)
    mark(6.36,[...train,a.marquee])
    mark(13,[...train,a.marquee,...pitch])
    mark(15,pitch)
    scene(july.start+27,[...pitch,...archive],streaming?()=>{prepareVault(a)}:undefined)
    mark(29,archive)
    mark(34,[...archive,a.console])
    scene(july.start+49,[...archive,a.console,...light],streaming?()=>{prepareBrass(a.armillary)}:undefined)
    mark(51.55,light)
    mark(55.3,[...light,a.rooftops])
    mark(58.3,[a.rooftops])
    mark(62.4,[a.rooftops,a.foundry])
    mark(65,[a.foundry])
    mark(69.8,[a.foundry,...game])
    mark(72,game)
    scene(july.start+77.5,[...game,a.causeway,a.passenger],launch)
    this.warm=ahead([
      [0,15,...train],[6.4,15,a.marquee],[13,29,...pitch],
      [27,51.55,...archive],[34,51.55,a.console],[49,58.3,a.rotunda,a['rotunda-crown']],[55.3,65,a.rooftops],[62.4,72,a.foundry],
      [69.8,july.end,...game],[77.5,july.end,a.passenger],
      // August opens on the same painting, without a second copy of it.
      [77.5,july.end+7.03,a.causeway]
    ])
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(t:number){this.previous.prepareNext(t);this.warm(t-july.start)}
  get character(){return this.a.character}
  get playset(){return this.previous.playset}
  get windowSeat(){return this.a.passenger}
  private layer(w:number,h:number){
    if(this.second?.canvas.width!==w||this.second.canvas.height!==h)this.second=sheet(w,h)
    this.second.clearRect(0,0,w,h)
    return this.second
  }
  private enter(c:C,w:number,h:number,t:number){
    const q=ease(0,1.11,t)
    const last=june.end+t
    const v=signalView(w,h,last)
    const sx=(399-v.left)*v.k,sy=(196-v.top)*v.k
    const pose=trainPose(w,h,t,[sx,sy])
    const x=pose.nose+pose.post.x*pose.scale,y=pose.line+pose.post.y*pose.scale
    c.save();c.translate(x,y);c.scale(1+q*2.61,1+q*2.61);c.translate(-sx,-sy)
    signals(c,w,h,last,false,this.a)
    c.restore()
    const next=this.layer(w,h)
    express(next,w,h,t,this.a,pose)
    reveal(c,next,x,y,ease(.13,1.11,t)**1.55,.23)
    const glow=Math.sin(q*Math.PI)**2
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=.43*glow
    spot(c,x,y,w*.26,w*.26,'#fff4da','#ffcca572','#f66d0400')
    c.restore()
  }
  private paint(c:C,w:number,h:number,t:number,low:boolean){
    if(!low&&t<1.11){this.enter(c,w,h,t);return}
    if(t<(low?14:14.91)){
      departure(c,w,h,t,low,this.a)
      if(!low&&t>=13.35){
        const next=this.layer(w,h)
        stadium(next,w,h,t,false,this.a)
        broadcast(c,next,w,h,t)
      }
      return
    }
    if(t<(low?28:28.96)){
      stadium(c,w,h,t,low,this.a)
      if(!low&&t>=27.21){
        const next=this.layer(w,h)
        archive(next,w,h,t,false,this.a)
        reveal(c,next,...highPoint(w,h,t),ease(27.21,28.96,t)**1.32,.27)
      }
      return
    }
    if(t<(low?july.weights:51.34)){
      archive(c,w,h,t,low,this.a)
      if(!low&&t>=49.94){
        const next=this.layer(w,h)
        hall(next,w,h,t,false,this.a)
        reveal(c,next,...archCentre(w,h,t),ease(49.94,51.34,t)**1.18,.23)
      }
      return
    }
    if(t<(low?july.letter:leaving[1])){
      hall(c,w,h,t,low,this.a)
      if(!low&&t>=leaving[0]){
        const next=this.layer(w,h)
        city(next,w,h,t,false,this.a)
        const u=ease(...leaving,t)
        const [x,y]=outOfHall(w,h,t),[x1,y1]=ballparkAt(w,h,t)
        reveal(c,next,mix(x,x1,u),mix(y,y1,u),u**1.42,.27)
      }
      return
    }
    if(t<(low?64:64.84)){
      city(c,w,h,t,low,this.a)
      if(!low&&t>=62.62){
        const next=this.layer(w,h)
        silicon(next,w,h,t,false,this.a)
        const u=ease(62.62,64.84,t)
        const [x,y]=inkAt(w,h,t),[x1,y1]=contactAt(w,h,t)
        reveal(c,next,mix(x,x1,u),mix(y,y1,u),u**1.31,.174)
      }
      return
    }
    if(t<(low?71:71.96)){
      silicon(c,w,h,t,low,this.a)
      if(!low&&t>=69.8){
        const next=this.layer(w,h)
        returnTrip(next,w,h,t,false,this.a)
        const u=ease(69.8,71.96,t)
        const [x,y]=waferAt(w,h,t),[x1,y1]=pivot(w,h,t)
        reveal(c,next,mix(x,x1,u),mix(y,y1,u),u**1.5,.151)
      }
      return
    }
    returnTrip(c,w,h,t,low,this.a)
  }
  frameAt(time:number,low=false){
    const t=time-july.start
    if(t<13||t>52)releaseVault()
    if(t<27||t>58.3)releaseBrass()
    if(t<0||(!low&&t===0)){this.previous.frameAt(time,low);return}
    const {width:w,height:h}=this.canvas,c=this.c
    c.save()
    this.paint(c,w,h,t,low)
    falloff(c,w,h)
    if(t<.52&&!low){
      c.save();c.globalAlpha=1-ease(0,.49,t)
      juneCaption(c,w,h,june.end,false);c.restore()
    }
    caption(c,w,h,t,low)
    c.restore()
  }
}
