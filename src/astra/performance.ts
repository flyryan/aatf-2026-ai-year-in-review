import {type Point,ease,keys,pulse} from '../overture/paint.ts'
import type {Gaze} from '../overture/face.ts'
import {mix,sat} from '../stage/math.ts'
import {hits,decay} from './cues.ts'
import {rim} from './hand.ts'

export function acting(t:number,low:boolean){
  const out=t>40
  const jump=hits.nose[0]
  const bob=decay(t,out?hits.return:hits.glass,.13)
  const lift=out?1-ease(53.7,54.56,t):ease(4.5,5.81,t)
  const lean=ease(1.51,2.42,t)*(1-ease(4.4,5.46,t))+ease(6.41,7.45,t)*(1-ease(50.88,51.36,t))
  const tilt=out?ease(53.54,54.27,t):ease(1.27,2.17,t)
  const wonder=out?ease(51.23,52.6,t):ease(5.53,6.45,t)
  const surprise=pulse(t,5.86,.27),tickle=pulse(t,jump+.104,.19)
  const breath=low?0:1.7*Math.sin(t*3+.23)
  const dx=breath*.52-lean*3+lift*2+tickle*9
  const dy=breath-6*lift+lean*2.4
  const hx=644+dx-3*lean-4*tilt+9*surprise+5*tickle
  const hy=351+dy-7*surprise-9*wonder+3.2*bob+tickle*12
  const angle=out?-.061+.142*tilt+.061*tickle-.151*ease(54.21,54.94,t):
    -.094+.135*tilt-.078*surprise-.129*lift-.019*lean+.014*bob
  const blink=Math.max(...[1.73,4.98,7.09,51.75,53.67,54.53].map(t0=>pulse(t,t0,t0===53.67?.092:.062)))
  const sneaking=ease(jump-.34,jump,t)*(1-ease(jump+.62,jump+1.16,t))
  const hello=ease(54.42,54.69,t)
  const look=out?-.69+.55*sneaking+1.16*hello:keys(t,[[0,-.18],[1.57,-.25],[1.78,-.93],[5.48,-.88],[5.61,-1],[6.9,-.74],[7.62,-.66],[8.18,-.87]])
  const down=out?.48+.2*wonder-.32*sneaking-.771*hello:keys(t,[[0,.86],[1.43,.78],[1.69,.43],[4.58,.46],[4.98,.8],[5.59,.74],[5.78,.43],[7.52,.52],[7.97,-.01],[8.39,-.36]])
  const smile=out?.94-.31*ease(52.66,53.4,t)+.36*ease(53.67,54.22,t):keys(t,[[0,.12],[1.38,.31],[2.09,.19],[4.58,.45],[5.35,.22],[5.78,.06],[6.53,.73],[7.16,.84],[8.86,1]])
  const gaze:Gaze={look,down,blink:low?0:blink,wide:.25+.73*lift,smile,glint:.48+.48*lift+.494*hello,
    snap:pulse(t,5.68,.104)+tickle,quirk:surprise+.67*lift+.67*hello}
  const tail=(low?0:.043*Math.sin(t*3.2-.27))-.124*lift+.125*tickle
  const u=(229-410)*.409,v=(568-768)*.409
  const nose=[hx+u*Math.cos(angle)-v*Math.sin(angle),hy+u*Math.sin(angle)+v*Math.cos(angle)] as Point
  return {dx,dy,hx,hy,angle,gaze,tail,nose}
}

const start=hits.return[4],end=hits.nose[0]
const target=acting(end,false).nose
// As the last drop leaves the glass it goes up first. It has to clear
// the lip before turning, skim under the far eye and touch the glint
// on the nose. Aim at the point of arrival, even as the head moves.
export function skip(t:number){
  const u=sat((t-start)/(end-start))
  const x0=rim.x+36,y0=rim.y+58
  const lift=236,turn=171
  const x=mix(x0,target[0],u)-turn*u*(1-u)
  const y=mix(y0,target[1],u)-lift*u*(1-u)
  const vx=target[0]-x0-turn*(1-2*u),vy=target[1]-y0-lift*(1-2*u)
  return {x,y,angle:Math.atan2(vx,-vy),u}
}
