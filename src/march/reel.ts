import {type C,ease} from '../overture/paint.ts'
import {loadCels,scene,type PaintBreak} from '../overture/stream.ts'
import {February,length as start} from '../february/reel.ts'
import {falloff} from '../february/desk.ts'
import {change,relay} from './relay.ts'
import {drawNight} from './night.ts'
import {prepareTea,drawTea} from './tea.ts'
import {preparePhoto} from './desktop.ts'
import {drawDispatch} from './dispatch.ts'
import {drawHarbor} from './harbor.ts'
import {reveal} from './reveal.ts'
import {caption} from './captions.ts'

const names=['window','crt','arms-rest','kitchen','cup','specs','room','cradle','board'] as const
type Plates=Record<typeof names[number],HTMLImageElement>
export const length=169
export class March {
  private c:C
  static async load(canvas:HTMLCanvasElement){
    const [earlier,plates]=await Promise.all([February.load(canvas),loadCels('march',names)])
    const p=earlier.character,actor=[p.head,p.tail,p.torso]
    scene(change,[...actor,plates.window,plates.crt,plates['arms-rest']],undefined,change-14,start)
    const cup=[plates.kitchen,plates.specs,plates.cup]
    const tea=(pause?:PaintBreak)=>prepareTea(plates.kitchen,plates.specs,plates.cup,pause)
    await scene(140,[...actor,...cup],tea)
    await scene(149,[...actor,...cup,plates.room,plates.cradle,earlier.windmillPhoto,earlier.plaster],async pause=>{
      await tea(pause)
      await pause?.()
      preparePhoto(earlier.windmillPhoto,earlier.plaster)
    })
    scene(158,[plates.board,earlier.windmillPhoto,earlier.plaster],()=>{
      preparePhoto(earlier.windmillPhoto,earlier.plaster)
    })
    return new March(canvas,earlier,plates)
  }
  constructor(private canvas:HTMLCanvasElement,private earlier:February,private plates:Plates){
    this.c=canvas.getContext('2d',{alpha:false})!
  }
  resize(w:number,h:number){this.earlier.resize(w,h)}
  prepare(){this.earlier.prepare()}
  get newsroom(){return {...this.earlier.landscape,rest:this.plates['arms-rest'],character:this.earlier.character}}
  get character(){return this.earlier.character}
  get playset(){return {board:this.plates.board,plaster:this.earlier.plaster}}
  frameAt(t:number,low=false){
    const {width:w,height:h}=this.canvas
    if(t<(low?start:change)){
      this.earlier.frameAt(t,low,!low)
      if(!low)relay(this.c,w,h,t)
      return
    }
    const {c,earlier,plates:im}=this
    const p=earlier.character,photo=earlier.windmillPhoto
    c.save()
    if(t<140)drawNight(c,w,h,t-131,low,p,im.window,im.crt,im['arms-rest'])
    else if(t<149)drawTea(c,w,h,t-140,low,p,im.kitchen,im.specs,im.cup)
    else if(t<158)drawDispatch(c,w,h,t-149,low,p,im.room,im.cradle,im.cup,photo,earlier.plaster)
    else if(t<158.95&&!low)reveal(c,w,h,t-158,earlier.plaster,im.board,photo)
    else drawHarbor(c,w,h,t-158,low,earlier.plaster,im.board)
    falloff(c,w,h)
    if(t<start)c.globalAlpha*=ease(change,start,t)
    caption(c,w,h,Math.max(t,start),low)
    c.restore()
  }
  dispose(){this.earlier.dispose()}
}
