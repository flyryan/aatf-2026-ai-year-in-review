import {loadArt} from '../overture/film.ts'
import {ahead,google,unpack} from '../overture/plates.ts'
import {loadCels,streaming} from '../overture/stream.ts'
import {Studio} from '../overture/studio.ts'
import {Paper} from '../overture/paper.ts'
import {type C,type Paints} from '../overture/paint.ts'
import {current,desk,lens} from './entrance.ts'
import {couriers,daylight} from './emissary.ts'
import {CanvasOptics} from './canvas.ts'
import {Optics} from './optics.ts'
import type {Library} from './library.ts'
import {slowly,type Step} from '../overture/shaders.ts'
import {open,clear} from './passage.ts'
import {ascent,settled} from './ascent.ts'
import {ashore,poolside} from './poolside.ts'
import {breach} from './breach.ts'
import {reservoir,Reflections} from './reservoir.ts'
import {lastLight} from './paper.ts'
import {captions,stillTime} from './story.ts'
import {whole} from '../stage/whole.ts'
import {graphics} from '../overture/kept.ts'

export const cels=['emissary','stack','witness','dome','portrait','coat','paw'] as const
export type Plates=Record<typeof cels[number],HTMLImageElement>

// Use the packaged bytes directly. Passing a large HTMLImageElement to
// createImageBitmap can force a synchronous WebP decode on the main thread.
async function turnBitmap(image:HTMLImageElement){
  const url=image.currentSrc||image.src
  if(url.startsWith('data:')){
    const bytes=await (await fetch(url)).blob()
    return createImageBitmap(bytes)
  }
  await image.decode()
  return unpack(image)
}

export class Feature {
  private c:C
  private room:Studio
  private page:Paper
  private unpacked=false
  private glow=new Reflections()
  private world:Optics|CanvasOptics
  private lastStill?:number
  private warm:(t:number)=>void

  static async load(frame:HTMLCanvasElement){
    const [art,plates]=await Promise.all([loadArt(),loadCels('september',cels)])
    return new Feature(frame,art,plates)
  }
  constructor(private frame:HTMLCanvasElement,art:Paints,private plates:Plates,library?:Library){
    // Decode the two turntables on separate frames during the dive. The
    // first draw on the far side also needs the brasswork and the water pass.
    // While the film plays in Chrome, near.ts has them on the graphics card by then. As bitmaps of
    // their own they were made smaller on the page's thread, in the middle of the first frame.
    this.warm=ahead([[30.12,47.57,plates.portrait,plates.coat,plates.paw,plates.witness]],google&&streaming?undefined:turnBitmap)
    this.c=frame.getContext('2d',{alpha:false})!
    this.page=new Paper(art,undefined,'september');this.room=new Studio(art,this.page)
    const target=document.createElement('canvas')
    const gl=graphics(target,{alpha:true,antialias:true,preserveDrawingBuffer:true})
    if(gl){
      try{
        this.world=new Optics(target,gl,plates.stack,plates.dome,library)
        target.addEventListener('webglcontextlost',()=>{
          this.world.dispose()
          this.world=new CanvasOptics(plates.stack,plates.dome)
          this.resize(frame.width,frame.height)
          frame.dispatchEvent(new Event('backdropready'))
        },{once:true})
        return
      }catch(e){
        // The browser may offer a context but reject the renderer.
        console.warn('Using the canvas optics',e)
      }
    }
    this.world=new CanvasOptics(plates.stack,plates.dome)
  }
  // While other chapters play, the 3D canvas stays and has one dot. A page may only have so many of
  // them, and a new one would take half a second to get ready.
  private resting=false
  rest(){if(!this.resting){this.resting=true;this.world.resize(1,1)}}
  resize(w:number,h:number){
    if(this.frame.width!==w)this.frame.width=w
    if(this.frame.height!==h)this.frame.height=h
    if(!this.resting)this.world.resize(w,h)
    this.lastStill=undefined
  }
  prepare(){return slowly(this.steps())}
  *steps():Generator<Step>{
    const {world}=this
    for(const step of world.warm()){
      yield step
      if(this.world!==world)return
    }
  }
  invalidate(){this.lastStill=undefined}
  prepareNext(t:number){
    this.warm(t)
    // The notebook on the desk is printed in the second before it is seen, a plate a picture.
    if(t>6||t<-1.5){this.page.clear();this.unpacked=false}
    else if(t<=-1&&!this.unpacked){this.unpacked=true;this.page.unpack()}
    else if(t>-1&&t<0&&this.page.inked){
      const phone=this.frame.width/this.frame.height<1.01
      if(!this.page.print(phone))this.page.deskSheet(phone,true)
    }
  }
  dispose(){this.warm(-1);this.world.dispose()}
  frameAt(clock:number,reduced=false){
    const {width:w,height:h}=this.frame
    if(this.resting){this.resting=false;this.world.resize(w,h)}
    const c=this.c,world=this.world
    const poster=clock<0
    const t=poster?37.05:reduced?stillTime(clock):clock
    if((reduced||poster)&&this.lastStill===t)return
    this.lastStill=reduced||poster?t:undefined
    const tunnel=(right=false,bottom=false)=>current(c,w,h,t,world.tunnel(t),right,bottom)
    const wet=world instanceof Optics&&world.wet(t)
    const hall=()=>{
      c.drawImage(world.hall(t),0,0)
      daylight(c,w,h,t)
      couriers(c,w,h,t,this.plates.emissary)
    }
    c.save()
    if(t<5.12){desk(c,w,h,this.room,t,reduced,tunnel);whole(c)}
    else if(t<10.5){
      tunnel()
      if(t>7.09)lens(c,w,h,t,hall)
    }else if(t<29)hall()
    else{
      if(t>=open&&t<settled){
        const eye=ascent(w,h,t),paint=(c:C)=>poolside(c,t,eye,this.plates)
        if(wet)c.drawImage(world.cross(t,eye,t<clear,t<ashore?undefined:paint),0,0)
        else{
          c.drawImage(world.ascent(t,eye),0,0)
          paint(c)
          if(t<clear)c.drawImage(world.portal(t),0,0)
        }
        breach(c,eye,t,world instanceof CanvasOptics)
      }else if(t<open)c.drawImage(world.portal(t),0,0)
      else if(t<47.57)reservoir(c,w,h,t,this.plates,world,this.glow)
      if(t>=46.27)lastLight(c,w,h,t)
    }
    if(!poster)captions(c,w,h,clock,reduced)
    c.restore()
  }
}
