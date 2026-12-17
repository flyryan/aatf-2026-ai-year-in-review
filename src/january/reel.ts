import {C,Paints,stops} from '../overture/paint.ts'
import {Film,loadArt,resource} from '../overture/film.ts'
import {Paper} from '../overture/paper.ts'
import {Proof} from './proof.ts'
import {flight} from './flight.ts'
import {Squadron} from './planes.ts'
import {Coast} from './coast.ts'
import {drawMars} from './mars.ts'
import {captions} from './captions.ts'

const plates=['newsroom','terrain','meadow','trail','plaster','coast'] as const
export type Plates=Record<typeof plates[number],HTMLImageElement>
export const length=92
export class January {
  private opening:Film
  private proof:Proof
  private coast:Coast
  private planes=new Squadron()
  private c:C
  private shade?:CanvasGradient
  static async loadPlates(){
    const extra={} as Plates
    const [paints]=await Promise.all([loadArt(),...plates.map(async n=>{
      const image=new Image()
      image.src=resource('january/'+n+'.webp')
      await image.decode()
      extra[n]=image
    })])
    return {paints,extra}
  }
  static async load(canvas:HTMLCanvasElement){
    const {paints,extra}=await January.loadPlates()
    return new January(canvas,paints,extra)
  }
  constructor(private canvas:HTMLCanvasElement,private art:Paints,private images:Plates){
    this.opening=new Film(canvas,art)
    this.c=canvas.getContext('2d',{alpha:false})!
    this.proof=new Proof(new Paper(art),art)
    this.coast=new Coast(images)
  }
  get landscape(){return {plaster:this.images.plaster,coast:this.images.coast,meadow:this.images.meadow}}
  get plaster(){return this.images.plaster}
  resize(w:number,h:number){
    this.opening.resize(w,h)
    this.shade=stops(this.c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  prepare(){
    this.opening.prepare()
    const {width:w,height:h}=this.canvas
    this.proof.prepare(w/h<1.01)
    this.coast.postcard(w,h)
    const width=Math.min(1000,Math.max(492,w/h*562.5))
    this.planes.prepare(width,width*h/w,w/h<1.12)
  }
  frameAt(t:number,reduced=false){
    if(t<52){this.opening.frameAt(t,reduced);return}
    const c=this.c,{width:w,height:h}=this.canvas
    c.save()
    if(t<63)this.proof.draw(c,w,h,t-52,reduced)
    else if(t<(reduced?72:72.24))flight(c,w,h,t-63,reduced,this.art,this.images.newsroom,this.coast.postcard(w,h),this.planes)
    else if(t<82)this.coast.draw(c,w,h,t-72,reduced)
    else drawMars(c,w,h,t-82,reduced,this.images.terrain)
    c.fillStyle=this.shade!;c.fillRect(0,0,w,h)
    captions(c,w,h,t,reduced)
    c.restore()
  }
  dispose(){this.opening.dispose()}
}
