import {pulse,windowed} from '../overture/paint.ts'
import {smooth,mix} from '../stage/math.ts'
import {bin,impact,retrieve} from './reach.ts'
import {travel} from './camera.ts'
import {scope,portrait} from './stage.ts'

export const unit=5/3
export function room(w:number,h:number,t:number){
  const push=travel(t,[[167.19,0],[168.61,.35],[171.22,.88],[172.26,.97],[174.11,.36],[176,.05]])
  // Frame the space between the robot’s elbow and Skunky’s tail.
  // Wider tablets need more room above the robot for the fifth caption line.
  const center=portrait(w,h)?360:373
  const tablet=portrait(w,h)?smooth(.64,.86,w/h):0
  return scope(w,h,(center+5*push)*unit,(169+7*push)*unit,
    (919-69*push)*(1+.126*tablet),572-41*push,.672,.516,.618+.032*tablet)
}

// One model space for his feet, the load and its contact shadows. Coordinates
// on the floor use the same units as the robot and the kitchen furniture.
export const groceries={x:386,y:149,scale:.137}
const eyeX=groceries.x+groceries.scale*426,eyeY=groceries.y+groceries.scale*320
function aim(t:number){
  const follow=windowed(t,168.77,169.43,impact+.48,impact+1.27)
  const [cx,cy]=follow?retrieve(t).carton:[270,73]
  const x=mix(270,cx,follow)
  const y=mix(73,Math.min(bin[1],cy),follow)
  return Math.atan2(eyeY-y,eyeX-x)
}

export function watch(t:number){
  // Eyes lead the neck. Average two slightly later observations to give
  // the head weight and stop following the carton when the rim hides it.
  const look=aim(t-.074)
  const tilt=.235*aim(t-.153)+.184*aim(t-.248)
  const nod=pulse(t,impact+.14,.138)
  const listen=pulse(t,173.75,.19)-.72*pulse(t,173.94,.155)
  const breath=Math.sin((t-168.79)*2.42)
  return {
    lean:.01*breath-.021*windowed(t,168.97,169.85,172.31,173.41)-.014*nod,
    lift:1.93*breath+3.51*nod+1.36*listen,
    pitch:tilt-.044*nod-.039*listen+.006*breath,
    gaze:smooth(-.395,.765,look),
    blink:windowed(t,169.007,169.081,169.122,169.24)+windowed(t,173.299,173.377,173.43,173.55),
    sweep:-.068+.062*Math.sin((t-168.5)*2.38)-.064*pulse(t,171.69,.45)+.048*pulse(t,172.93,.39)
  }
}
