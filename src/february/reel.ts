import {type C,type Paints} from '../overture/paint.ts'
import {resource} from '../overture/film.ts'
import {January} from '../january/reel.ts'
import {falloff} from './desk.ts'
import {caption} from './captions.ts'
import {drawPress} from './press.ts'
import {prepareDrawer,drawMerge} from './merge.ts'
import {drawMusic,prepareMusic} from './music.ts'

const names=['workshop','machine','stamp','stage','case','postcard'] as const
type Images=Record<typeof names[number],HTMLImageElement>
export const length=131

export class February {
  private c:C
  static async load(canvas:HTMLCanvasElement){
    const images={} as Images
    const [{paints,extra}]=await Promise.all([January.loadPlates(),...names.map(async n=>{
      const im=new Image()
      im.src=resource('february/'+n+'.webp')
      await im.decode()
      images[n]=im
    })])
    await prepareMusic(images.stage,images.case,images.postcard)
    return new February(canvas,new January(canvas,paints,extra),paints,images)
  }
  constructor(private canvas:HTMLCanvasElement,private previous:January,private art:Paints,private images:Images){
    this.c=canvas.getContext('2d',{alpha:false})!
  }
  get character(){return this.art}
  get windmillPhoto(){return this.images.postcard}
  get landscape(){return this.previous.landscape}
  get plaster(){return this.previous.plaster}
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){
    this.previous.prepare()
    prepareDrawer(this.art)
  }
  frameAt(t:number,low=false){
    if(t<92){this.previous.frameAt(t,low);return}
    const {width:w,height:h}=this.canvas
    const {c,art:p,images:im}=this
    c.save()
    if(t<105)drawPress(c,w,h,t-92,low,p,im.workshop,im.machine)
    else if(t<113)drawMerge(c,w,h,t-105,low,p,im.stamp)
    else drawMusic(c,w,h,t-113,low,p,im.stage,im.case,im.postcard)
    falloff(c,w,h)
    caption(c,w,h,t,low)
    c.restore()
  }
  dispose(){this.previous.dispose()}
}
