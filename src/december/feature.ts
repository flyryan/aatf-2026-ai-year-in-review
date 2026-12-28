import {Mesh,Texture,type Scene,type ShaderMaterial} from 'three'
import type {Astra} from '../astra/feature.ts'
import {plates} from '../astra/plates.ts'
import {assets} from '../overture/paint.ts'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {inStrips} from '../overture/strips.ts'
import {type Set,type Art,sheet} from './stage.ts'
import {scanning,printing,archiveStill} from './archive.ts'
import {duration} from '../astra/cues.ts'
import {at} from './timing.ts'
import {again,emptied} from '../overture/kept.ts'
import {raise} from './raise.ts'

export const short=[...assets,...plates]
type Film=Pick<Astra,'preparePrints'|'resize'|'rehearse'|'frameAt'|'advance'|'dispose'>&{
  readonly city?:Pick<NonNullable<Astra['city']>,'build'|'scene'|'views'|'renderer'|'resize'>
  readonly reel?:Pick<NonNullable<Astra['reel']>,'view'|'prints'|'render'>}
type Make=(frame:HTMLCanvasElement,art:Art)=>Film

// The painted plates in a scene. Its other textures are drawn as it plays.
function painted(scene:Scene){
  const found=new Set<Texture>()
  scene.traverse(o=>{
    if(!(o instanceof Mesh))return
    for(const m of [o.material].flat() as ShaderMaterial[])for(const {value} of Object.values(m.uniforms??{}))
      if(value instanceof Texture&&!value.isRenderTargetTexture&&value.image)found.add(value)
  })
  return found
}

// Astra's city takes about four seconds to prepare, a step a frame. The two
// scenes before it have them to spare, the cuts between them don't. After a
// jump the rest is done in the listening room, or at the landing if that comes
// too late: the city is first seen 7.6 seconds into the film.
export const early=at.planet+.4,late=at.astra+7
const crowded=(t:number)=>[at.waymo,at.astra].some(cut=>Math.abs(t-cut)<.6)
export class Insert{
  private film?:Film
  // The four pages for the scanner, being set and then finished.
  private setting?:Generator<void,HTMLCanvasElement>
  private page?:HTMLCanvasElement
  private loaded=false
  private frame=sheet(1,1).canvas
  private warming?:Generator<Step>
  private rehearsal?:Generator<void>
  private last=-1
  private art:Art
  private make:Make
  private print:typeof printing
  constructor(art:Art,make:Make,print=printing){this.art=art;this.make=make;this.print=print;emptied(me=>{me.reset();me.frame.width=me.frame.height=1},this)}
  private prepare(w:number,h:number){
    if(!this.film){
      this.film=this.make(this.frame,this.art)
      again(()=>this.release())
      this.film.preparePrints()
    }
    if(w!==this.frame.width||h!==this.frame.height){
      this.film.resize(w,h)
      this.reset()
    }
    return this.film
  }
  private reset(){this.page=this.setting=undefined;this.loaded=false}
  // Six lines of type. True once the pages are there.
  private set(tall:boolean){
    if(this.page)return true
    const {done,value}=(this.setting??=this.print(this.art,tall)).next()
    if(done){this.page=value;this.setting=undefined}
    return false
  }
  ahead(t:number,w:number,h:number){
    this.last=t
    if(t<early||t>at.constants+.6){this.release();return}
    if(crowded(t)||!short.every(k=>this.art[k]?.naturalWidth))return
    if(t>=late){
      // Only a device too slow for all of it still has lines to set here. They
      // have a canvas of their own and leave Astra's picture alone.
      if(this.film&&t<at.scanner)this.set(h>w)
      return
    }
    const film=this.prepare(w,h)
    if(this.warming){
      if(this.warming.next().done&&!this.rehearse(film)&&this.set(h>w))this.load(film,w,h)
    }else this.warming=this.warm(film,h>w)
  }
  // One step a frame while the scene before is playing. In one piece, this
  // stopped the picture for half a second.
  private *warm(film:Film,tall:boolean):Generator<Step>{
    const {city,reel}=film,[w,h]=tall?[27,48]:[48,27]
    if(city&&reel){
      yield* raise(city,8000)
      yield 'work'
      const r=city.renderer,views=city.views,stock=reel.view(w,h)
      yield 'work'
      yield* compile(r,[...views,stock])
      yield* inStrips(r,[...painted(city.scene),...reel.prints],late-this.last)
      city.resize(w,h)
      yield* proof(r,views)
    }
  }
  // Three.js settles the order of the see-through parts at their first draw.
  // It is always the rehearsal's, however the viewer got here.
  private rehearse(film:Film){
    // The pause after its last part leaves the next step a frame of its own.
    this.rehearsal??=(function*(){yield* film.rehearse();yield})()
    return !this.rehearsal.next().done
  }
  // The pages go to the graphics card on a thumbnail of the scanner's first
  // frame. Astra's own film never looks at them.
  private load(film:Film,w:number,h:number){
    if(this.loaded||!film.reel)return
    this.loaded=true
    const [x,y]=h>w?[27,48]:[48,27]
    film.reel.render(duration,x,y,false,false,scanning(0,this.page!))
  }
  // All that is left, in one go. The shaders go to the browser first: together
  // they are done sooner.
  private finish(film:Film,tall:boolean){
    for(const step of this.warming??=this.warm(film,tall))if(step==='wait')break
    while(this.rehearse(film));
  }
  draw=(s:Set)=>{
    const {w,h,c,t,low}=s,landed=Math.abs(t-this.last)>.5,had=this.page
    this.last=t
    const film=this.prepare(w,h)
    const whole=t>=late||landed&&t>at.astra+2
    if(whole)this.finish(film,h>w)
    // A jump has a pause of its own, and so has a phone that is turned. The pages
    // are set in it, not in the frames of Astra's film that follow: the first of
    // their steps is a long one.
    if(landed||had&&!this.page){
      while(!this.set(h>w));
      if(whole)this.load(film,w,h)
    }
    film.frameAt(Math.max(0,t-at.astra),low)
    c.drawImage(this.frame,0,0)
  }
  scanner=(s:Set)=>{
    const {w,h,c,t,low}=s
    if(this.page&&(this.page.width>this.page.height)!==(w>=h))this.reset()
    const film=low?undefined:this.prepare(w,h)
    while(!this.set(h>w));
    const strips=this.page!
    if(!film?.advance(t,scanning(t,strips))){
      archiveStill(s,strips);return
    }
    c.drawImage(this.frame,0,0)
  }
  release(){
    if(!this.film)return
    this.film.dispose()
    this.film=this.warming=this.rehearsal=undefined
    this.reset()
    this.frame.width=this.frame.height=1
  }
}
