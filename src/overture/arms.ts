import {source} from './plates.ts'
import {type C,type Point,type Paints,ease,mix,windowed,paint,sheet,spot,tint,oval,pulse} from './paint.ts'
import {pencil} from './hands.ts'
import {emptied} from './kept.ts'

// All registration points below use the 1000-unit desk composition. The shoulder
// is behind the collar, the elbow bears weight on the desk, and hand and
// forearm have one continuous silhouette. No joint caps at the wrists.
const edge='#15131a'
const front=(on='L')=>'M616 334 Q606 390 593 405 Q600 402 604 396 Q604 427 597 438 Q602 435 606 429 Q604 448 621 471 '+on+'721 482 Q733 432 715 400 L723 408 Q718 391 699 361Z'
const side=(on='L')=>'M604 342 Q631 296 710 301 C801 318 883 425 892 501 '+on+'614 483 Q602 448 601 384Z'
// Behind a desk he goes on far below its edge, or on a tall page the wall would show under him.
const onward=['Q632 486 634 520 V1600 H711 V530 Q713 512 ','Q896 535 897 580 V1600 H623 V530 Q621 503 '] as const
// The back edge of the painted desk: its height at x = 0, and how much it falls
// to the right. He sits behind it, and his arms come over it.
export type Desk=readonly [y:number,fall:number]
export function beyond([y,fall]:Desk,down=0){
  const p=new Path2D()
  p.moveTo(-900,y-900*fall+down);p.lineTo(1900,y+1900*fall+down)
  p.lineTo(1900,-1900);p.lineTo(-900,-1900);p.closePath()
  return p
}
export function wood([y,fall]:Desk){
  const p=new Path2D()
  p.moveTo(-900,y-900*fall);p.lineTo(1900,y+1900*fall)
  p.lineTo(1900,2600);p.lineTo(-900,2600);p.closePath()
  return p
}
export function chest(c:C,x:number,y:number,desk?:Desk){
  if(desk){
    c.save();c.clip(beyond(desk))
    body(c,x,y,...onward)
    // Down there the edge of the desk takes the light away from him.
    const [at,fall]=desk,low=at+700*fall
    c.translate(x,y)
    paint(c,front(onward[0]),tint(c,700+20*fall-x,low-20-y,700-x,low-y,'#1b0e0a00','#1b0e0a4a','#1b0e0ab8'))
    c.restore()
    c.save();c.clip(wood(desk))
    spot(c,742+x*.5,low+42*fall+3,176,19,'#170a06c4','#170a0600')
    c.restore()
    c.save();c.lineCap='round'
    paint(c,'M'+(600+x)+' '+(at+(600+x)*fall)+'L'+(889+x)+' '+(at+(889+x)*fall),null,1.7,'#1a100e')
    c.restore()
    return
  }
  body(c,x,y)
}
function body(c:C,x:number,y:number,white?:string,dark?:string){
  c.save()
  c.translate(x,y)
  paint(c,side(dark),
    tint(c,683,381,848,432,'#342e32','#24222a','#242733','#171823'),2.1,edge)
  paint(c,'M761 326 Q863 397 886 482 Q862 428 822 413 Q842 421 847 428 L794 393Z','#73829b')
  paint(c,'M772 337 Q838 385 864 432 L839 407 Q855 417 854 422Z','#b9c7d8')
  // Behind a desk the two traces go down with him. Without one a dot stands beside their ends.
  const [one,two]=dark?['L847 498 V1600 ','L861 500 V1600']:['','']
  paint(c,'M798 410 L813 435 L827 442 L840 472 '+one+'M810 403 L825 425 L839 431 L855 475'+two,null,1.9,'#9f9eac8a')
  if(!dark)oval(c,824,461,2.3,2.3,'#898997')
  paint(c,front(white),
    tint(c,619,391,701,461,'#aa8362','#ebd6ac','#fff8e4','#e8ddca','#978c81'),1.85,edge)
  paint(c,'M614 407 Q611 433 620 440 L615 426 Q627 444 637 451 Q614 412 640 407Z','#e2c89e')
  paint(c,'M674 440 Q702 425 704 409 L704 416 L710 404 Q713 429 693 439 L699 432Z','#cdba9b8c')
  c.restore()
}
export function collar(c:C,p:{torso:CanvasImageSource},x:number,y:number,desk?:Desk) {
  c.save()
  if(desk)c.clip(beyond(desk))
  c.translate(x+459,y+234)
  c.scale(.442,.471)
  c.clip(new Path2D('M261 215 L270 21 H959 V270 H777 L711 213 L699 191 L665 175 Q624 197 592 237 Q552 284 459 344 Q415 369 373 425 Q299 343 278 235Z'))
  c.drawImage(p.torso,0,0,1024,1024)
  c.restore()
}

// The forearm that props up his cheek is a cel of its own, and it ends above
// the elbow. The torso drawing's shoulder carries on from there: both have the
// same forked trace on the upper arm. Lay one fork over the other, hang the
// shoulder from the knot of the scarf, and draw it between chest and collar.
const knot=[680,185],fork=[761,454]
export const knotAt:Point=[459+.442*knot[0],234+.471*knot[1]]
export function forkAt(x:number,y:number,angle:number):Point{
  const u=-111+602*177/810,v=-215+710*236/1080
  return [x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle)]
}
export function proppedShoulder(c:C,p:Paints,[x,y]:Point,[ex,ey]:Point){
  const u=.442*(fork[0]-knot[0]),v=.471*(fork[1]-knot[1])
  const k=Math.hypot(ex-x,ey-y)/Math.hypot(u,v)
  c.save()
  c.translate(x,y);c.rotate(Math.atan2(ey-y,ex-x)-Math.atan2(v,u))
  c.scale(.442*k,.471*k);c.translate(-knot[0],-knot[1])
  c.clip(new Path2D('M576 330L600 200L660 150L720 168L800 300L802 455L796 485L778 525H610Z'))
  c.drawImage(p.torso,0,0,1024,1024)
  c.restore()
}
// Both paws use the same filtered plate. Chromium can otherwise switch
// the WebP decode size between the two scales on the first frame.
let paws:HTMLCanvasElement|undefined
emptied(()=>{paws=undefined})
export function proppingPaw(c:C,image:HTMLImageElement,x:number,y:number,angle:number,size=1){
  if(!paws){
    const q=sheet(540,720)
    q.imageSmoothingQuality='high'
    q.drawImage(source(image),0,0,540,720)
    // Past the crease of the elbow the fur of the upper arm takes over.
    q.scale(540/810,720/1080)
    q.globalCompositeOperation='destination-out'
    paint(q,'M497 634L508 641L519 652L532 666L543 678L558 706L566 733L581 745L584 770L598 790V830H700V600H490Z',tint(q,591,772,605,810,'#000','#0000'))
    paws=q.canvas
  }
  c.save();c.translate(x,y);c.scale(size,Math.abs(size));c.rotate(angle)
  c.drawImage(paws,-111,-215,177,236)
  c.restore()
}

// `alone`: only the arm, for a scene that has its shadow on the table and the scarf on sheets of their own.
export function writingArm(c:C,p:Paints,dx:number,dy:number,t:number,poster:boolean,withPencil=true,clear=0,desk?:Desk,alone=false){
  const up=windowed(t,7.24,7.81,10.81,12.2)
  const poised=windowed(t,9.67,10.18,10.38,10.95)
  const set=poster?1:ease(15.71,16.37,t)
  const release=poster?1:ease(16.33,17.07,t)
  const turn=windowed(t,43.17,44.86,45.2,46)
  const slide=ease(43.45,44.7,t)
  const follow=ease(44.32,45,t)
  const flex=1-release
  const lift=13*Math.sin(release*Math.PI)
  const move=up*(1-.27*poised)
  // The forearm rolls down after the underline. The eraser arrives on the
  // table before the fingertips part. The pencil stays put when he lifts.
  const wx=696+4*release+6*move+34*slide+19*follow+dx*.08+70*clear
  const wy=476-26*move-6*poised-lift-2*release-11*turn+44*follow-37*clear
  const ex=780+dx*.66+6*up+27*slide+38*clear,ey=454-4*move-2*turn-14*clear
  const sx=753+dx,sy=339+dy
  const angle=mix(-.943+.043*Math.sin(3.08*t)-.055*poised,-.218,set)
  const tx=mix(wx-105,510,set)+101*slide
  const ty=mix(wy+48,523,set)-54*slide
  const tilt=angle+.372*slide
  const length=175
  const x=ex-wx,y=ey-wy,a=sx-wx,b=sy-wy
  if(!alone){
    spot(c,ex-26,ey+23,99,24,'#25100edb','#1c0f0c00')
    spot(c,wx-28,505-17*turn,99,23,'#2b1910a2','#28110700')
  }
  if(withPencil){
    c.save()
    c.translate(tx+2,ty+5+move*20)
    c.rotate(mix(-.12,tilt,set))
    c.scale(1,1+move)
    spot(c,78,0,111,9,'#2c150c9c','#29150000')
    c.restore()
    if(set===1)pencil(c,tx,ty,tilt,length)
  }
  // The upper arm turns away behind his elbow. Fold and rim light describe
  // which part overlaps when the forearm is raised.
  c.save();c.translate(wx,wy)
  const upper=new Path2D()
  upper.moveTo(a-38,b-6)
  upper.quadraticCurveTo(a-9,b-46,a+20,b-3)
  upper.bezierCurveTo(a+46,b+28,x+30,y-49,x+31,y+5)
  upper.lineTo(x+34,y+17)
  upper.lineTo(x+29,y+13)
  upper.quadraticCurveTo(x+31,y+25,x+17,y+30)
  upper.lineTo(x+19,y+25)
  upper.quadraticCurveTo(x+16,y+32,x+11,y+33)
  upper.lineTo(x+13,y+26)
  upper.lineTo(x-39,y+12)
  upper.quadraticCurveTo(x-48,y-51,a-57,b+20)
  upper.closePath()
  paint(c,upper,tint(c,a-52,b+47,x+27,y-54,'#19191d','#433e3b','#494342','#303039','#212531'),2.2,edge)
  c.save();c.clip(upper)
  c.translate(a,b)
  paint(c,'M13 -13 Q60 62 48 124 Q48 47 12 12 L27 29Z','#a5b7cd66')
  paint(c,'M-43 7 Q-5 40 25 116 L6 134 Q6 98 -15 75 L-9 90 Q-29 63 -43 7','#10111954')
  paint(c,'M-16 -15 L3 12 L-3 25 L1 47 L16 54 L26 91 M-34 12 L-20 24 L-22 40 L-15 53 L-3 59 L6 90 M0 -6 L18 21 L15 34 L25 45 L33 88',null,1.9,'#bfc1ca95')
  oval(c,-34,12,3.1,3.1,'#454043',0,1.85,'#a7a2a0')
  oval(c,6,90,3.2,3.2,'#403e40',0,1.8,'#ada9a4')
  oval(c,14,34,5,5,'#3b393b',0,1.9,'#a3a6a9')
  spot(c,33,87,12,12,'#ded4ca81','#9ab0b900')
  oval(c,33,87,3.7,3.7,'#c3c4d39c')
  c.restore()

  if(!alone){c.save();c.translate(-wx,-wy);collar(c,p,dx,dy,desk);c.restore()}
  if(set<1){
    paint(c,'M-84 2 Q-88 -25 -59 -29 Q-39 -30 -35 -14 L-66 4Z',tint(c,-78,-21,-62,2,'#85694e','#4b3d36','#211e22'),2,edge)
    if(withPencil)pencil(c,tx-wx,ty-wy,tilt,length)
  }
  const s=flex+turn*.55, index=9*flex+5*turn
  const fur=new Path2D()
  fur.moveTo(x-4,y-26)
  fur.bezierCurveTo(x-40,y-33,22,-33,-11,-20-4*s)
  fur.bezierCurveTo(-37,-19-17*s,-55,-28-8*s,-79+index,-10-8*s)
  fur.bezierCurveTo(-93+index,-2-8*s,-103+index,20-12*s,-94+index,25-12*s)
  fur.bezierCurveTo(-87+index,31-11*s,-80+index,21-12*s,-68+index*.6,12-7*s)
  fur.bezierCurveTo(-78+index*.33,27-3*s,-65,42-2*s,-51+index*.3,37-3*s)
  fur.bezierCurveTo(-43+index*.5,48-2*s,-28,43,-22,30-3*s)
  fur.quadraticCurveTo(-5,34-5*s,9,21)
  fur.bezierCurveTo(27,18,x-10,y+43,x+17,y+20)
  fur.quadraticCurveTo(x+25,y+15,x+24,y+1)
  fur.quadraticCurveTo(x+20,y-25,x-4,y-26)
  const shade=tint(c,-59,-25,-50,40,'#a08664','#5c5347','#423e3c','#37343a','#252530','#151622')
  paint(c,fur,shade)
  c.save();c.clip(fur)
  const lower=new Path2D()
  lower.moveTo(-65,1)
  lower.bezierCurveTo(-22,-1,x-25,y+12,x+29,y-26)
  lower.lineTo(x+25,y+47);lower.lineTo(-63,47)
  paint(c,lower,tint(c,-19,3,49,y+9,'#1d1d2900','#22222c73','#12151e91'))
  spot(c,x+3,y+8,60,61,'#272932e6','#2a2a3300')
  const light=new Path2D()
  light.moveTo(-92,11-9*s)
  light.bezierCurveTo(-65,-19-14*s,-43,-18-9*s,-17,-16-5*s)
  light.quadraticCurveTo(-66,-17-15*s,-92,11-9*s)
  paint(c,light,'#ffdda44d')
  const fold=new Path2D()
  fold.moveTo(-11,-20-4*s)
  fold.bezierCurveTo(25,-29,x-42,y-29,x-17,y-24)
  fold.bezierCurveTo(x-40,y-22,25,-27,-11,-20-4*s)
  paint(c,fold,'#dabf9b52')
  // Lay out the three traces across the width of the forearm. Their spacing
  // stays constant as he rolls the pencil away and turns his wrist.
  c.save()
  c.rotate(Math.atan2(y,x))
  const span=Math.hypot(x,y)
  for(let j=0;j<3;j++){
    const u=10-j*5,v=(j-1)*11,arc=new Path2D()
    arc.moveTo(u,v)
    arc.lineTo(span*.44,v-3.2)
    arc.lineTo(span*.59,v+1.7)
    arc.lineTo(span*.936,v-1.5)
    paint(c,arc,null,1.68,'#b3b4bcb5')
    if(j!==2)oval(c,u,v,2.68,2.68,'#413e41',0,1.53,'#bcb7b4')
  }
  c.restore()
  const inner=new Path2D()
  inner.moveTo(x-23,y+28)
  inner.bezierCurveTo(x,y+22,x+21,y+13,x+20,y-7)
  inner.lineTo(x+21,y+34)
  paint(c,inner,'#617a9545')
  paint(c,'M-71 24 Q-70 1 -42 -3 Q-60 4 -61 17 Q-57 13 -54 12 Q-69 31 -48 36 Q-63 43 -71 35Z','#13121857')
  paint(c,'M-49 39 Q-50 20 -31 9 Q-42 21 -42 30 Q-40 27 -36 25 Q-42 39 -16 22 L-16 44 L-48 49Z','#12121c69')
  paint(c,'M-55 -12 Q-45 -19 -33 -16 L-48 -14 L-41 -13 Q-49 -14 -55 -12','#fff2df22')
  c.restore()
  // Taper the contour at the return into the elbow. There is no separate
  // outline across the wrist, including the moving grip and the relaxed paw.
  c.save()
  const lock=new Path2D()
  lock.moveTo(x-3,y-29);lock.quadraticCurveTo(x+17,y-16,x+24,y+9)
  lock.lineTo(x+56,y+90);lock.lineTo(-127,101);lock.lineTo(-127,-129);lock.lineTo(x-33,y-71)
  c.clip(lock)
  paint(c,fur,null,2.04,edge)
  c.restore()
  c.save();c.translate(-68+index*.6,12-7*s)
  paint(c,'M-4 3 Q2 -4 9 -9 Q3 -7 0 0 Q-4 4 -4 3',edge)
  c.restore()
  paint(c,'M-51 38 Q-55 24 -39 12 Q-50 24 -48 40Z',edge)
  paint(c,'M-26 33 Q-22 29 -20 21 L-20 30Z',edge)
  c.restore()
}
