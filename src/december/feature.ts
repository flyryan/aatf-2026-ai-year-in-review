import {Mesh,Texture,type Scene,type ShaderMaterial} from 'three'
import type {Astra} from '../astra/feature.ts'
import {plates} from '../astra/plates.ts'
import {assets} from '../overture/paint.ts'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {type Set,type Art,sheet} from './stage.ts'
import {scanning,negatives,archiveStill} from './archive.ts'
import {at} from './timing.ts'

export const short=[...assets,...plates]
type Film=Pick<Astra,'preparePrints'|'resize'|'rehearse'|'frameAt'|'advance'|'dispose'>&{
  readonly city?:Pick<NonNullable<Astra['city']>,'build'|'scene'|'views'|'renderer'|'resize'>
  readonly reel?:Pick<NonNullable<Astra['reel']>,'view'|'prints'>}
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
  private page?:HTMLCanvasElement
  private frame=sheet(1,1).canvas
  private warming?:Generator<Step>
  private rehearsal?:Generator<void>
  private last=-1
  private art:Art
  private make:Make
  constructor(art:Art,make:Make){this.art=art;this.make=make}
  private prepare(w:number,h:number){
    if(!this.film){
      this.film=this.make(this.frame,this.art)
      this.film.preparePrints()
    }
    if(w!==this.frame.width||h!==this.frame.height){
      this.film.resize(w,h)
      this.page=undefined
    }
    return this.film
  }
  ahead(t:number,w:number,h:number){
    this.last=t
    if(t<early||t>at.constants+.6){this.release();return}
    if(t>=late||crowded(t)||!short.every(k=>this.art[k]?.naturalWidth))return
    const film=this.prepare(w,h)
    if(this.warming){
      if(this.warming.next().done)this.rehearse(film)
    }else this.warming=this.warm(film,h>w)
  }
  // One step a frame while the scene before is playing. In one piece, this
  // stopped the picture for half a second.
  private *warm(film:Film,tall:boolean):Generator<Step>{
    const {city,reel}=film,[w,h]=tall?[27,48]:[48,27]
    if(city&&reel){
      while(city.build())yield 'work'
      const r=city.renderer,views=city.views,stock=reel.view(w,h)
      yield 'work'
      yield* compile(r,[...views,stock])
      for(const plate of [...painted(city.scene),...reel.prints]){r.initTexture(plate);yield 'work'}
      city.resize(w,h)
      yield* proof(r,views)
    }
  }
  // Three.js settles the order of the see-through parts at their first draw.
  // It is always the rehearsal's, however the viewer got here.
  private rehearse(film:Film){return !(this.rehearsal??=film.rehearse()).next().done}
  // All that is left, in one go. The shaders go to the browser first: together
  // they are done sooner.
  private finish(film:Film,tall:boolean){
    for(const step of this.warming??=this.warm(film,tall))if(step==='wait')break
    while(this.rehearse(film));
  }
  draw=(s:Set)=>{
    const {w,h,c,t,low}=s,landed=Math.abs(t-this.last)>.5
    this.last=t
    const film=this.prepare(w,h)
    if(t>=late||landed&&t>at.astra+2)this.finish(film,h>w)
    film.frameAt(Math.max(0,t-at.astra),low)
    c.drawImage(this.frame,0,0)
  }
  scanner=(s:Set)=>{
    const {w,h,c,t,low}=s
    if(this.page&&(this.page.width>this.page.height)!==(w>=h))this.page=undefined
    const film=low?undefined:this.prepare(w,h)
    const strips=this.page??=negatives(this.art,h>w)
    if(!film?.advance(t,scanning(t,strips))){
      archiveStill(s,strips);return
    }
    c.drawImage(this.frame,0,0)
  }
  release(){
    if(!this.film)return
    this.film.dispose()
    this.film=this.page=this.warming=this.rehearsal=undefined
    this.frame.width=this.frame.height=1
  }
}
