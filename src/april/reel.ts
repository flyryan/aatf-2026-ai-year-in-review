import {type C,ease,sheet} from '../overture/paint.ts'
import {loadCels,scene,spread,type PaintBreak} from '../overture/stream.ts'
import {falloff} from '../february/desk.ts'
import {March,length as start} from '../march/reel.ts'
import {drawGlass} from './glass.ts'
import {prepareSpecimen} from './specimen.ts'
import {april as cut,dissolve,roomFade} from './timing.ts'
import {drawProof,prepareProof} from './proof.ts'
import {drawFlight,passLens} from './flight.ts'
import {drawPress} from './press.ts'
import {prepareBench,prepareNight,type Night,type Bench} from './bench.ts'
import {paw} from './catch.ts'
import {drawRally} from './rally.ts'
import {drawScore} from './scorecard.ts'
import {Whip,turning,before,after} from './whip.ts'
import {backing,caption} from './captions.ts'
import {emptied,gone} from '../overture/kept.ts'

const names=['nocturne','specimen','stock','walnut','writing','sky','office','printer','hall','arena','bat'] as const
type Plates=Record<typeof names[number],HTMLImageElement>
export const length=cut.end

export class April{
  private c:C
  private glass:ReturnType<typeof prepareSpecimen>
  private proof?:ReturnType<typeof prepareProof>
  private bench?:Bench
  private night?:Night
  private desk?:C
  private whip=new Whip()
  static async load(canvas:HTMLCanvasElement){
    const [earlier,plates]=await Promise.all([March.load(canvas),loadCels('april',names)])
    return new April(canvas,earlier,plates)
  }
  constructor(private canvas:HTMLCanvasElement,private earlier:March,private plates:Plates){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.glass=prepareSpecimen(plates.specimen)
    emptied(me=>{gone(me.desk);me.night=me.bench=me.desk=me.proof=undefined},this,'april')
    const {walnut,nocturne,specimen,sky,writing,stock,office,printer,bat,arena,hall}=plates
    const {board,plaster}=this.playset,p=earlier.character
    const night=(pause?:PaintBreak)=>spread(this.nightfall(),pause)
    scene(start,[walnut,nocturne,specimen,board,plaster],night)
    scene(cut.proof,[walnut,nocturne,specimen,writing,stock,sky],()=>{
      night()
      this.proof=prepareProof(writing,stock)
    })
    scene(cut.flight,[sky])
    scene(cut.press,[walnut,office,printer,specimen,p.head,p.tail,p.torso],()=>{
      this.bench=prepareBench(walnut,office)
    })
    scene(cut.rally,[arena,hall,bat,walnut,stock])
    scene(cut.card,[walnut,stock])
  }
  resize(w:number,h:number){this.earlier.resize(w,h)}
  prepare(){this.earlier.prepare()}
  prepareNext(t:number){
    const age=t-cut.rally
    if(age>-before-.2&&age<after)this.whip.ready(this.canvas.width,this.canvas.height)
    else this.whip.clear()
  }
  private *nightfall(){
    yield* this.glass.prepare()
    yield
    this.night??=prepareNight(this.plates.walnut,this.plates.nocturne)
  }
  get newsroom(){
    const {walnut,stock}=this.plates
    return {...this.earlier.newsroom,walnut,stock,specimen:this.glass,wingPlate:this.plates.specimen}
  }
  get playset(){return this.earlier.playset}
  frameAt(t:number,low=false){
    if(t<start){this.earlier.frameAt(t,low);return}
    const {width:w,height:h}=this.canvas
    const {c,proof,plates:im}=this
    const press=(c:C,t:number)=>drawPress(c,w,h,t-cut.pressAction,low,this.earlier.character,im.office,this.bench??=prepareBench(im.walnut,im.office),im.printer,im.specimen)
    const court=(c:C,age:number)=>drawRally(c,w,h,age,low,w/h<1.71?im.arena:im.hall,im.bat)
    c.save()
    if(!low&&turning(t-cut.rally)){
      // Hold the ball at the start of its flight until the court is in frame.
      const age=t-cut.rally
      const dress=(c:C,t:number)=>{falloff(c,w,h);backing(c,w,h,t,low)}
      this.whip.draw(c,w,h,age,c=>{
        press(c,Math.min(t,cut.rally));dress(c,Math.min(t,cut.rally-1e-6))
      },c=>{
        court(c,Math.max(0,age));paw(c,w,h,Math.max(0,age));dress(c,Math.max(t,cut.rally))
      })
    }else if(t<cut.proof)drawGlass(c,w,h,t-cut.glass,low,this.night!,this.glass,this.playset)
    else if(t<cut.flight)drawProof(c,w,h,t-cut.proof,low,proof!,im.sky,this.night!,this.glass)
    else if(t<cut.press)drawFlight(c,w,h,t-cut.flight,low,im.sky)
    else if(t<cut.rally)press(c,t)
    else{
      const age=t-cut.rally
      if(t<cut.card){
        court(c,age)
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
    if(low||!turning(t-cut.rally))falloff(c,w,h)
    caption(c,w,h,t,low)
    if(!low&&t>=cut.flight+7.84&&t<cut.press+.42)passLens(c,w,h,t-cut.press)
    const ink=roomFade(t,low)
    if(ink>0){
      c.globalAlpha=ink;c.fillStyle='#081929';c.fillRect(0,0,w,h)
    }
    c.restore()
  }
  dispose(){this.earlier.dispose()}
}
