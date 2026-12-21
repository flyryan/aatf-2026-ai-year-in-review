import {type C,ease,mix,pulse,windowed,paint,oval,spot,tint} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {alpha,ink} from './stage.ts'
import {hits} from './timing.ts'

// Registration points on October's 820-unit maker cel. His paws remain
// against the same plane while the ears turn to locate the reply.
const head='M92 88H501V389L488 407L473 395Q465 417 446 442Q397 474 370 491Q331 522 311 524Q170 516 116 457Z'
const tail='M500 195H808V722H603Q593 610 531 548L491 468L564 454L535 439L547 386L517 391Z'
const throat='M92 415Q124 482 252 497L312 510Q376 472 454 436L495 388H593L632 741H60V417Z'
const far='M174 356Q179 338 196 350Q220 368 211 412L184 402Q173 382 174 356Z'
const near='M293 365Q289 317 321 318Q355 317 354 373Q331 381 309 398Q296 388 293 365Z'

export function attention(t:number){
  const light=hits.speaker.reduce((s,v)=>s+pulse(t,v+.032,.142),0)
  const listen=pulse(t,1.614,.174)-.95*pulse(t,2.42,.205)+.75*pulse(t,3.205,.219)
  const swivel=ease(3.6,4.32,t)
  const breath=Math.sin(t*2.76+.94)
  const lift=-6.1*breath-5.3*light+3.2*listen
  const angle=.02*breath+.105*listen+.149*swivel-.038
  const blink=windowed(t,2.773,2.857,2.909,3.017)+windowed(t,4.14,4.218,4.255,4.349)
  return {light,listen,breath,lift,swivel,angle,blink}
}

// Close the eyelid over the lash line as well as the iris. Its leading
// edge stays inked even on a hold right at the apex of the blink.
function eyelid(c:C,side:boolean,blink:number){
  if(blink<.001)return
  const patch=side?
    'M277 330Q286 293 316 294Q344 296 365 305L367 349L358 380Q328 391 300 410Q273 392 277 330Z':
    'M160 338Q184 321 199 333Q220 347 218 393L213 420Q194 411 170 402L157 352Z'
  const shut=ease(0,.93,blink)
  c.save();c.clip(new Path2D(patch))
  c.translate(side?322:191,side?365:388)
  c.rotate(side?-.13:.25)
  c.scale(side?1:.687,side?1:.81)
  const lash=new Path2D()
  const x=mix(39,31,shut),y=mix(-10,5,shut)
  const bow=mix(-72,-14,shut),lower=mix(57,-14,shut)
  const u=mix(39,16,shut)
  lash.moveTo(-x,y);lash.bezierCurveTo(-u,bow,u,bow,x,y)
  const lid=new Path2D(lash)
  lid.bezierCurveTo(u,lower,-u,lower,-x,y)
  lid.closePath()
  lid.rect(-83,-119,167,211)
  c.globalAlpha*=ease(0,.27,blink)
  c.fillStyle=tint(c,-37,-16,38,7,'#f7e9cf','#fff3d8','#f8e6c8')
  c.fill(lid,'evenodd')
  paint(c,lash,null,6,'#24171b')
  c.restore()
}

function eyes(c:C,t:number,light:number,blink:number){
  const gaze=ease(3.43,3.88,t)
  for(const side of [false,true]){
    c.save()
    const p=new Path2D(side?near:far)
    c.clip(p)
    const x=(side?311:198)-4*gaze+3.5*pulse(t,1.713,.145)
    const y=(side?374:391)-12*gaze-5*pulse(t,2.31,.2)
    const r=side?18.8:14.1
    paint(c,p,tint(c,x,y-55,x,y+10,'#ccbea9','#f9f5eb','#fff7e7'))
    oval(c,x,y,r,24.7,tint(c,x,y-16,x,y+20,'#0d090d','#130f11','#4e2a1d','#85512a'),-.35,2.7,ink)
    oval(c,x-1,y-2,r*.72,18.6,'#100d0b',-.35)
    oval(c,x+3.1,y-11,4.5,5.65,'#ffe7ab',-.55)
    oval(c,x+4.4,y-12.8,2.2,2.38,'#fffcef')
    alpha(c,.86*light,()=>oval(c,x-5,y+7,3,3,'#ffe495'))
    c.restore()
    eyelid(c,side,blink)
  }
}

export function listening(c:C,t:number,im:HTMLImageElement){
  const {light,listen,breath,lift,angle,blink}=attention(t)
  const cel=()=>c.drawImage(source(im),0,0,820,820)
  c.save()
  c.translate(602,145)
  c.scale(.467,.467)
  spot(c,394,705,268,55,'#23151bec','#36160500')
  spot(c,174,668,118,24,'#28150eeb','#35201600')
  spot(c,365,713,118,21,'#2a1515f9','#33140900')
  const plume=new Path2D(tail)
  c.save()
  c.translate(576,635)
  c.rotate(-.052+.064*Math.sin(2.1*t)+.06*listen)
  c.translate(-576,-635)
  c.clip(plume)
  cel()
  c.restore()
  c.save()
  const torso=new Path2D(throat)
  torso.addPath(plume)
  c.clip(torso,'evenodd')
  c.clip(new Path2D(throat))
  cel()
  c.restore()
  // The silk lies above the chest. Raise it gently with the breath
  // while both front paws stay on the wood.
  c.save()
  c.translate(0,-4.3*breath-2*light)
  c.clip(new Path2D('M255 477L467 423L457 465Q420 519 337 633L254 555Z'))
  cel()
  c.restore()
  paint(c,'M261 469L263 496L311 508L379 482L449 432L458 405L394 393Z','#483241')
  c.translate(309,496)
  c.rotate(angle)
  c.translate(-310,-496+lift)
  c.clip(new Path2D(head))
  cel()
  eyes(c,t,light,blink)
  c.globalCompositeOperation='screen'
  alpha(c,.345*light,()=>spot(c,146,418,222,147,'#ffc960','#ffab4200'))
  c.restore()
}
