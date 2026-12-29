import {type C,type Art,stage} from './stage.ts'
import {lettered,loadCels,scene,streaming,drawnWhen} from '../overture/stream.ts'
import moments from '../overture/drawn.json' with {type:'json'}
import type {Paints} from '../overture/paint.ts'
import {November} from '../november/reel.ts'
import {start,at,cutAt,land,fade} from './timing.ts'
import {groups,stock,typeset,faces,unpack} from './media.ts'
import {type Shot,project,layer} from './projection.ts'
import {opening} from './opening.ts'
import {lay,strike as clearTable} from './ledger.ts'
import {Insert,early} from './feature.ts'
import {Guest} from './guest.ts'
import {Opus} from '../opus/film.ts'
import {Astra} from '../astra/feature.ts'
import {constants,jalapeno} from './measure.ts'
import {lyria} from './music.ts'
import {agents,glaze,forget} from './windows.ts'
import {espresso} from './brewer.ts'
import {grants,oversight} from './inquiry.ts'
import {bsd} from './arches.ts'
import {wedding} from './invitation.ts'
import {pretraining} from './railway.ts'
import {platform} from './platform.ts'
import {voyager} from './voyager.ts'
import {cosmos,develop,clearDisks} from './universe.ts'
import {vote,wire,unwire} from './vote.ts'
import {metr,rehearse,build,strike} from './metr.ts'
import {ahead as fit,strike as unfit} from './locks.ts'
import {thousands,furnish,clearOut} from './thousands.ts'
import {slowdown} from './slowdown.ts'

type Stills=ConstructorParameters<typeof Astra>[2]
const lettering=async()=>{await lettered(faces)}
export async function plates():Promise<Art>{
  const images=await Promise.all(Object.entries(groups).map(([path,keys])=>loadCels(path,keys)))
  if(!streaming)await lettering()
  return Object.assign({},...images)
}

export class December{
  private c:C
  private insert:Insert
  private guest:Guest
  private joining=false
  private low=false
  private next=layer()
  private warm:(t:number)=>void
  private shots:Shot[]
  static async load(canvas:HTMLCanvasElement){
    drawnWhen(moments)
    const [previous,art]=await Promise.all([November.load(canvas),plates()])
    return new December(canvas,previous,art)
  }
  get playset(){return this.previous.playset}
  constructor(private canvas:HTMLCanvasElement,private previous:November,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.insert=new Insert(a,(frame,art)=>new Astra(frame,art as Paints,art as Stills))
    this.guest=new Guest(a,(frame,art)=>new Opus(frame,art,platform(art)))
    this.shots=[
      ['scanner',this.insert.scanner,0],['constants',constants,.19],['jalapeno',jalapeno,.2],
      ['lyria',lyria,fade.lyria],['agents',agents,fade.agents],['espresso',espresso,.21],
      ['grants',grants,.184],['oversight',oversight,0],['bsd',bsd,.19],
      ['wedding',wedding,fade.wedding],['pretraining',pretraining,0],['voyager',voyager,.205],['cosmos',cosmos,.24],
      ['vote',vote,0],['metr',metr,0],['thousands',thousands,.2],['slowdown',slowdown,.2]
    ]
    this.warm=unpack(a)
    for(const item of stock){
      const pictures=item.names.map(n=>a[n])
      if(pictures.some(el=>!el))throw Error('Missing December art at '+item.start)
      scene(start+item.start,pictures,typeset(item.names)?lettering:undefined)
    }
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    const t=time-start
    this.insert.ahead(t,this.canvas.width,this.canvas.height)
    this.guest.ahead(t,this.canvas.width,this.canvas.height)
    this.warm(t)
    if(t<at.hearing-1||t>at.hearing+3)clearTable()
    // The picture card of reduced motion shows the binder only.
    else if(!this.low)lay({...stage(this.c,this.canvas.width,this.canvas.height,t-at.hearing,this.a)})
    // From when the pictures for it are there (media.ts).
    if(t>=at.locks-2.6&&t<at.edit+.3)fit(stage(this.c,this.canvas.width,this.canvas.height,t-at.locks,this.a))
    else unfit()
    // The towers of December 15 come back for the last stories.
    if(t>=at.agents-2.1&&t<=at.espresso+.4||t>=at.metr-2.1&&t<=at.slowdown+.4)glaze(1)
    else forget()
    // The run of the hundred lights takes most of a second to work out. It is
    // kept, and a slow device has twelve seconds for it.
    if(t>=at.metr-12)rehearse()
    // From when the bitmaps of both stones are there (media.ts).
    if(t>=at.metr-1.45&&t<at.thousands+.3)build(this.a)
    else strike()
    if(t>=at.cosmos-3&&t<at.vote+1.25)develop()
    else clearDisks()
    if(t>=at.vote-1.9&&t<at.metr)wire(this.a,t-at.vote)
    else unwire()
    if(t>=at.thousands-2.5&&t<at.slowdown+.6)furnish()
    else clearOut()
  }
  frameAt(time:number,low=false){
    const t=land(time-start)
    this.low=low
    if(t<0){
      this.joining=t>=-1
      this.insert.release()
      this.guest.release()
      this.previous.frameAt(time,low)
      return
    }
    this.previous.leave()
    if(t>1.2)this.joining=false
    if(t<early||t>at.constants+.6)this.insert.release()
    this.guest.settle(t)
    const {width:w,height:h}=this.canvas,c=this.c
    const s=stage(c,w,h,t,this.a,low)
    c.save()
    const cut=cutAt(t)
    if(cut==='opening')opening(s,this.joining,this.insert.draw)
    else if(cut==='astra')this.insert.draw(s)
    else if(cut==='opus')this.guest.draw(s)
    else{
      project(s,this.shots,()=>this.next(w,h),false,t>=at.pretraining&&t<at.voyager-1?this.guest:undefined)
    }
    c.restore()
  }
}
