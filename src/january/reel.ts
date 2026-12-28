import {type C,type Paints,stops} from '../overture/paint.ts'
import {notebook} from '../previously/timeline.ts'
import {Film,loadArt} from '../overture/film.ts'
import {dim,lamps} from '../overture/far-arm.ts'
import {type PaintBreak,loadCels,scene,spread,streaming} from '../overture/stream.ts'
import {Paper} from '../overture/paper.ts'
import {Proof} from './proof.ts'
import {flight,shine} from './flight.ts'
import {Squadron} from './planes.ts'
import {Coast} from './coast.ts'
import {drawMars,pinHead} from './mars.ts'
import {active,approach,ball} from '../february/handoff.ts'
import {captions} from './captions.ts'

const plates=['newsroom','terrain','meadow','trail','plaster','coast'] as const
export type Plates=Record<typeof plates[number],HTMLImageElement>
export const length=92
export class January {
  private opening:Film
  private proof:Proof
  private coast!:Coast
  private planes=new Squadron()
  private c:C
  private shade?:CanvasGradient
  static async loadPlates(){
    const [paints,extra]=await Promise.all([loadArt(),loadCels('january',plates)])
    return {paints,extra}
  }
  static async load(canvas:HTMLCanvasElement){
    const {paints,extra}=await January.loadPlates()
    return new January(canvas,paints,extra)
  }
  constructor(private canvas:HTMLCanvasElement,private art:Paints,private images:Plates){
    this.opening=new Film(canvas,art,notebook)
    this.c=canvas.getContext('2d',{alpha:false})!
    this.proof=new Proof(new Paper(art,undefined,'january'),art)
    if(streaming){
      scene(52,[art.desk,art.stock,art.crest,art.trendai],()=>this.proof.prepare(canvas.width/canvas.height<1.01))
      scene(63,[images.newsroom,images.coast,images.plaster,images.meadow,images.trail,art.head,art.tail,art.torso,art.arm],
        pause=>this.prepareFlight(pause))
      scene(82,[images.terrain])
    }
  }
  get landscape(){return {plaster:this.images.plaster,coast:this.images.coast,meadow:this.images.meadow}}
  get plaster(){return this.images.plaster}
  resize(w:number,h:number){
    this.opening.resize(w,h)
    this.shade=stops(this.c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  prepare(){
    this.opening.prepare()
    this.proof.prepare(this.canvas.width/this.canvas.height<1.01)
    this.prepareFlight()
  }
  private prepareFlight(pause?:PaintBreak){
    const paw=()=>spread(lamps(this.art.arm,shine,this.canvas.width),pause),coast=this.prepareCoast(pause)
    return coast?coast.then(paw):paw()
  }
  private prepareCoast(pause?:PaintBreak){
    const {width:w,height:h}=this.canvas
    this.coast??=new Coast(this.images)
    const width=Math.min(1000,Math.max(492,w/h*562.5))
    this.planes.prepare(width,width*h/w,w/h<1.12)
    if(!pause){this.coast.postcard(w,h);return}
    return pause().then(()=>this.coast.prepaint(w,h,pause))
  }
  // The film continues into the workshop. January's own page ends on Mars.
  frameAt(t:number,reduced=false,onward=false){
    // Light falls on his paw while he counts, and when he points at the red plane.
    if(t>12.2&&t<48||t>(reduced?72:68))dim()
    // For the few who come back to it after it was put away.
    else if(t>60&&t<63.5)lamps(this.art.arm,shine,this.canvas.width).next()
    if(t<52){this.opening.frameAt(t,reduced);return}
    const c=this.c,{width:w,height:h}=this.canvas
    const pin=onward&&!reduced&&active(t)?pinHead(w,h,t-82):undefined
    c.save()
    if(t<63)this.proof.draw(c,w,h,t-52,reduced)
    else if(t<(reduced?72:72.24))flight(c,w,h,t-63,reduced,this.art,this.images.newsroom,this.coast.postcard(w,h),this.planes)
    else if(t<82)this.coast.draw(c,w,h,t-72,reduced)
    else{
      const mars=()=>drawMars(c,w,h,t-82,reduced,this.images.terrain)
      if(pin)approach(c,w,h,pin,t,mars)
      else mars()
    }
    c.fillStyle=this.shade!;c.fillRect(0,0,w,h)
    captions(c,w,h,t,reduced,onward&&!reduced)
    if(pin)ball(c,w,h,pin,t)
    c.restore()
  }
  dispose(){this.opening.dispose()}
}
