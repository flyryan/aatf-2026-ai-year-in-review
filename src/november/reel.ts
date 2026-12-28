import {type C,ease} from '../overture/paint.ts'
import {loadCels,scene,spread,streaming,type PaintBreak} from '../overture/stream.ts'
import {falloff} from '../february/desk.ts'
import {alpha} from '../august/stage.ts'
import {October} from '../october/reel.ts'
import {images} from '../riemann/art.ts'
import {approach} from '../riemann/river.ts'
import {bookFeature,city,excerpt} from './feature.ts'
import type {Art} from './art.ts'
import {start,at,presentation,stageTime} from './timing.ts'
import {headline} from './captions.ts'
import {freeze} from './cards.ts'
import {assets as bench,shots as opening,drawWorkshop} from './workshop/index.ts'
import {assets as crossing,shots as middle,drawCrossing} from './crossing/index.ts'
import {assets as sprint,shots as ending,drawFinale,prepareFinale,leaveCity,clearCourse} from './finale/index.ts'
import {unpack} from './crossing/exchange.ts'
import {prepareWhirl,releaseWhirl} from './finale/whirl.ts'
import {warmStar,clearStar} from './finale/star.ts'
import {prepareCourse} from './finale/course.ts'
import {papers,dated} from './finale/calendar.ts'
import {globe} from './finale/orbit.ts'
import {weave} from '../june/earth.ts'
import flight from '../../art/november/flight.json' with {type:'json'}

async function plates():Promise<Art>{
  // One registration per actual file, even when the pub, the Earth or
  // the desktop reappear. A hosted viewer fetches only the coming shots.
  const sets=[bench,crossing,sprint,{riemann:[...images,'numberphile']}]
  const all=new Map<string,Set<string>>()
  for(const group of sets)for(const [folder,names] of Object.entries(group)){
    const set=all.get(folder)??new Set<string>()
    for(const name of names)set.add(name)
    all.set(folder,set)
  }
  if(!streaming)await excerpt.clip.prepare()
  return Object.assign({},...await Promise.all(Array.from(all,([folder,names])=>loadCels(folder,[...names]))))
}

export class November{
  private c:C
  private feature:ReturnType<typeof bookFeature>
  private joining=false
  private inFeature=false
  private warm:(t:number)=>void
  static async load(canvas:HTMLCanvasElement){
    const [previous,art]=await Promise.all([October.load(canvas),plates()])
    return new November(canvas,previous,art)
  }
  get playset(){return this.previous.playset}
  constructor(private canvas:HTMLCanvasElement,private previous:October,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    const course=(pause?:PaintBreak)=>spread(prepareCourse(a),pause)
    const register=(t:number,names:string[])=>{
      const frames=names.map(name=>a[name])
      if(frames.some(el=>!el))throw Error('Missing November art at '+t)
      scene(start+presentation(t),frames,names.includes('headland')?course:undefined)
    }
    this.warm=unpack(a)
    // The return to the desk is part of the flight out of Riemann.
    for(const [s,names] of Object.entries({...opening,...middle}))if(presentation(+s)<at.riemann)register(+s,names)
    this.feature=bookFeature(canvas,a)
    for(const [s,names] of Object.entries(ending)){
      if(presentation(+s)===at.unforced){
        register(+s,[...city,...names])
        register(flight.night,names)
      }else register(+s,names)
    }
  }
  resize(w:number,h:number){
    this.previous.resize(w,h)
    this.feature.resize(w,h)
  }
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    const t=time-start
    this.warm(t)
    if(t>=at.riemann&&t<at.unforced)this.feature.ahead(t)
    if(t>=at.unforced-3&&t<at.horizon+.6)prepareWhirl()
    else releaseWhirl()
    if(t>=at.kepler-2.4&&t<at.orbit+.2)warmStar()
    else clearStar()
    prepareFinale(this.canvas.width,this.canvas.height,t)
    const s=stageTime(t)
    if(s>globe-2&&s<globe+3)weave.step('')
    if(s>dated.from-2&&s<dated.to)papers.step('')
    else papers.clear()
  }
  // For a jump forwards out of November. Its own frames see to every other way out.
  leave(){
    if(this.inFeature)this.feature.dispose()
    this.inFeature=false
    clearCourse()
  }
  frameAt(time:number,low=false){
    const t=time-start,{width:w,height:h}=this.canvas,c=this.c
    const picture=low?freeze(t):t,s=stageTime(picture)
    const live=t>=at.riemann&&(low?t<at.unforced:s<flight.night)
    // Clear the cached reduced frame on a direct jump back to the same
    // shot from another month. Otherwise the other month stays on screen.
    if(live&&!this.inFeature)this.feature.resize(w,h)
    if(!live&&this.inFeature)this.feature.dispose()
    this.inFeature=live
    if(t<at.unforced)clearCourse()
    if(t<0){
      this.joining=t>=-1
      this.previous.frameAt(time,low)
      return
    }
    if(t>1.2)this.joining=false
    if(t>=at.riemann&&t<at.unforced){
      // Follow the beacon a beat before the new story. The final horn
      // phrase still has room to finish under the camera move.
      if(low||t<at.unforced-1)this.feature.draw(t,low)
      else leaveCity(c,w,h,s,part=>this.feature.draw(t,false,part))
      return
    }
    c.save()
    if(t<at.hydrogen)drawWorkshop(c,w,h,t,this.a,low)
    else if(t<at.riemann)drawCrossing(c,w,h,picture,this.a,low)
    else{
      if(live)leaveCity(c,w,h,s,part=>this.feature.draw(t,false,part))
      drawFinale(c,w,h,picture,this.a,low)
    }
    const shade=t<at.riemann?1-ease(at.riemann-approach,at.riemann-.82,t):ease(stageTime(at.unforced),flight.night,s)
    alpha(c,low?1:shade,()=>falloff(c,w,h))
    headline(c,w,h,t,low,this.joining)
    c.restore()
  }
}
