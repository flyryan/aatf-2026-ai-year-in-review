import {Astra,plates} from '../astra/feature.ts'
import {assets,type Paints} from '../overture/paint.ts'
import {type Set,type Art,sheet} from './stage.ts'
import {scanning,negatives,archiveStill} from './archive.ts'
import {at} from './timing.ts'

export const short=[...assets,...plates]
type Stills=Record<typeof plates[number],HTMLImageElement>
export class Insert{
  private film?:Astra
  private page?:HTMLCanvasElement
  private frame=sheet(1,1).canvas
  constructor(private art:Art){}
  private prepare(w:number,h:number){
    if(!this.film){
      this.film=new Astra(this.frame,this.art as Paints,this.art as Stills)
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
    this.prepare(w,h).prepareNext(0)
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
    this.film=this.page=undefined
    this.frame.width=this.frame.height=1
  }
}
