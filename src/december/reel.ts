import {type C,type Art,stage} from './stage.ts'
import {loadCels,scene} from '../overture/stream.ts'
import {November} from '../november/reel.ts'
import {start,at} from './timing.ts'
import {groups,stock} from './media.ts'
import {type Shot,project,layer} from './projection.ts'
import {opening} from './opening.ts'
import {Insert} from './feature.ts'
import {constants,jalapeno} from './measure.ts'
import {lyria} from './music.ts'
import {agents,glaze,forget} from './windows.ts'
import {espresso} from './brewer.ts'
import {grants,oversight} from './inquiry.ts'
import {bsd} from './arches.ts'
import {wedding} from './invitation.ts'
import {pretraining} from './railway.ts'
import {voyager} from './voyager.ts'
import {cosmos,develop,clearDisks} from './universe.ts'

export async function plates():Promise<Art>{
  const images=await Promise.all(Object.entries(groups).map(([path,keys])=>loadCels(path,keys)))
  return Object.assign({},...images)
}

export class December{
  private c:C
  private insert:Insert
  private joining=false
  private next=layer()
  private shots:Shot[]
  static async load(canvas:HTMLCanvasElement){
    const [previous,art]=await Promise.all([November.load(canvas),plates()])
    return new December(canvas,previous,art)
  }
  get playset(){return this.previous.playset}
  constructor(private canvas:HTMLCanvasElement,private previous:November,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.insert=new Insert(a)
    this.shots=[
      ['scanner',this.insert.scanner,0],['constants',constants,.19],['jalapeno',jalapeno,.2],
      ['lyria',lyria,.18],['agents',agents,.22],['espresso',espresso,.21],
      ['grants',grants,.184],['oversight',oversight,.205],['bsd',bsd,.19],
      ['wedding',wedding,.22],['pretraining',pretraining,.21],['voyager',voyager,.205],['cosmos',cosmos,.24]
    ]
    for(const item of stock){
      const pictures=item.names.map(n=>a[n])
      if(pictures.some(el=>!el))throw Error('Missing December art at '+item.start)
      scene(start+item.start,pictures)
    }
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    const t=time-start
    this.insert.ahead(t,this.canvas.width,this.canvas.height)
    if(t>=at.agents-2.1&&t<=at.espresso+.4)glaze()
    else forget()
    if(t>=at.cosmos-3)develop()
    else clearDisks()
  }
  frameAt(time:number,low=false){
    const t=time-start
    if(t<0){
      this.joining=t>=-1
      this.insert.release()
      this.previous.frameAt(time,low)
      return
    }
    if(t>1.2)this.joining=false
    if(t<at.astra-4||t>at.constants+.6)this.insert.release()
    const {width:w,height:h}=this.canvas,c=this.c
    const s=stage(c,w,h,t,this.a,low)
    c.save()
    if(t<at.astra)opening(s,this.joining,this.insert.draw)
    else if(t<at.scanner)this.insert.draw(s)
    else project(s,this.shots,()=>this.next(w,h))
    c.restore()
  }
}
