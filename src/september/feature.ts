import {loadArt} from '../overture/film.ts'
import {loadCels} from '../overture/stream.ts'
import {Studio} from '../overture/studio.ts'
import {Paper} from '../overture/paper.ts'
import {type C,type Paints} from '../overture/paint.ts'
import {current,desk,lens} from './entrance.ts'
import {couriers,daylight} from './emissary.ts'
import {CanvasOptics} from './canvas.ts'
import {Optics} from './optics.ts'
import {open,clear} from './passage.ts'
import {ascent,settled} from './ascent.ts'
import {poolside} from './poolside.ts'
import {breach} from './breach.ts'
import {reservoir,Reflections} from './reservoir.ts'
import {lastLight} from './paper.ts'
import {captions,stillTime} from './story.ts'

const cels=['emissary','stack','witness','dome','look-in'] as const
type Plates=Record<typeof cels[number],HTMLImageElement>

export class Feature {
  private c:C
  private room:Studio
  private glow=new Reflections()
  private world:Optics|CanvasOptics
  private lastStill?:number

  static async load(frame:HTMLCanvasElement){
    const [art,plates]=await Promise.all([loadArt(),loadCels('september',cels)])
    return new Feature(frame,art,plates)
  }
  constructor(private frame:HTMLCanvasElement,art:Paints,private plates:Plates){
    this.c=frame.getContext('2d',{alpha:false})!
    this.room=new Studio(art,new Paper(art))
    const target=document.createElement('canvas')
    const gl=target.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
    if(gl){
      try{
        this.world=new Optics(target,gl,plates.stack,plates.dome)
        target.addEventListener('webglcontextlost',()=>{
          this.world.dispose()
          this.world=new CanvasOptics(plates.stack,plates.dome)
          this.resize(frame.width,frame.height)
          frame.dispatchEvent(new Event('backdropready'))
        },{once:true})
        return
      }catch{/* The browser may offer a context but reject the renderer. */}
    }
    this.world=new CanvasOptics(plates.stack,plates.dome)
  }
  resize(w:number,h:number){
    if(this.frame.width!==w)this.frame.width=w
    if(this.frame.height!==h)this.frame.height=h
    this.world.resize(w,h)
    this.lastStill=undefined
  }
  prepare(){this.world.warm()}
  dispose(){this.world.dispose()}
  frameAt(clock:number,reduced=false){
    const {width:w,height:h}=this.frame
    const c=this.c,world=this.world
    const poster=clock<0
    const t=poster?37.05:reduced?stillTime(clock):clock
    if((reduced||poster)&&this.lastStill===t)return
    this.lastStill=reduced||poster?t:undefined
    const tunnel=()=>current(c,w,h,t,world.tunnel(t))
    const hall=()=>{
      c.drawImage(world.hall(t),0,0)
      daylight(c,w,h,t)
      couriers(c,w,h,t,this.plates.emissary)
    }
    c.save()
    if(t<5.12)desk(c,w,h,this.room,t,reduced,tunnel)
    else if(t<10.5){
      tunnel()
      if(t>7.09)lens(c,w,h,t,hall)
    }else if(t<29)hall()
    else{
      if(t>=open&&t<settled){
        const eye=ascent(w,h,t)
        c.drawImage(world.ascent(t,eye),0,0)
        poolside(c,t,eye,this.plates['look-in'],this.plates.witness)
        if(t<clear)c.drawImage(world.portal(t),0,0)
        if(world instanceof Optics&&t>=29.67&&t<=30.96)c.drawImage(world.cross(c.canvas,t),0,0)
        breach(c,eye,t,world instanceof CanvasOptics)
      }else if(t<open)c.drawImage(world.portal(t),0,0)
      else if(t<47.57)reservoir(c,w,h,t,this.plates,world,this.glow)
      if(t>=46.27)lastLight(c,w,h,t)
    }
    if(!poster)captions(c,w,h,clock,reduced)
    c.restore()
  }
}
