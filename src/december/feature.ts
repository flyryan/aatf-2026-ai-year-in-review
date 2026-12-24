import {Mesh,Texture,type Scene,type ShaderMaterial} from 'three'
import type {Astra} from '../astra/feature.ts'
import {plates} from '../astra/plates.ts'
import {assets} from '../overture/paint.ts'
import {compile,type Step} from '../overture/shaders.ts'
import {type Set,type Art,sheet} from './stage.ts'
import {scanning,negatives,archiveStill} from './archive.ts'
import {at} from './timing.ts'

export const short=[...assets,...plates]
type Film=Pick<Astra,'preparePrints'|'resize'|'prepareNext'|'frameAt'|'advance'|'dispose'>&{
  readonly city?:Pick<NonNullable<Astra['city']>,'scene'|'camera'|'lens'|'renderer'|'render'>}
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

export class Insert{
  private film?:Film
  private page?:HTMLCanvasElement
  private frame=sheet(1,1).canvas
  private warming?:Generator<Step>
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
    if(t<at.astra-4||t>at.constants+.6){this.release();return}
    if(t>=at.astra||!short.every(k=>this.art[k]?.naturalWidth))return
    const film=this.prepare(w,h)
    if(this.warming)this.warming.next()
    else this.warming=this.warm(film,...(h>w?[27,48]:[48,27]) as [number,number])
  }
  // One step a frame while the scene before is playing. In one piece, this
  // stopped the picture for half a second.
  private *warm(film:Film,w:number,h:number):Generator<Step>{
    const {city}=film
    if(city){
      const {renderer:r,scene}=city
      yield* compile(r,[[scene,city.camera,city.lens.exposure]])
      for(const plate of painted(scene)){r.initTexture(plate);yield 'work'}
      // The film rehearses these moments itself, all in one go.
      for(const t of [10.41,32.45,35.75,46.82]){city.render(t,w,h);yield 'work'}
    }
    film.prepareNext(0)
  }
  draw=(s:Set)=>{
    const {w,h,c,t,low}=s
    const film=this.prepare(w,h)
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
    this.film=this.page=this.warming=undefined
    this.frame.width=this.frame.height=1
  }
}
