import {type Point,ease,mix} from '../overture/paint.ts'
import {travel} from './camera.ts'

// X across the faces, Y down from the top of the recess, Z along the slides.
// Match the horizon and the edges on the painted cabinet.
export function cabinet(x:number,y:number,z:number):Point{
  const k=1/(1-(.681*x+.732*z)/611)
  return [662.9+(.75*x-.695*z)*k,310+(8+y)*k]
}
export const target=6
export const slot=(i:number)=>13+i*10.27
export function filing(t:number){
  const run=travel(t,[[160.67,0],[160.85,21],[161.26,169],[161.451,186.4],[161.53,185],
    [167.48,185],[168.12,0]])
  const rise=travel(t,[[161.54,0],[161.795,41],[162.316,112.3],[162.625,126],
    [162.949,124],[166.05,124],[166.57,111],[167.395,0]])
  // Only rotate when the bottom fold has cleared all the tabs.
  const turn=ease(162.21,162.95,t)*(1-ease(166.05,166.67,t))
  const angle=-.765*turn
  const gap=ease(161.344,161.825,t)*(1-ease(167.219,167.455,t))
  function sheet(i:number){
    const selected=i===target
    const z=run-slot(i)+Math.sign(target-i)*gap*5.1
    const lift=selected?rise:0
    const yaw=selected?angle:0
    const swing=selected?turn*(1.62*Math.sin((t-162.715)*7)*Math.exp(-Math.abs(t-162.715)*4)):0
    const left=selected?0:(i%4-1)*.97
    const h=selected?0:2*Math.sin(i*33.2)+1.6*Math.sin(i*14.1)
    const pitch=selected?0:Math.sin(i*17)*.021+Math.sign(target-i)*gap*.022
    function point(x:number,y:number,page=0):Point{
      const fold=1-y/81
      const v=page*(1+(selected?.74*turn+.35*swing:0)*fold)+pitch*(81-y)
      return cabinet(left+x*Math.cos(yaw)-v*Math.sin(yaw),11+y-lift+fold*(h+swing*x/72),
        z+x*Math.sin(yaw)+v*Math.cos(yaw))
    }
    return {z,point}
  }
  return {run,rise,gap,turn,angle,sheet,led:cabinet(44,14,run+2)}
}

export function readingDesk(w:number,h:number,t:number){
  const phone=w/h<1.12
  const reveal=travel(t,[[159.2,0],[160.64,.04],[161.59,.42],[162.82,.964],
    [165.9,1],[167.53,.409],[169.36,0]])
  const following=travel(t,[[159.12,0],[160.67,.05],[161.59,.8],[162.94,1],[166.34,1],[168.62,0]])
  const width=travel(t,[[159.19,885],[160.63,694],[161.6,536],[162.96,417],[165.94,361],[167.52,598],[169.43,817]])
  const span=phone?Math.max(mix(335,218,reveal),width*.74*w/h):Math.max(width*.865,width*w/(1.78*h))
  const x=mix(651,571,following),y=travel(t,[[159.19,342],[160.7,349],[161.55,350],[162.88,264],[165.99,244],[167.41,339],[169.42,344]])
  // On a tablet the caption sits over the drawer. Track the tab early,
  // then let the camera settle while the file turns towards the reader.
  const lift=phone?ease(.48,.71,w/h)*travel(t,[[161.31,0],[162.33,.1],[163.51,.057],[166.65,.05],[167.63,0]]):0
  const anchor=phone?.627+lift:.505
  return {w,h,width:span,left:x-span*(phone?.5:.688),top:y-span*h/w*anchor}
}
