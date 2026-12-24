import {source} from './plates.ts'
import {type C,type Point,type Paints,ease,mix,windowed,paint,sheet,spot,tint,oval,pulse} from './paint.ts'
import {pencil} from './hands.ts'

// All registration points below use the 1000-unit desk composition. The shoulder
// is behind the collar, the elbow bears weight on the desk, and hand and
// forearm have one continuous silhouette. No joint caps at the wrists.
const edge='#15131a'
export function chest(c:C,x:number,y:number){
  c.save()
  c.translate(x,y)
  paint(c,'M604 342 Q631 296 710 301 C801 318 883 425 892 501 L614 483 Q602 448 601 384Z',
    tint(c,683,381,848,432,'#342e32','#24222a','#242733','#171823'),2.1,edge)
  paint(c,'M761 326 Q863 397 886 482 Q862 428 822 413 Q842 421 847 428 L794 393Z','#73829b')
  paint(c,'M772 337 Q838 385 864 432 L839 407 Q855 417 854 422Z','#b9c7d8')
  paint(c,'M798 410 L813 435 L827 442 L840 472 M810 403 L825 425 L839 431 L855 475',null,1.9,'#9f9eac8a')
  oval(c,824,461,2.3,2.3,'#898997')
  paint(c,'M616 334 Q606 390 593 405 Q600 402 604 396 Q604 427 597 438 Q602 435 606 429 Q604 448 621 471 L721 482 Q733 432 715 400 L723 408 Q718 391 699 361Z',
    tint(c,619,391,701,461,'#aa8362','#ebd6ac','#fff8e4','#e8ddca','#978c81'),1.85,edge)
  paint(c,'M614 407 Q611 433 620 440 L615 426 Q627 444 637 451 Q614 412 640 407Z','#e2c89e')
  paint(c,'M674 440 Q702 425 704 409 L704 416 L710 404 Q713 429 693 439 L699 432Z','#cdba9b8c')
  c.restore()
}
export function collar(c:C,p:{torso:CanvasImageSource},x:number,y:number) {
  c.save()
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

export function writingArm(c:C,p:Paints,dx:number,dy:number,t:number,poster:boolean,withPencil=true,clear=0){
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
  spot(c,ex-26,ey+23,99,24,'#25100edb','#1c0f0c00')
  spot(c,wx-28,505-17*turn,99,23,'#2b1910a2','#28110700')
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

  c.save();c.translate(-wx,-wy);collar(c,p,dx,dy);c.restore()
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

// The last terminal illuminates as the fingertip reaches its edge. In the
// vertical composition the windows are above his head and he follows by eye.
export function readingArm(c:C,x:number,y:number,gx:number,t:number,vertical:boolean,corner=0){
  const point=vertical?0:windowed(t,8.03,9.91,10.21,11.78)
  const startle=pulse(t,10.5,.148)
  const arc=27*Math.sin(Math.PI*point)
  const stretch=vertical?0:windowed(t,8.2,9.46,10.48,11.68)
  const raised=point
  const phone=ease(366,450,gx)
  // When the pencil is clear, the other paw takes the corner of the leaf.
  const reach=Math.max(corner,ease(43.76,44.95,t))
  const restX=mix(512+10*phone,558,reach)
  const restY=mix(431+2*phone,455,reach)-12*Math.sin(Math.PI*reach)
  const wx=mix(restX,410,point)+startle*11-arc*.62
  const wy=mix(restY,299,point)-arc-7*startle
  const elbowX=mix(559+11*phone,597,reach)-53*point-arc*.18
  const elbowY=417+9*reach-61*point-.29*arc
  const ex=elbowX-wx,ey=elbowY-wy,ax=603+x+21*reach-wx,ay=367+y-wy
  const rot=.45*point+.05*startle+.01*arc
  const ca=Math.cos(rot),sa=Math.sin(rot)
  function local(u:number,v:number):Point{return [u*ca-v*sa,u*sa+v*ca]}
  c.save()
  c.globalAlpha*=(1-.8*raised)*(1-.46*Math.sin(reach*Math.PI))
  spot(c,restX+26,447+21*reach,93,18,'#261208da','#2d1c1100')
  spot(c,restX-35,455+21*reach,65,15,'#210c06af','#34180300');c.restore()

  c.save();c.translate(wx,wy)
  const paw=new Path2D()
  const index=stretch
  // Draw from shoulder, around the articulated elbow and four digits,
  // returning on the underside of the arm. Wrist tangent follows pronation.
  const deep=14*raised
  paw.moveTo(ax-19,ay-18)
  paw.bezierCurveTo(ax-33,ay-8,ex+10,ey-26+deep,ex-8+deep*1.7,ey-24)
  paw.bezierCurveTo(ex-24+deep,ey-19-16*raised,...local(16,-16),...local(-9,-17))
  const curve=(u:number,v:number,a:number,b:number,r:number,s:number)=>paw.bezierCurveTo(...local(u,v),...local(a,b),...local(r,s))
  const tip=-78-index*26,base=15-19*index
  const bend=(rest:number[],tap:number[])=>{
    const pt=rest.map((n,i)=>mix(n,tap[i],index))
    curve(pt[0],pt[1],pt[2],pt[3],pt[4],pt[5])
  }
  bend([-36,-20,-67,-18,-76,7],[-32,-24,-67,-23,-92,-23])
  bend([-81,17,-76,21,-70,19],[-108,-23,-112,-4,-95,0])
  bend([-75,25,-62,31,-55,25],[-83,1,-67,-1,-60,2])
  bend([-52,32,-43,31,-35,23],[-64,15,-57,22,-47,21])
  bend([-25,14,-13,17,-19,24],[-45,29,-33,30,-26,26])
  bend([-25,36,-12,40,-5,30],[-16,35,-2,34,4,25])
  bend([0,25,10,27,14,16],[10,23,16,14,16,12])
  paw.bezierCurveTo(...local(39-11*raised,12+24*raised),ex-40*raised-5,ey+29,ex-6,ey+27)
  paw.lineTo(ex-12,ey+30)
  paw.quadraticCurveTo(ex+1,ey+31,ex+9,ey+27)
  paw.lineTo(ex+4,ey+32)
  paw.bezierCurveTo(ex+21,ey+26,ax-10,ay+63-29*raised,ax+14,ay+54-12*raised)
  paw.lineTo(ax+30,ay+9);paw.closePath()
  const fur=tint(c,-27,-31,ex*.38,23+ey*.7,'#8c765a','#584b3e','#3e3836','#292831','#201f27')
  paint(c,paw,fur,2,edge)
  c.save();c.clip(paw)
  const dark=new Path2D()
  dark.moveTo(...local(-15,22))
  dark.bezierCurveTo(...local(13,2),ex-19,ey+23,ex+12,ey+14)
  dark.quadraticCurveTo(ax-17,ay+34,ax+34,ay+9)
  dark.lineTo(ax+34,ay+135);dark.lineTo(-70,ey+90)
  paint(c,dark,'#1616205c')
  const furClip=new Path2D()
  furClip.moveTo(ax-18,ay-12)
  furClip.bezierCurveTo(ax-34,ay-12,ex+5,ey-24,ex-9,ey-21)
  furClip.quadraticCurveTo(ex+14,ey-19,ax-18,ay-12)
  paint(c,furClip,'#edcf9154')
  for(let j=0;j<2;j++){
    const trace=new Path2D(),ix=ex+11*j,iy=ey-12+j*5+6*raised*j
    trace.moveTo(ax-18+j*7,ay+3)
    trace.lineTo(mix(ix,ax,.32),mix(iy,ay,.32))
    trace.lineTo(ix,iy)
    trace.lineTo(ix-10,iy-3)
    trace.lineTo(...local(17+j*11+14*raised,-8+6*j))
    paint(c,trace,null,1.64,'#eddac490')
  }
  c.rotate(rot)
  c.save();c.globalAlpha*=1-raised
  const arch=new Path2D()
  arch.moveTo(tip+6,base-9);arch.quadraticCurveTo(-63,-28-25*index,-13,-12-8*index)
  arch.quadraticCurveTo(-58,-22-18*index,tip+6,base-9)
  paint(c,arch,'#ffe2a360')
  const fingers=new Path2D()
  fingers.moveTo(-70,21-index*27)
  fingers.quadraticCurveTo(-70,-1-index*10,-53,-7-index*10)
  fingers.quadraticCurveTo(-67,2-9*index,-68,22-28*index)
  fingers.moveTo(-55,26-index*14)
  fingers.quadraticCurveTo(-56,4-index*5,-37,-1-6*index)
  fingers.quadraticCurveTo(-52,4-4*index,-53,27-12*index)
  fingers.moveTo(-36,25-index*10)
  fingers.quadraticCurveTo(-26,12-7*index,-14,12-7*index)
  fingers.lineTo(-20,23-7*index)
  fingers.quadraticCurveTo(-18,11-6*index,-36,25-index*10)
  paint(c,fingers,'#181418')
  c.restore()
  if(index>0){
    c.save();c.globalAlpha*=index
    paint(c,'M-66 4 Q-52 -2 -39 -2 Q-60 0 -58 17Z M-48 23 Q-46 12 -33 9 Q-44 16 -44 25Z M-28 29 Q-29 15 -17 12 Q-27 17 -24 31Z',edge)
    paint(c,'M-103 -14 Q-96 -23 -66 -20 Q-95 -20 -103 -14','#ffcc88c5')
    c.restore()
  }
  paint(c,'M-53 -4 Q-41 -12 -33 -11 Q-45 -9 -53 -4 M-48 -2 Q-42 -6 -34 -6 Q-44 -4 -48 -2','#efd9b454')
  c.restore()
  if(index>0){
    c.save();c.rotate(rot);c.globalCompositeOperation='screen'
    c.globalAlpha*=.62*index
    spot(c,-105,-15,54,38,'#ffb542b8','#ff7e1e00');c.restore()
  }
  c.restore()
}
