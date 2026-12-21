import {type C,ease,mix,pulse,windowed,paint,oval,spot,tint} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {alpha,ink} from './stage.ts'
import {hits} from './timing.ts'

// Registration points on October's 820-unit maker cel. His paws remain
// against the same plane while the ears turn to locate the reply.
const head='M92 88H507V406L473 393Q447 432 392 466Q357 489 318 521Q175 516 121 457Z'
const tail='M500 195H808V722H603Q593 610 531 548L491 468L564 454L535 439L547 386L517 391Z'
const throat='M92 415Q124 482 252 497L312 510Q376 472 454 436L495 388H593L632 741H60V417Z'
const far='M174 356Q179 338 196 350Q220 368 211 412L184 402Q173 382 174 356Z'
const near='M293 365Q289 317 321 318Q355 317 354 373Q331 381 309 398Q296 388 293 365Z'

function eyes(c:C,t:number,light:number){
  const gaze=ease(3.43,3.88,t)
  const blink=windowed(t,2.837,2.906,2.946,3.057)+windowed(t,4.47,4.54,4.61,4.704)
  for(const side of [false,true]){
    c.save()
    const p=new Path2D(side?near:far)
    c.clip(p)
    const x=(side?311:198)-4*gaze+2.5*pulse(t,1.713,.145)
    const y=(side?374:391)-12*gaze-4*pulse(t,2.31,.2)
    const r=side?18.8:14.1
    paint(c,p,tint(c,x,y-55,x,y+10,'#ccbea9','#f9f5eb','#fff7e7'))
    oval(c,x,y,r,24.7,tint(c,x,y-16,x,y+20,'#0d090d','#130f11','#4e2a1d','#85512a'),-.35,2.7,ink)
    oval(c,x-1,y-2,r*.72,18.6,'#100d0b',-.35)
    oval(c,x+3.1,y-11,4.5,5.65,'#ffe7ab',-.55)
    oval(c,x+4.4,y-12.8,2.2,2.38,'#fffcef')
    alpha(c,.86*light,()=>oval(c,x-5,y+7,3,3,'#ffe495'))
    if(blink>.001){
      const lid=mix(303,423,blink)
      const mask=new Path2D()
      mask.moveTo(x-53,273);mask.lineTo(x+53,273)
      mask.lineTo(x+53,lid-14);mask.quadraticCurveTo(x,lid+20,x-53,lid)
      paint(c,mask,tint(c,x,335,x,410,'#e5c9a3','#fff1d3'),5,ink)
    }
    c.restore()
  }
}

export function listening(c:C,t:number,im:HTMLImageElement){
  const response=hits.speaker.reduce((s,v)=>s+pulse(t,v+.032,.142),0)
  const swivel=ease(3.6,4.32,t)
  const lean=pulse(t,1.78,.28)-.6*pulse(t,2.38,.15)+.43*pulse(t,3.31,.19)
  const breath=Math.sin(t*2.65)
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
  c.rotate(-.045+.051*Math.sin(2.1*t)+.043*lean)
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
  c.translate(309,496)
  c.rotate(.016*breath+.059*lean+.124*swivel-.056)
  c.translate(-310, -496+3.2*breath+2*lean)
  c.clip(new Path2D(head))
  cel()
  eyes(c,t,response)
  c.globalCompositeOperation='screen'
  alpha(c,.345*response,()=>spot(c,146,418,222,147,'#ffc960','#ffab4200'))
  c.restore()
}
