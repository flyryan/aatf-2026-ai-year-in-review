import {type C,ease,paint,tint,oval,pulse,spot} from '../overture/paint.ts'
import {alpha,source,star} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import type {Art} from './art.ts'

// Both cels share a registration drawing. The scarf belongs to the torso.
// Swap the gaze at the close of the eyelids, retaining the tilt of the head.
const face='M92 73H503L524 403 475 406 449 429 412 450 344 482 286 506 210 480 87 497Z'
const tail='M511 225H802V704H554Q547 669 510 577L525 506 545 495 541 474 514 436Z'
const body='M186 474L363 391 538 400 539 490 513 509 508 591 559 710H180Z'
function blink(c:C,u:number,up:boolean,shine:number){
  for(const side of [-1,1]){
    const left=side<0
    c.save()
    c.translate(left?188:330,left?333:330)
    c.rotate(left?-.18:-.05)
    if(u>.008){
      c.scale(left?.656:1,1)
      const v=-44+79*u
      const fill=tint(c,0,-48,0,27,'#ebd6b1','#fff6db','#fbf2dc')
      c.save()
      c.clip(new Path2D('M-54 -64H58V'+v+'Q4 '+(v+17)+' -55 '+v+'Z'))
      paint(c,'M-36 13Q-32 -47 2 -44Q44 -46 36 26L34 31Q1 38 -26 44Z',fill,7,fill)
      paint(c,'M-5 -32Q31 -53 50 -39L34 -11Z',fill,6,fill)
      c.restore()
      paint(c,'M-36 '+(13+24*u)+'Q-24 '+(-89+138*u)+' 32 '+(-33+61*u)+'l12 -6q-3 11 -12 11',null,5.2,'#21151d')
    }
    alpha(c,(1-u)*shine,()=>star(c,left?2:-15,up?-11:18,left?2.89:4.18,-.34))
    c.restore()
  }
}

export function reader(c:C,a:Art,x:number,y:number,size:number,t:number,rise:boolean,shine=0){
  const look=rise&&t>14.81
  const nod=rise?travel(t,[[11,0],[12.42,.038],[13.7,-.028],[14.56,-.086],[15.26,.135],[15.86,.11],[17.35,.186],[23,.164]]):
    -.05+.038*Math.sin((t-30)*2.32)
  const blinkTimes=rise?[12.97,14.81,18.87,105.52,110.36,112.91]:[30.66,32.85,202.63,204.44]
  const closed=Math.max(...blinkTimes.map(v=>1-ease(.021,.116,Math.abs(t-v))))
  const plate=source(look?a.listener:a.reader)
  const draw=(path:string)=>{
    c.save();c.clip(new Path2D(path))
    c.drawImage(plate,0,0,820,820)
    c.restore()
  }
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  c.translate(-343,-689)
  c.save()
  c.translate(496,626);c.rotate(.071*Math.sin(t*1.83)+.059*nod);c.translate(-496,-626)
  draw(tail)
  c.restore()
  c.translate(-6*Math.sin(t*1.67),3.71*Math.cos(t*2.14))
  paint(c,'M218 421L443 355 456 462 380 501 288 534 239 490Z','#33252a')
  draw(body)
  c.translate(334,435);c.rotate(nod+.013*Math.sin(t*2.9));c.translate(-334,-435)
  draw(face)
  if(size>.14)blink(c,closed,look,shine)
  alpha(c,.19*shine,()=>{
    c.globalCompositeOperation='screen'
    spot(c,225,388,211,121,'#ffe4b3','#ffdb7400')
  })
  c.restore()
}

export function atDesk(c:C,a:Art,t:number,rise:boolean){
  // Intersect the reader with the actual back edge of the desk.
  c.save()
  c.clip(new Path2D('M393 0H1000V603L420 531Z'))
  const flash=rise?ease(13.72,15.17,t):.1+.47*pulse(t,203,.32)
  reader(c,a,693,594,.65,t,rise,flash)
  c.restore()
  spot(c,702,580,178,21,'#38180f61','#32141600')
  alpha(c,.62*flash,()=>{
    c.globalCompositeOperation='screen'
    spot(c,553,620,275,109,'#ffe499bd','#ffcc5500')
  })
  alpha(c,.12+.29*flash,()=>{
    oval(c,367,379,63,9,'#ffffd7',-.095)
    spot(c,346,391,176,144,'#ffce53b8','#f1750800')
  })
}
