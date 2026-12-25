import layers from '../../art/riemann/layers.json' with {type:'json'}
import {excerpt} from './interview.ts'
import {sheet} from '../overture/paint.ts'
import {lettering,loadCels,streaming} from '../overture/stream.ts'
import {emptied} from '../overture/kept.ts'

// Keep the shot's resources independent of the rest of November. The
// standalone cut can also be played and captured offline on its own.
export const images=[...layers.backgrounds,...layers.overlays]
export type Cel=HTMLImageElement|HTMLCanvasElement
export type Art=Record<string, Cel>

// Some browsers discard even explicitly decoded WebPs after a few
// seconds. Retain just the next shot at full resolution for playback.
export class Plates{
  private expiry=new Map<string,number>()
  readonly art:Art
  private readonly source:Art
  constructor(source:Art){
    this.source=source;this.art={...source}
    emptied(me=>me.release(Infinity),this)
  }
  retain(until:number,...names:string[]){
    for(const n of names){
      const a=this.source[n]
      if(this.art[n]!==a||!a.width||!a.height)continue
      const c=sheet(a.width,a.height)
      c.drawImage(a,0,0)
      this.art[n]=c.canvas
      this.expiry.set(n,until)
    }
  }
  release(t:number){
    for(const [n,until] of this.expiry){
      if(t<until)continue
      const a=this.art[n]
      a.width=a.height=1
      this.art[n]=this.source[n]
      this.expiry.delete(n)
    }
  }
}
export async function loadArt(){
  const fonts=Promise.all(['900 36px Gotham','700 20px Gotham','600 16px Jet','500 16px Work'].map(s=>document.fonts.load(s)))
  lettering(fonts)
  const [plates,dome]=await Promise.all([loadCels('riemann',[...images,'numberphile']),loadCels('october',['vault']),excerpt.clip.prepare()])
  if(!streaming)await fonts
  return {...plates,...dome}
}
