import type {Opus} from '../opus/film.ts'
import {duration,prelude} from '../opus/cues.ts'
import {type Set,type Art,dissolve} from './stage.ts'
import {at,poem,clearing} from './timing.ts'
import {folio,faces} from './media.ts'
import {again,emptied} from '../overture/kept.ts'

type Film=Pick<Opus,'resize'|'prepareNext'|'frameAt'|'dispose'>&{readonly tail?:number}
type Make=(frame:HTMLCanvasElement,art:Art)=>Film
// Claude's film. It is built during the wedding, a few seconds before the
// plane reaches it, and its context is gone soon after the station arrives.
export const lead=6,linger=1
export class Guest{
  private film?:Film
  private frame?:HTMLCanvasElement
  // The station only clears a last frame that was on the screen a moment ago.
  private carry=false
  private shown=0
  private typeset=false
  private art:Art
  private make:Make
  // After a stop of the graphics it would go on without its paper town.
  constructor(art:Art,make:Make){this.art=art;this.make=make;emptied(me=>me.release(),this)}
  private prepare(w:number,h:number){
    // A canvas keeps its first context for life, so each visit gets its own.
    const frame=this.frame??=document.createElement('canvas')
    if(!this.film){
      this.film=this.make(frame,this.art)
      again(()=>this.release())
      this.film.resize(w,h)
    }else if(w!==frame.width||h!==frame.height)this.film.resize(w,h)
    return this.film
  }
  ahead(t:number,w:number,h:number){
    this.settle(t)
    if(t<at.opus-lead||t>=at.pretraining||!folio.every(k=>this.art[k]?.naturalWidth))return
    // The first look at its typefaces takes long enough for a step of its own.
    if(!this.typeset){this.typeset=faces.every(f=>document.fonts.check(f));return}
    this.prepare(w,h).prepareNext(Math.max(-prelude,t-poem))
  }
  draw=({w,h,c,t,low}:Set)=>{
    this.prepare(w,h).frameAt(Math.min(duration,Math.max(-prelude,t-poem)),low)
    this.carry=!low;this.shown=t
    c.drawImage(this.frame!,0,0)
  }
  // After a jump there is no last frame, and the station stands on its own.
  // A resize during the dissolve draws it again at the new size. True while
  // the headline should wait for the film to finish.
  handOver({w,h,c,t,low}:Set,show:()=>void){
    const since=t-at.pretraining,step=t-this.shown
    this.carry&&=!low&&since<linger&&step>-.02&&step<.1
    if(!this.carry){show();return false}
    this.shown=t
    const film=this.prepare(w,h),late=film.tail??0,mix=clearing(t,late)
    if(mix<1)show()
    if(mix>0){
      film.frameAt(duration+Math.min(late,since))
      dissolve(c,mix,()=>c.drawImage(this.frame!,0,0))
    }
    return late>0
  }
  settle(t:number){if(t<at.opus-lead||t>at.pretraining+linger)this.release()}
  release(){
    this.film?.dispose()
    if(this.frame)this.frame.width=this.frame.height=1
    this.film=this.frame=undefined
    this.carry=false
  }
}
