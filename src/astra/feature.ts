import {type C,type Paints,assets,sheet} from '../overture/paint.ts'
import {loadCels,lettered,streaming,decode} from '../overture/stream.ts'
import {graphics,redraw} from '../overture/kept.ts'
import {exposures} from './exposures.ts'
import {PrintCut} from './prints.ts'
import {Night} from './night.ts'
import {Listening} from './listen.ts'
import {Reel,type ArchivePass} from './reel.ts'
import {loopLength,rack,pull} from './roller.ts'
import {duration,credit} from './cues.ts'
import {titles,bylineOpacity} from './titles.ts'

import {plates} from './plates.ts'
export {plates}
type Plates=Record<typeof plates[number],HTMLImageElement>

export class Astra{
  private readonly c:C
  private readonly room:Listening
  readonly city?:Night
  readonly reel?:Reel
  private readonly prints:PrintCut
  private fallback=false
  private readonly desk=sheet(1,1)
  private readonly cache=[{c:sheet(1,1),at:-2},{c:sheet(1,1),at:-2}]
  private contact=NaN
  private last=-1
  private warm=false
  private live=false
  private still=-1
  private master:boolean
  private readonly loop:boolean
  private readonly byline?:HTMLElement

  static async load(frame:HTMLCanvasElement){
    const [desk,atlas]=await Promise.all([loadCels('overture',assets),loadCels('astra',plates),lettered(['900 24px Gotham','700 24px Gotham','600 18px Jet','600 24px Work'])])
    // The listening room can be opened from any month, before the film
    // scheduler has visited these plates.
    if(streaming)await Promise.all([...Object.values(desk),...Object.values(atlas)].map(decode))
    const film=new Astra(frame,desk,atlas)
    if(film.fallback)await film.prints.prepare()
    return film
  }
  constructor(frame:HTMLCanvasElement,paints:Paints,imgs:Plates,master=new URLSearchParams(location.search).has('capture')){
    this.c=frame.getContext('2d',{alpha:false})!
    this.master=master
    this.loop=master&&new URLSearchParams(location.search).has('loop')
    // The standalone viewer can lift the credit above its controls without
    // repainting the film. Exports and the chapter always print it in-frame.
    const overlay=frame.parentElement?.querySelector<HTMLElement>('[data-astra-credit]')
    if(!master&&overlay){this.byline=overlay;overlay.textContent=credit}
    this.room=new Listening(paints)
    this.prints=new PrintCut(imgs)
    const target=document.createElement('canvas')
    const gl=graphics(target,{preserveDrawingBuffer:master,powerPreference:'high-performance'})
    if(gl){
      this.city=new Night(gl,imgs.winter,imgs.facades,imgs.ornament,master)
      this.reel=new Reel(this.city,this.desk.canvas,imgs.frames,imgs['frames-phone'],imgs.plate)
      target.addEventListener('webglcontextlost',this.lost)
      target.addEventListener('webglcontextrestored',this.restored)
    }else this.select(true)
  }
  private select(stills:boolean){
    // A render job must fail loudly if it cannot produce a full take.
    if(this.master&&stills)throw Error('The Astra master requires WebGL 2')
    this.fallback=stills
    this.c.canvas.toggleAttribute('data-astra-stills',stills)
    this.still=this.last=-2
    this.contact=NaN
    this.forget()
  }
  // Their width really has to change after a stop of the graphics process (kept.ts).
  private forget(){
    for(const ref of this.cache){ref.at=-2;ref.c.canvas.width=1}
  }
  preparePrints(){
    if(this.fallback)void this.prints.prepare().then(()=>{
      if(this.fallback)this.select(true)
    },()=>{/* The six original photographs are still available. */})
  }
  private lost=()=>{
    this.select(true)
    this.preparePrints()
  }
  private restored=()=>{
    // The desk on the film is drawn again where it is seen.
    this.desk.canvas.width=1
    this.reel?.relabel()
    this.select(false)
    redraw()
  }
  resize(w:number,h:number){
    const frame=this.c.canvas
    frame.width=w;frame.height=h
    this.contact=NaN
    this.last=this.still=-2
    this.forget()
  }
  prepare(){
    this.prepareNext(0)
  }
  prepareNext(t:number){
    if(this.master||this.warm||t>7.61||!this.city||!this.reel||this.fallback)return
    for(const _ of this.rehearse());
  }
  // One moment at a time, for a player with a scene to spare.
  *rehearse():Generator<void>{
    if(!this.city||!this.reel||this.fallback)return
    this.warm=true
    // compileAsync covers the visible materials but misses the reflection,
    // optical passes, skinning, live texture and projector. Exercise them
    // on a thumbnail before the first tap, without touching the poster.
    const tall=this.c.canvas.height>this.c.canvas.width
    const [w,h]=tall?[27,48]:[48,27]
    for(const t of [10.41,32.45,35.75,46.82]){this.city.render(t,w,h);yield}
    this.desk.canvas.width=this.c.canvas.width
    this.desk.canvas.height=this.c.canvas.height
    this.contact=NaN
    this.reel.expose()
    this.reel.render(56.42,w,h,false)
  }
  private draw(c:C,t:number){
    const {width:w,height:h}=c.canvas
    if(this.fallback&&((t>7.6&&t<51.7)||t>=pull)){
      this.prints.draw(c,t)
      return
    }
    if(t>=pull&&this.reel){
      // Between frames zero and six both live exposures are behind
      // the drums. Reuse the same texture to run into the first pose.
      const back=this.loop&&t>=rack+1.4
      const at=back?t-loopLength:Math.min(rack,t)
      const d=this.desk
      if(d.canvas.width!==w||d.canvas.height!==h){
        d.canvas.width=w;d.canvas.height=h;this.contact=NaN
      }
      if(this.contact!==at){
        d.fillStyle='#071426';d.fillRect(0,0,w,h)
        this.room.draw(d,at,false,undefined,back)
        if(back)titles(d,0)
        this.reel.expose()
        this.contact=at
      }
      c.drawImage(this.reel.render(t,w,h,false,this.loop),0,0)
      return
    }
    const inner=t>7.6&&t<51.7?this.city?.render(t,w,h,false):undefined
    if(t<9.6||t>48.84){
      c.fillStyle='#071426';c.fillRect(0,0,w,h)
      this.room.draw(c,t,false,inner)
    }else c.drawImage(inner!,0,0)
  }
  private hold(t:number){
    const {c,cache}=this
    const {width:w,height:h}=c.canvas
    const {a,b,blend}=exposures(t,this.loop)
    if(a===b&&this.still===a)return
    function resize(ctx:C){
      if(ctx.canvas.width===w&&ctx.canvas.height===h)return
      ctx.canvas.width=w;ctx.canvas.height=h
    }
    const view=(key:number,keep:number)=>{
      const match=cache.find(s=>s.at===key)
      if(match)return match.c.canvas
      const ref=cache.find(s=>s.at!==keep)!
      resize(ref.c)
      this.draw(ref.c,key)
      ref.at=key
      return ref.c.canvas
    }
    c.drawImage(view(a,b),0,0)
    if(b!==a){
      const next=view(b,a)
      c.save();c.globalAlpha=blend;c.drawImage(next,0,0);c.restore()
    }
    this.still=a===b&&t>8.55?a:-1
  }
  frameAt(t:number,reduced=false){
    const c=this.c
    if(this.byline)this.byline.style.opacity=String(bylineOpacity(t))
    if(t<0){
      this.still=-1;this.live=false
      this.draw(c,t)
      return
    }
    t=Math.min(this.loop?loopLength:duration,t)
    if(reduced||this.fallback){
      this.hold(t)
      this.live=false
    }else{
      if(this.live&&this.last===t)return
      this.still=-1
      this.draw(c,t)
      this.live=true
    }
    if(t<8.5)titles(c,t,!this.byline)
    this.last=t
  }
  // Keep the actual shafts and film live for the adjoining archive.
  // The standalone take always stops at duration, regardless of this extension.
  advance(t:number,extra:ArchivePass){
    if(!this.reel||this.fallback)return false
    this.last=this.still=-2
    const {width:w,height:h}=this.c.canvas
    this.c.drawImage(this.reel.render(duration+t,w,h,false,false,extra),0,0)
    return true
  }
  dispose(){
    if(this.byline)this.byline.style.opacity='0'
    this.city?.canvas.removeEventListener('webglcontextlost',this.lost)
    this.city?.canvas.removeEventListener('webglcontextrestored',this.restored)
    this.reel?.dispose()
    this.city?.dispose()
    // The canvas outlives its film, and at full size it would hold a hundred megabytes until the end.
    if(this.city)this.city.canvas.width=this.city.canvas.height=1
    this.c.canvas.removeAttribute('data-astra-stills')
    for(const {c} of this.cache)c.canvas.width=c.canvas.height=1
    this.desk.canvas.width=this.desk.canvas.height=1
  }
}
