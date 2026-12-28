import {type C,type Point,ease,mix,sheet} from '../overture/paint.ts'
import {loadCels,scene,streaming,type PaintBreak} from '../overture/stream.ts'
import {slowly,breath,type Step} from '../overture/shaders.ts'
import {ahead} from '../overture/plates.ts'
import {falloff} from '../february/desk.ts'
import {reveal} from '../july/frame.ts'
import {August} from '../august/reel.ts'
import {flare,wipe} from '../august/stage.ts'
import {type Shot,type Art,rooms} from './art.ts'
import {Feature,cels} from './feature.ts'
import {Library,building} from './library.ts'
import {openingFlow} from './flow-map.ts'
import {scattering} from './particles.ts'
import {start,at,cuts,current,overlap,revealAt,still,end} from './timing.ts'
import {headline} from './captions.ts'
import {londonView,prepareThames,releaseThames} from './flyover.ts'
import {again,emptied,gone,passed} from '../overture/kept.ts'
import {fly,station} from './flight.ts'
import {bridge,bridgePoint} from './bridge.ts'
import {accord,firstMark,seal} from './accord.ts'
import {city,sunPoint} from './city.ts'
import {tidy,target,lid} from './kitchen.ts'
import {hearings,session,proposal} from './records.ts'
import {disclosure,notice} from './registry.ts'
import {discover,nucleus} from './glass.ts'
import {library,doorway,bank} from './papers.ts'
import {slow,rising,escape,needle,dome,loop,firstPane,firefly} from './carriage.ts'
import {recording,hub} from './recording.ts'
import {folio,leaf,margin} from './fermat.ts'

const shots:Shot[]=[fly,fly,fly,bridge,folio,()=>{},recording,slow,rising,escape,library,library,library,discover,hearings,disclosure,tidy,accord,city,city]

export class September{
  private c:C
  private second?:C
  private proof?:Feature
  private built?:Promise<void>
  private warm:(t:number)=>void
  private joining=false
  static async load(canvas:HTMLCanvasElement){
    const [previous,art,feature]=await Promise.all([
      August.load(canvas,(c,w,h,t,low)=>londonView(c,w,h,t-93,plates,low)),rooms(),loadCels('september',cels)])
    const plates:Art={clinic:previous.clinic,...previous.playset,...art,...feature}
    return new September(canvas,previous,plates)
  }
  get playset(){return this.previous.playset}
  constructor(private canvas:HTMLCanvasElement,private previous:August,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    // After a stop it would go on without WebGL. It is built anew instead.
    emptied(me=>{me.forget();me.second=undefined},this)
    passed(me=>{me.proof?.rest();gone(me.second);me.second=undefined},this,'september')
    const p=previous.character
    const water=[a.river,a.tide,a.wharf,a.belfry],flight=[...water,a.whale,a.updraft],clouds=[a.updraft,a.sorting]
    const actor=[a.witness,a.portrait,a.coat,a.paw]
    const entries=[[...water,a.balustrade],flight,clouds,[a.board,a.plaster],[a.folio],
      [a.stack,a.dome,a.emissary,p.head,p.tail,p.torso,p.arm,p.studio,p['studio-phone'],p.desk,p.stock,p.crest,p.trendai],
      [a.monitor,a.saloon,a.magnetic],[a.cab],[a.tower],[a.cage,a.emissary],[a.school],[a.school],[a.school],
      [a.transcriptase,a.accessory],[a.council],[a.registry],[a.kitchen,a.android,a.grocer],[a.vellum],[a.city,a.ward],[a.city,a.ward,a.nightwatch]]
    // Replace August's window view while the patient's last line is still
    // visible. One camera draws the entire flight, including direct seeks.
    const ready=streaming?(pause?:PaintBreak)=>prepareThames(a,pause):undefined
    scene(start-3.26,[a.clinic,...entries[0]],ready)
    scene(start,entries[0],ready)
    scene(start+5.75,flight,ready)
    scene(start+11.71,[...flight,...clouds])
    scene(start+14.1,clouds)
    entries.forEach((images,i)=>{
      if(i<3)return
      const t=start+cuts[i]
      if(i===5){
        // The desk and the library can run before the four character
        // sheets on the far side of the water have been requested.
        const prepare=streaming?this.build:undefined
        scene(t,images,prepare,t-10)
        scene(t+28.45,[...images,...actor],prepare)
      }else if(overlap[i]){
        scene(t-overlap[i]-.05,[...entries[i-1],...images])
        scene(t+overlap[i]+.05,images)
      }else scene(t,images)
    })
    this.warm=ahead([...entries.map((pictures,i):[number,number,...HTMLImageElement[]]=>[
      cuts[i]-overlap[i],(cuts[i+1]??end)+(overlap[i+1]??0),...pictures]),
      [-3.26,6.6,...water,a.balustrade],[11.71,14.2,...clouds]])
  }
  private feature(library?:Library){
    if(!this.proof){
      this.proof=new Feature(this.canvas,this.previous.character,this.a,library)
      this.proof.resize(this.canvas.width,this.canvas.height)
      again(()=>this.forget())
    }
    return this.proof
  }
  private forget(){this.proof?.dispose();this.proof=this.built=undefined}
  // Two scenes ask for this. The first one does the work. A jump can also
  // ask for a frame before it is finished.
  private build=(pause?:PaintBreak)=>this.built??=slowly(this.steps(),pause)
  private *steps():Generator<Step>{
    openingFlow()
    yield 'work'
    for(const _ of scattering())yield 'work'
    // A jump can ask for a frame in between. It gets a library of its own, whole.
    let shelves:Library|undefined
    const work=building(this.a.stack)
    while(!this.proof&&!shelves){
      const {done,value}=work.next()
      if(done)shelves=new Library(this.a.stack,value)
      yield 'work'
    }
    const proof=this.feature(shelves)
    yield 'work'
    yield* proof.steps()
  }
  resize(w:number,h:number){this.previous.resize(w,h);this.proof?.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    const t=time-start
    this.warm(t)
    if(t>14||t< -21)releaseThames()
    if(!streaming&&t>=-6&&t<0)void prepareThames(this.a,breath)
    if(!streaming&&t>at.navier-8&&t<at.audio)void this.build(breath)
    this.proof?.prepareNext(t-at.navier)
  }
  private layer(w:number,h:number){
    if(this.second?.canvas.width!==w||this.second.canvas.height!==h)this.second=sheet(w,h)
    this.second.clearRect(0,0,w,h)
    return this.second
  }
  private scene(w:number,h:number,t:number,low:boolean){
    const c=this.c,a=this.a
    const i=current(t)
    if(low){shots[i](c,w,h,still[i],a,true);return}
    const next=t<cuts[i]+overlap[i]?i:i+1
    const from=revealAt[next],to=cuts[next]+overlap[next]
    if(!overlap[next]||t<=from||t>=to){shots[i](c,w,h,t,a,false);return}
    const layer=this.layer(w,h)
    shots[next-1](c,w,h,t,a,false)
    shots[next](layer,w,h,t,a,false)
    const p=(t-from)/(to-from),u=ease(0,1,p)
    function iris([x,y]:Point,[xx,yy]:Point,power=.23){
      const X=mix(x,xx,u),Y=mix(y,yy,u)
      reveal(c,layer,X,Y,u**1.42,.197)
      flare(c,X,Y,.209*Math.min(w,h),'#ffecb5',power*Math.sin(Math.PI*u)**2)
    }
    switch(next){
      case 3:iris(station(w,h,t),bridgePoint(w,h,t),.45);break
      case 4:iris(bridgePoint(w,h,t),margin(w,h,t));break
      case 7:iris(hub(w,h,t),needle(w,h,t),.18);break
      case 8:iris(needle(w,h,t),firstPane(w,h,t),.17);break
      case 9:iris(dome(w,h,t),loop(w,h,t),.1);break
      case 10:iris(firefly(w,h,t),doorway(w,h,t),.5);break
      case 13:iris(bank(w,h),nucleus(w,h,t),.32);break
      case 14:iris(nucleus(w,h,t),session(w,h,t),.097);break
      case 15:iris(proposal(w,h,t),notice(w,h,t),.058);break
      case 16:iris(notice(w,h,t),target(w,h,t),.16);break
      case 17:iris(lid(w,h,t),firstMark(w,h,t),.17);break
      case 18:iris(seal(w,h,t),sunPoint(w,h,t),.39);break
      default:wipe(c,layer,p,1,-.18)
    }
  }
  frameAt(time:number,low=false){
    const t=time-start
    if(t<at.navier||t>=at.audio)this.proof?.invalidate()
    if(t<0){this.joining=t>=-1;this.previous.frameAt(time,low);return}
    if(t>1.2)this.joining=false
    const {width:w,height:h}=this.canvas,c=this.c
    if(t>=at.navier&&t<at.audio){
      this.feature().frameAt(t-at.navier,low)
    }else{
      c.save()
      this.scene(w,h,t,low)
      falloff(c,w,h)
      const joining=this.joining&&!low
      headline(c,w,h,t,low,joining)
      c.restore()
    }
    if(!low){
      leaf(c,w,h,t,at.navier)
      leaf(c,w,h,t,at.audio,true)
    }
  }
}
