import edition from './eve.json' with {type:'json'}
import type {Glass,Texture} from '../../glass/glass.ts'
import {ease} from '../../overture/paint.ts'
import type {Step} from '../../overture/shaders.ts'
import {paper} from '../dawn/screen.ts'
import type {Edition} from '../dawn/edition.ts'
import {type Bend,gap} from './bend.ts'
import {cues} from './times.ts'
import type {Good} from './supply.ts'

// New Year's Eve: he presses a key, and the old monitor shows the front page of that day,
// AI News Daily of December 31, 2026, or the one before until that is out. It stays until the monitor goes off with the lamp. The
// next morning the same monitor shows the next day's (dawn/edition.ts), in the same layout.
// art/ending/dawn/edition.mjs --eve writes eve.json and its cover.
export const evening=edition as Extract<Edition,{shows:'edition'}>
const {lifts,at,stands,lets}=cues.eve
export {at,stands}
// How far the change has got: the way the picture rolls, how much its lines sway, and how
// bright the page is. A tube takes a moment until a new picture has all its light.
export function roll(t:number){
  const u=Math.min(1,Math.max(0,(t-at)/(stands-at)))
  return [u>=1?1+gap:(1+gap)*u*u*(3-2*u),.055*Math.sin(Math.PI*u)**2,.66+.34*ease(.1,.62,t-at)] as const
}
// His right paw lies on the keys. A finger's height over them, in units of the room: it
// lifts, comes down with the key, which gives a little, and lies there as before.
export function press(t:number){
  if(t<=lifts||t>=lets)return 0
  const up=at-.10
  if(t<up)return 6*ease(lifts,up,t)
  if(t<at)return 6-8*((t-up)/(at-up))**2
  return -2*(1-ease(at+.08,lets,t))
}
// The printed page on the card, for the tube. It comes with his paintings, before he
// presses, and goes with them.
export class Eve{
  private crest?:HTMLImageElement
  private cover?:HTMLImageElement
  private upright=false
  constructor(private readonly bend:Bend){}
  goods({crest,eve}:Record<'crest'|'eve',HTMLImageElement>,upright:boolean):Good{
    this.crest=crest;this.cover=eve;this.upright=upright
    return {uses:[[at,cues.lampOff+.5]],bring:()=>this.brings(),drop:()=>this.drop()}
  }
  private *brings():Generator<Step>{
    for(let made:boolean|undefined;made!==this.upright;){
      made=this.upright
      const page=paper(this.crest!,this.cover!,evening,made)
      // What was just drawn is still under way. One picture later it is there.
      yield 'wait'
      const sent=yield* this.bend.glass.send(page)
      page.width=page.height=0;this.drop();this.bend.page=this.plain(sent)
    }
  }
  // The phone was turned: the page of the other shape, at once.
  turned(upright:boolean){
    if(this.upright===upright)return
    this.upright=upright
    if(!this.bend.page)return
    const {gl}=this.bend.glass,page=paper(this.crest!,this.cover!,evening,upright),texture=gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page);page.width=page.height=0
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
    this.drop();this.bend.page=this.plain({texture})
  }
  // The tube shows it nearly as large as it is printed: no smaller copy is ever read.
  private plain(page:Texture){
    const {gl}=this.bend.glass;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,page.texture)
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
    return page
  }
  private drop(){const {gl}=this.bend.glass;gl.deleteTexture(this.bend.page?.texture??null);this.bend.page=undefined}
}
