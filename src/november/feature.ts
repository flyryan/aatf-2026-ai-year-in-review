// November includes the live Riemann sequence. Keep the decoder, approved
// 25 fps insert, and all of the feature's internal clocks on one reference.
import {excerpt as source,filmTime} from '../riemann/interview.ts'
import {cuts,cues} from '../riemann/story.ts'
import {Riemann} from '../riemann/feature.ts'
import {scene,streaming,type PaintBreak} from '../overture/stream.ts'
import {start,at} from './timing.ts'
import type {Art} from './art.ts'

const launch=start+at.riemann
export const excerpt={...source,at:launch+source.at}
export const voices:[number,string][]=cues.map(([s,line])=>[launch+s,line])
const pub=['arch','quay','pane','oak','snug','dial','pints']
const observatory=['vault','orbits','numberphile']
const sky=['sidereal','luna','afterglow','astrolabes','highcloud','cloister','joy']
const glass=['sidereal','rosette']
export const city=['alba','sidereal','travertine','olympus','keys','grove','parterre','figurehead','highcloud']

// Only ask for the insert as the table starts to fill the frame. Camera
// overlaps name both sets so a jump here needs no preceding playback.
export function bookFeature(canvas:HTMLCanvasElement,a:Art){
  const film=new Riemann(canvas,a,true)
  const register=(t:number,ids:string[],prepare?:(pause?:PaintBreak)=>void|Promise<void>,lead=14,still=t)=>{
    const cells=ids.map(name=>a[name])
    if(cells.some(el=>!el))throw Error('Unknown Riemann plate at '+t)
    scene(launch+t,cells,prepare,launch+t-lead,launch+still)
  }
  register(0,pub,pause=>film.prepare(pause),12)
  register(11.95,[...pub,...observatory],()=>source.clip.prepare(),10)
  register(15.66,observatory,()=>source.clip.prepare(),9)
  register(cuts.black,[])
  register(filmTime(29.45),['gallery','vault','lookout','orbits'],undefined,14,filmTime(28))
  register(filmTime(33.5),['gallery','vault','lookout','orbits','sidereal'])
  register(filmTime(34.94),['orbits','sidereal'],undefined,14,filmTime(34))
  register(filmTime(50.28),[...sky,'orbits'])
  register(filmTime(53.45),sky)
  register(filmTime(68.15),[...sky,...glass])
  register(filmTime(69.25),glass)
  const crossing=filmTime(104.1),lead=19
  let cityReady=false
  register(crossing,[...glass,...city],()=>{cityReady=true},lead)
  register(filmTime(106.04),city)
  return {
    draw(t:number,low:boolean,part?:()=>number){film.frameAt(t-at.riemann,low,part)},
    resize(w:number,h:number){film.resize(w,h)},
    ahead(t:number){
      const elapsed=t-at.riemann
      if(!streaming)film.prepareNext(elapsed)
      else if(film.prepareLetter(elapsed))return
      else if(cityReady&&elapsed>=crossing-lead&&elapsed<crossing)film.prepareCity(crossing-elapsed)
    },
    dispose(){film.dispose()}
  }
}
