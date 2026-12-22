import {type C,type Point,paint,oval,tint,spot,pulse,mix,ease} from '../overture/paint.ts'
import {pencil} from '../overture/hands.ts'
import {hits,decay} from './cues.ts'
import {baton,grip,strike,penLength} from './hand.ts'

type Wrist=ReturnType<typeof grip>
const edge='#16141b',deep='#111119',warm='#ffe2a774'

// Trace from the index, over the knuckles, around the elbow and back.
// The top and bottom of the wrist use the same forearm axis as the sleeve.
function silhouette({roll:r,wristX:x,wristY:y,length:d,dir}:Wrist){
  const m=(a:number,b:number)=>mix(a,b,r)
  const u=Math.cos(dir),v=Math.sin(dir)
  const arm=(i:number,j:number):Point=>[x+u*i-v*j,y+v*i+u*j]
  const p=new Path2D()
  p.moveTo(58,-5)
  p.bezierCurveTo(49,-5,m(50,54),-17,m(62,64),-21)
  p.quadraticCurveTo(m(72,70),m(-24,-28),m(80,78),m(-25,-30))
  p.lineTo(m(78,76),m(-26,-31))
  p.bezierCurveTo(m(88,83),m(-30,-34),m(95,91),m(-34,-35),m(107,100),m(-27,-32))
  p.lineTo(m(104,97),m(-30,-34))
  p.quadraticCurveTo(111,m(-28,-31),m(118,119),m(-15,-24))
  p.bezierCurveTo(m(127,128),m(-2,-17),...arm(-16,-20),...arm(-4,-20))
  p.lineTo(...arm(-6,-22))
  p.quadraticCurveTo(...arm(3,-19),...arm(9,-20))
  p.bezierCurveTo(...arm(15,-20),...arm(.7*d,-26),...arm(d,-26))
  p.bezierCurveTo(...arm(d+32,-26),...arm(d+37,25),...arm(d,27))
  p.lineTo(...arm(d+2,25))
  p.bezierCurveTo(...arm(.71*d,27),...arm(.39*d,20),...arm(4,21))
  p.lineTo(...arm(6,23))
  p.quadraticCurveTo(...arm(-1,21),...arm(-8,22))
  p.bezierCurveTo(...arm(-24,25),m(74,102),m(39,41),m(74,92),m(24,20))
  p.quadraticCurveTo(m(56,78),m(17,21),58,-5)
  p.closePath()
  return p
}

function sleeve(c:C,s:Wrist){
  const {wristX:x,wristY:y,length:d,dir}=s
  c.save()
  c.translate(x,y);c.rotate(dir)
  spot(c,10,-18,53,38,'#ccad865c','#7a756e00')
  paint(c,`M-12 -25 Q-1 -16 10 -18 Q${.81*d} -24 ${d+9} -30 L${d+18} -10 Q${d/2} -18 4 -15 L8 -13 Q-7 -16 -12 -25Z`,'#ead4ad32')
  paint(c,`M-29 7 Q-16 20 10 15 Q${d*.73} 13 ${d+15} 22 L${d+12} 36 H-15 Q-28 23 -29 7Z`,tint(c,-29,0,0,0,'#7a91b300','#7a91b32b'))
  for(let i=0;i<2;i++){
    const a=i*10-7,b=i*7-3
    paint(c,`M${b} ${a} l14 0 6 5 L${d+7} ${a+5} l12 -12`,null,1.5,'#e3dbc181')
    oval(c,b,a,2.15,2.15,'#48423e',0,1.27,'#ddd5bfaa')
  }
  c.restore()
}

function palm(c:C,s:Wrist,p:Path2D){
  const {roll:r}=s,m=(a:number,b:number)=>mix(a,b,r)
  paint(c,p,tint(c,70,-37,m(104,119),m(58,38),'#a78b67','#665549','#403b39','#302e31','#191a25'))
  c.save();c.clip(p)
  sleeve(c,s)
  spot(c,89,5,34,29,'#0f0d13','#121118b2','#12121900')
  c.restore()
  paint(c,p,null,2,edge)
  // Two tucked digits are in shadow, on the far side of the barrel.
  c.save()
  c.translate(m(60,69),m(6,10));c.rotate(-.42*r)
  paint(c,'M0 1 C-2 15 2 26 11 26 C24 26 24 8 18 -2 L13 -6 Z',
    tint(c,1,13,19,16,'#675342','#403733','#23212a','#161520'),1.7,edge)
  paint(c,'M4 15 Q5 23 14 21 Q6 24 4 15','#d6b58460')
  paint(c,'M-5 -10 C-14 -1 -12 13 -5 15 C5 19 13 9 11 -1 L7 -12Z',
    tint(c,-8,6,8,1,'#675140','#473d36','#272328','#13141b'),1.8,edge)
  paint(c,'M-9 1 Q-9 12 -3 13 Q-8 11 -9 1',warm)
  c.restore()
}

function forefinger(c:C,r:number){
  const m=(a:number,b:number)=>mix(a,b,r)
  const finger=new Path2D()
  finger.moveTo(56,-6)
  finger.quadraticCurveTo(m(67,74),-3,m(76,84),m(-9,-15))
  finger.quadraticCurveTo(m(87,89),m(-9,-11),m(92,97),m(-16,-23))
  finger.quadraticCurveTo(m(88,94),-12,m(93,111),1)
  finger.lineTo(57,4)
  paint(c,finger,tint(c,76,-8,m(99,112),0,'#0d0b1199','#100e1200'))
  paint(c,`M55 -6 Q69 -3 ${m(77,84)} ${m(-10,-16)} Q${m(78,84)} ${m(-11,-17)} ${m(79,84)} ${m(-15,-21)}
    Q${m(79,86)} ${m(-12,-17)} ${m(78,85)} ${m(-11,-17)} Q${m(85,92)} ${m(-11,-12)} ${m(94,98)} ${m(-18,-23)}
    Q${m(88,94)} ${m(-9,-12)} ${m(78,84)} ${m(-9,-15)} Q71 -3 55 -6Z`,deep)
  paint(c,`M56 -15 Q${m(60,62)} -22 80 ${m(-23,-29)} L${m(74,75)} ${m(-21,-26)}
    Q${m(92,84)} ${m(-30,-33)} ${m(101,98)} ${m(-28,-31)}
    Q${m(96,86)} ${m(-29,-31)} ${m(80,81)} ${m(-22,-26)} L${m(81,84)} ${m(-24,-28)}
    Q63 -19 56 -15Z`,warm)
}

function thumb(c:C,r:number){
  const m=(a:number,b:number)=>mix(a,b,r)
  const pad=new Path2D()
  pad.moveTo(m(106,120),m(14,10))
  pad.bezierCurveTo(m(94,104),m(14,9),m(87,94),m(-2,-4),m(76,78),m(-7,-4))
  pad.bezierCurveTo(m(66,67),m(-11,-5),m(59,62),m(-5,4),m(62,69),m(6,14))
  pad.bezierCurveTo(m(66,75),m(16,22),m(77,87),m(18,20),m(81,97),m(31,21))
  // Finish beyond the thumb's light pool. Only the pinching edge
  // catches ink. The root disappears into the continuous palm colour.
  const base=new Path2D(pad)
  base.quadraticCurveTo(m(87,110),m(45,28),m(98,128),m(49,25))
  base.lineTo(m(117,139),m(24,12))
  c.save();c.clip(base)
  spot(c,m(65,71),m(-6,-3),46,42,'#b2926c','#77624e','#4c413c','#363234','#322e3300')
  paint(c,`M${m(62,67)} ${m(3,9)} Q${m(64,68)} ${m(-8,-5)} ${m(77,79)} ${m(-5,-2)}
    L${m(72,74)} ${m(-5,-1)} Q${m(77,82)} ${m(-5,-3)} ${m(86,92)} ${m(3,2)}
    Q${m(73,77)} ${m(-5,-3)} ${m(66,71)} ${m(0,5)}
    L${m(69,75)} ${m(-3,1)} Q${m(65,69)} ${m(-1,3)} ${m(62,67)} ${m(3,9)}Z`,'#ffdead7d')
  paint(c,`M${m(62,67)} ${m(2,9)} Q${m(64,72)} ${m(11,18)} ${m(77,83)} ${m(16,17)}
    L${m(75,81)} ${m(13,15)} Q${m(86,97)} ${m(21,17)} ${m(90,124)} ${m(39,25)}
    Q${m(79,87)} ${m(25,25)} 58 12Z`,'#0c0c154a')
  c.restore()
  const soft=c.createRadialGradient(67,2,11,67,2,35)
  soft.addColorStop(0,edge);soft.addColorStop(1,'#17141c00')
  paint(c,pad,null,1.9,soft)
  paint(c,`M${m(106,119)} ${m(14,9)} Q${m(98,106)} ${m(12,8)} ${m(92,99)} ${m(7,4)}
    Q${m(98,107)} ${m(14,10)} ${m(106,119)} ${m(14,9)}Z`,edge)
  paint(c,`M${m(76,89)} ${m(21,20)} Q${m(81,102)} ${m(27,21)} ${m(84,112)} ${m(39,27)}
    Q${m(79,101)} ${m(28,21)} ${m(76,89)} ${m(21,20)}Z`,'#19171cbc')
  return base
}

export function tapArm(c:C,t:number,dx:number,dy:number){
  const pose=baton(t),s=grip(pose)
  const {x,y,angle,wx,lift:k}=pose
  const {ex,ey}=s
  spot(c,ex-18,ey+22,113,20,'#301314ba','#12091200')
  spot(c,wx-27,471,91,18,'#371a0e6e','#371a0e00')
  const touch=ease(451,485,y)
  c.save();c.translate(x+16*(1-touch),Math.max(y,486));c.rotate(-.27)
  c.globalAlpha*=.35+.38*touch-.24*k
  spot(c,37,0,78,6+18*(1-touch),'#29141393','#29141300')
  if(touch>0){
    c.globalAlpha*=touch**3
    spot(c,5,0,10,1.8,'#2b1011de','#421f1200')
    paint(c,'M0 0 Q16 -4 46 -4 L42 4 Q15 2 0 0Z',tint(c,0,0,44,0,'#1c08106e','#31181000'))
  }
  c.restore()
  const ax=640+dx,ay=361+dy
  paint(c,`M${ax-9} ${ay-16} Q${ex-3} ${ay+5} ${ex-19} ${ey-1} L${ex+18} ${ey+18} L${ax+29} ${ay+19}Z`,
    tint(c,ex-17,ay,ex+26,ey,'#65554b','#332f35','#171722'),2,edge)
  c.save();c.translate(x,y);c.rotate(angle)
  const outline=silhouette(s)
  palm(c,s,outline)
  forefinger(c,s.roll)
  c.save();c.clip(outline)
  spot(c,119,8,62,13,'#150e16e3','#160f18a8','#170c1400')
  spot(c,158,8,29,12,'#110c13d6','#0b0c1200')
  c.restore()
  c.restore()
  return {t,x,y,angle,roll:s.roll}
}

// Only the pencil and thumb pass in front of the scarf. Clip the two
// pads separately so their contact never cuts a hole through the thumb.
export function tapPencil(c:C,{t,x,y,angle,roll}:ReturnType<typeof tapArm>){
  c.save();c.translate(x,y);c.rotate(angle)
  paint(c,'M52 -14 Q52 -5 59 -5 Q65 -4 72 -7 Q62 -3 56 -5 Q52 -6 52 -14Z',edge)
  const cut=thumb(c,roll)
  cut.rect(-5,-15,penLength+10,30)
  c.save();c.clip(cut,'evenodd')
  c.clip(new Path2D('M-5 -14 H52 Q51 -5 59 -5 Q64 -4 72 -7 L82 -14 H180 V14 H-5Z'))
  pencil(c,0,0,0,penLength,true)
  c.beginPath();c.rect(41,-7,83,14);c.clip()
  spot(c,74,2,31,20,'#311621df','#33121500')
  c.restore()
  c.restore()
  const flare=Math.max(decay(t,hits.glass,.092),.28*pulse(t,7.65,.64))
  if(flare>0){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha*=flare
    spot(c,strike.x,strike.y,57,43,'#ffecbb','#fda32f7c','#eb511300')
    c.restore()
  }
}
