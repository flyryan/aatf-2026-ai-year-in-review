import {type C} from '../overture/paint.ts'
import {resource} from '../overture/film.ts'
import {falloff} from '../february/desk.ts'
import {March,length as start} from '../march/reel.ts'
import {drawProof,prepareProof} from './proof.ts'
import {drawFlight} from './flight.ts'
import {drawPress} from './press.ts'
import {drawRally} from './rally.ts'
import {drawScore} from './scorecard.ts'
import {caption} from './captions.ts'

const names=['stock','walnut','quill','sky','office','printer','stamp','hall','arena','bat','catch'] as const
type Plates=Record<typeof names[number],HTMLImageElement>
export const length=208

export class April{
  private c:C
  private proof:ReturnType<typeof prepareProof>
  static async load(canvas:HTMLCanvasElement){
    const plates={} as Plates
    const [earlier]=await Promise.all([March.load(canvas),...names.map(async name=>{
      const im=new Image()
      im.src=resource('april/'+name+'.webp')
      await im.decode()
      plates[name]=im
    })])
    return new April(canvas,earlier,plates)
  }
  constructor(private canvas:HTMLCanvasElement,private earlier:March,private plates:Plates){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.proof=prepareProof(plates.quill,plates.stock)
  }
  resize(w:number,h:number){this.earlier.resize(w,h)}
  prepare(){this.earlier.prepare()}
  get playset(){return this.earlier.playset}
  frameAt(t:number,low=false){
    if(t<start){this.earlier.frameAt(t,low);return}
    const {width:w,height:h}=this.canvas
    const {c,proof,plates:im}=this
    c.save()
    if(t<179)drawProof(c,w,h,t-start,low,proof,im.walnut,im.sky,this.playset)
    else if(t<187)drawFlight(c,w,h,t-179,low,im.sky)
    else if(t<197)drawPress(c,w,h,t-187,low,this.earlier.character,im.office,im.printer,im.stamp)
    else if(t<201.42)drawRally(c,w,h,t-197,low,w/h<1.71?im.arena:im.hall,im.bat,im.catch)
    else drawScore(c,w,h,t-197,low,im.walnut,im.stock,im.catch)
    falloff(c,w,h)
    caption(c,w,h,t,low)
    c.restore()
  }
  dispose(){this.earlier.dispose()}
}
