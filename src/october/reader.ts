import {type C,ease,paint,oval,pulse,spot,tint} from '../overture/paint.ts'
import {alpha,source,star} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {eyelids,type Eye} from '../stage/eyelid.ts'
import type {Art} from './art.ts'

// Both cels share a registration drawing. The scarf belongs to the torso.
// Swap the gaze at the close of the eyelids, retaining the tilt of the head.
// The face keeps its whole outline, down to the edge of the scarf, and leaves
// the tip of the tail beside the cheek to the tail.
const face='M92 73H503L516 320 508 346 503 360 502 385 497 396 490 389 486 392 480 403 477 409.5 470 413 465 417 452 429.5 446 433.8 440 437.9 430 444 420 449.5 410 454.5 400 458.8 390 463 380 467 370 471.4 360 476.4 350 481.4 340 487 330 491.5 315 498 300 503.5 292 505.5 283 504.5 270 498.5 257 494.5 243 488 227 481.5 210 480 87 497Z'
const tail='M530 225H802V704H554Q547 669 510 577L509 495 518 493.5 530.5 489.7 540.5 484 543.5 480.7 531 475 523 469.4 514.8 459.3 508.6 452 506.8 446 513 445.6 522.8 435.6 531.5 424.5 539 411 543.5 401 538 401 528 404.3 520 405.4 511.7 405.4 501 403.3V395L508 352 515 335Z'
// Cut close along the scarf. No fur of the cheek or the tail may stay behind.
const body='M226.5 481.5L231 480 243 487 257 494 270 498.5 283 504 292 505 300 503 315 498 330 491.5 340 487 350 481.5 360 476.5 370 471.5 380 466 390 461.5 400 457 410 452 420 446.5 430 441.8 440 438.3 446 434 452 430 459.5 429 463.5 420 470 413.5 477 409.5 485 406 495 404.8 511.7 407.5 520 407.5 528 406.3 539 403 535.7 412 529 424 520.6 434 511 443.5 506 446 506.6 453.7 513 461.5 521.7 471.8 530 477.2 540.5 480.7 539 482.5 530 487.7 518 491.7 502 493.2 490 491.5 482 488.5 496 555 508 591 559 710H180L190 520 222 492Z'
// The listener looks up from the same head, his lashes a little higher.
const lashes=(rise:number):Eye[]=>[
  {eye:'M160.5 321C159.5 312 157 303 157 293.5C164 300 169 300 173 297C180 291.5 191 291.5 198 299C208.5 310 213.5 330 213.5 348C213.5 360 210 371 201 376L190 367.5L178 360L172.5 358.3C164 350 160.5 337 160.5 321Z',
    open:[210,334-rise,206,316-rise,196,296.6-rise,184,296.6-rise,178,296.6-rise,175,302.5-rise,170,303.2-rise,163,303-rise,159,298.7-rise,161,309-rise,168,310.5-rise,173,306-rise,178,303-rise,185,303-rise,194,303-rise,204,318-rise],
    shut:[210.5,361,209,367,205,370,198,368.5,190,365,181,357.5,173,354.5,166,353,159.5,348,161,357,170,359.5,179,361,188,369,198,374,205,376.5,210.5,369],
    fur:[292,372,'#edd6ae','#f0dbb6','#f8e9ca','#fbf0d5']},
  {eye:'M287 340C287 318 292 302 305 290.5C317 281 336 280.5 347 287.5C353 292 362 293 375.5 283.5C377 296 373.5 301 371 305C375 318 374.5 338 368 348.5L345 355.5L330 363.5L316 371.5L308 377.5C297 372 287 360 287 340Z',
    open:[293,326-rise,297,306-rise,310,286.6-rise,327,286.6-rise,339,286.6-rise,347,294-rise,354,295.8-rise,367,296-rise,373.5,289.7-rise,371,301-rise,361,303.5-rise,353,300-rise,342,293.2-rise,327,293-rise,312,293-rise,302,304-rise],
    shut:[294,358,297,366,302,371.5,312,369,327,360,342,351,357,348.5,367,347.5,375,341,373,351,362,353.5,348,355.5,333,364.5,314,374.5,305,379.5,297,371],
    fur:[284,366,'#e7dabf','#efe5cd','#f3ebd6','#f5edd8'],side:[287,376,'#f3ebd5','#f1e9d3']}
]
const reading=lashes(0),listening=lashes(2.3)
function blink(c:C,u:number,up:boolean,shine:number){
  eyelids(c,up?listening:reading,u)
  // The glint is gone before the lid comes down over it.
  const glint=1-(up?ease(.1,.32,u):ease(.35,.62,u))
  for(const left of [true,false]){
    c.save()
    c.translate(left?188:330,left?333:330)
    c.rotate(left?-.18:-.05)
    if(left&&u>.008)c.scale(.656,1)
    alpha(c,glint*shine,()=>star(c,left?2:-15,up?-11:18,left?2.89:4.18,-.34))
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
  // The fur behind the scarf, for when the tail swings away from it.
  paint(c,'M508 396C508 415 509 435 510 445C511 462 514 478 517.5 498L548 498V396Z',tint(c,0,396,0,498,'#373936','#303130','#26272a'))
  paint(c,'M511 399L531 402Q520 422 517 445Q520 470 526.5 498H520Q515 470 511.5 445Z',tint(c,0,399,0,498,'#7a7b77','#777874','#565755'))
  paint(c,'M508.5 396C508.5 415 509 435 509.7 445C511 462 514 478 517.5 498',null,5.5,'#040405')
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
