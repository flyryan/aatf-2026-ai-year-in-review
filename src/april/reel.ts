import {type C,ease,sheet} from '../overture/paint.ts'
import {resource} from '../overture/film.ts'
import {falloff} from '../february/desk.ts'
import {March,length as start} from '../march/reel.ts'
import {drawGlass} from './glass.ts'
import {prepareSpecimen} from './specimen.ts'
import {april as cut,dissolve,roomFade} from './timing.ts'
import {drawProof,prepareProof} from './proof.ts'
import {drawFlight} from './flight.ts'
import {drawPress} from './press.ts'
import {prepareBench,prepareNight,type Night,type Bench} from './bench.ts'
import {paw} from './catch.ts'
import {drawRally} from './rally.ts'
import {drawScore} from './scorecard.ts'
import {caption} from './captions.ts'

const names=['nocturne','specimen','stock','walnut','quill','sky','office','printer','hall','arena','bat'] as const
type Plates=Record<typeof names[number],HTMLImageElement>
export const length=cut.end

export class April{
  private c:C
  private glass:ReturnType<typeof prepareSpecimen>
  private proof:ReturnType<typeof prepareProof>
  private bench:Bench
  private night:Night
  private desk?:C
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
    this.glass=prepareSpecimen(plates.specimen)
    this.proof=prepareProof(plates.quill,plates.stock)
    this.night=prepareNight(plates.walnut,plates.nocturne)
    this.bench=prepareBench(plates.walnut,plates.office)
  }
  resize(w:number,h:number){this.earlier.resize(w,h)}
  prepare(){this.earlier.prepare()}
  get newsroom(){
    const {walnut,stock}=this.plates
    return {...this.earlier.newsroom,walnut,stock,specimen:this.glass}
  }
  get playset(){return this.earlier.playset}
  frameAt(t:number,low=false){
    if(t<start){this.earlier.frameAt(t,low);return}
    const {width:w,height:h}=this.canvas
    const {c,proof,plates:im}=this
    c.save()
    if(t<cut.proof)drawGlass(c,w,h,t-cut.glass,low,this.night,this.glass,this.playset)
    else if(t<cut.flight)drawProof(c,w,h,t-cut.proof,low,proof,im.sky,this.night,this.glass)
    else if(t<cut.press)drawFlight(c,w,h,t-cut.flight,low,im.sky)
    else if(t<cut.rally)drawPress(c,w,h,t-cut.pressAction,low,this.earlier.character,im.office,this.bench,im.printer,im.specimen)
    else{
      const age=t-cut.rally
      if(t<cut.card){
        drawRally(c,w,h,age,low,w/h<1.71?im.arena:im.hall,im.bat)
        if(!low&&t>dissolve){
          if(this.desk?.canvas.width!==w||this.desk.canvas.height!==h)this.desk=sheet(w,h)
          drawScore(this.desk,w,h,age,false,im.walnut,im.stock)
          c.save();c.globalAlpha=ease(dissolve,cut.card,t)
          c.drawImage(this.desk.canvas,0,0)
          c.restore()
        }
      }else drawScore(c,w,h,age,low,im.walnut,im.stock)
      if(!low)paw(c,w,h,age)
      else if(age>=3.52&&t<cut.card)paw(c,w,h,4.96)
    }
    falloff(c,w,h)
    caption(c,w,h,t,low)
    const ink=roomFade(t)
    if(ink>0){
      c.globalAlpha=ink;c.fillStyle='#081929';c.fillRect(0,0,w,h)
    }
    c.restore()
  }
  dispose(){this.earlier.dispose()}
}
