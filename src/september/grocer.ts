import {type C,paint,spot,tint,oval,mix,ease} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {groceries,watch} from './watch.ts'

// A single grocery pose. Both hands and the bag turn with the upper body.
// The tail moves behind the hips. The feet stay planted on the tiles.
const feet=new Path2D('M332 703L394 712L447 681L588 674L624 707Q634 743 624 783L632 799L650 978H294V795Z')
const tail=new Path2D('M620 638L618 680Q629 704 628 751L627 795L633 822H1016V272H683L666 435L620 566Z')
const torso=new Path2D('M89 338H287L319 392L349 423L397 440Q421 458 460 450L551 421L564 422L564 453Q577 461 593 520L600 595L631 682L629 718L495 735L375 727L117 681Z')
const scarf=new Path2D('M553 421L573 416L595 400L659 392L643 487L590 489L558 456Z')
const head=new Path2D('M290 97H634V382L604 392L576 411Q552 427 532 431Q465 453 438 451Q417 451 402 439L384 436L335 418L312 379L298 355Z')
const left=new Path2D('M366 338C356 317 367 288 378 295C391 300 392 336 379 346Q374 344 366 338Z')
const right=new Path2D('M462 351C442 332 452 291 477 293C500 293 509 321 496 340Q478 344 462 351Z')
const farLid=new Path2D('M357 308Q358 274 377 279Q392 282 392 318L389 348L375 350L357 340Z')
const nearLid=new Path2D('M448 341C442 305 460 279 477 279Q496 279 516 297Q512 320 515 349L453 362Z')

function eye(c:C,near:boolean,look:number,blink:number){
  const mask=near?right:left
  const x=(near?465:374)-look*(near?2.4:3.6)
  const y=(near?334:329)-look*(near?17:14)
  const w=near?15:10.3,h=near?19:16.8
  c.save()
  c.clip(mask)
  paint(c,mask,tint(c,x,293,x,346,'#aea9ac','#fffdf4','#fffaf0'))
  oval(c,x,y,w,h,tint(c,x,y-h,x,y+h,'#1a1112','#130c0f','#4e3020','#a55b29'),-.095,1.86,'#160d0d')
  oval(c,x-1.2,y-.88,w*.67,h*.689,'#100b0e')
  oval(c,x+4,y-8.4,3.46,4.52,'#fff9db',-.27)
  oval(c,x+6.8,y-1.7,1.34,1.57,'#f3c06e')
  c.restore()
  if(!blink)return
  c.save()
  c.clip(near?nearLid:farLid)
  const top=mix(285,near?366:353,blink)
  const a=near?436:347,b=near?521:400
  const curve=mix(-7,13,blink)
  paint(c,`M${a} 266H${b}V${top-8}Q${(a+b)*.5} ${top+curve} ${a} ${top-6}Z`,tint(c,x,280,x,346,'#f5e8cc','#e7ce9e','#faedce'))
  c.globalAlpha*=ease(.04,.2,blink)
  const height=mix(289,near?339:335,ease(.03,.83,blink))
  const outer=height-mix(-4,16,blink)
  const inner=height-mix(2,6,blink)
  const edge=near?506:359,corner=near?451:389
  const mid=(edge+corner)/2
  paint(c,`M${corner} ${inner}Q${mid} ${height+12} ${edge} ${outer}Q${mid} ${height+3} ${corner} ${inner}Z`,'#231518')
  c.restore()
}

export function grocer(c:C,t:number,im:HTMLImageElement){
  const art=source(im),p=watch(t)
  function piece(mask:Path2D){
    c.save()
    c.clip(mask)
    c.drawImage(art,0,0,1024,1024)
    c.restore()
  }
  c.save()
  c.translate(groceries.x,groceries.y)
  c.scale(groceries.scale,groceries.scale)
  spot(c,518,920,312,61,'#50270b92','#693a1a52','#48270e00')
  spot(c,391,912,109,21,'#2e1715f0','#3e281700')
  spot(c,571,939,92,26,'#2e1715f0','#3e281700')
  c.save()
  c.translate(611,733)
  c.rotate(p.sweep)
  c.translate(-611,-733)
  paint(c,'M604 685L641 688L646 793Q624 786 606 767Z','#231e25')
  piece(tail)
  c.restore()
  piece(feet)
  c.translate(473,704+p.lift)
  c.rotate(p.lean)
  c.translate(-473,-704)
  c.save()
  c.translate(560,435)
  c.rotate(-.6*p.sweep+.03*Math.sin(t*4.64))
  c.translate(-560,-435)
  piece(scarf)
  c.restore()
  piece(torso)
  // Fill the underside of the neck exposed by the turn. The scarf sits
  // below the jaw even at his highest glance toward the robot.
  paint(c,'M397 441Q394 419 390 401Q469 385 553 400L551 421Q488 456 427 465Q403 455 397 441Z',
    tint(c,394,420,523,434,'#886959','#e2d3bd','#aa9ea3','#49434a'),3.2,'#201519')
  c.translate(472,432)
  c.rotate(p.pitch)
  c.translate(-472,-432)
  piece(head)
  eye(c,false,p.gaze,p.blink)
  eye(c,true,p.gaze,p.blink)
  c.restore()
}
