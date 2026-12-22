import {type C,paint,oval,tint,spot,pulse} from '../overture/paint.ts'
import {pencil} from '../overture/hands.ts'
import {hits,decay} from './cues.ts'
import {baton,strike} from './hand.ts'

const edge='#1c1418'
export function tapArm(c:C,t:number,dx:number,dy:number){
  const {x,y,angle,wx,wy,lift:k}=baton(t)
  const ax=640+dx,ay=361+dy
  const ex=601-9*k,ey=433-18*k
  spot(c,ex-18,450,113,20,'#301314ba','#12091200')
  spot(c,wx-40,474,95,24,'#371a0e6e','#371a0e00')
  c.save()
  c.translate(x+13*k,486)
  c.rotate(-.3)
  c.globalAlpha*=.65-.4*k
  spot(c,27,0,78,6+21*k,'#291413a0','#29141300')
  c.restore()
  const arm=new Path2D()
  arm.moveTo(ax-9,ay-16)
  arm.bezierCurveTo(ax-47,ay+12,ex+14,ey-30,ex-4,ey-27)
  arm.quadraticCurveTo(ex-17,ey-27,wx+12,wy-22)
  arm.bezierCurveTo(wx-11,wy-26,wx-21,wy+3,wx-10,wy+17)
  arm.bezierCurveTo(wx+4,wy+32,ex-28,ey+19,ex-9,ey+26)
  arm.lineTo(ex-10,ey+29);arm.quadraticCurveTo(ex+16,ey+31,ex+22,ey+18)
  arm.lineTo(ax+29,ay+21);arm.closePath()
  paint(c,arm,tint(c,wx,wy-39,ex-23,ey+21,'#927055','#594c40','#342e30','#24212b','#151721'),2.1,edge)
  c.save();c.clip(arm)
  paint(c,`M${wx+9} ${wy-23}Q${ex-10} ${ey-17} ${ex+12} ${ey-28}L${ex+6} ${ey-14}Q${ex-17} ${ey-7} ${wx+14} ${wy-16}`,'#d4b78b59')
  for(let j=0;j<2;j++){
    const p=new Path2D(),s=8*j
    p.moveTo(ax-9+s,ay+16)
    p.lineTo(ex+13+s,ey-7+s);p.lineTo(ex-6,ey-5+s)
    p.lineTo(wx+18,wy-10+s)
    paint(c,p,null,1.75,'#cdbca697')
    oval(c,wx+18,wy-10+s,2.1,2.1,'#463f3b',0,1.35,'#cebea5')
  }
  c.restore()

  c.save();c.translate(wx,wy)
  c.rotate(angle*.52+.125)
  const fur=tint(c,-22,-36,11,30,'#af875c','#655345','#393436','#26232b','#1b1820')
  paint(c,'M27 8 Q29 -19 7 -27 Q-7 -34 -23 -26 C-40 -26 -51 -6 -46 6 Q-43 15 -34 18 Q-30 26 -19 27 Q-8 31 0 24 L13 13',fur,2.1,edge)
  for(let k=0;k<3;k++){
    c.save();c.translate(-34+13*k,11+3*k);c.rotate(-.33)
    paint(c,'M-10 -8 C-12 5 -10 10 -2 10 C4 10 10 5 9 -8',tint(c,-9,-4,0,9,'#46382e','#302b2b','#17171c'),1.6,edge)
    paint(c,'M-8 1 Q-7 7 -2 8 Q-7 9 -8 1','#eab57d55');c.restore()
  }
  c.restore()
  pencil(c,x,y,angle,177,true)
  // Two bent digits come over the shaft, with a thumb on our side.
  c.save();c.translate(wx,wy);c.rotate(angle)
  paint(c,'M-23 -10 C-19 -25 -6 -34 7 -24 C14 -18 14 -11 11 -6 Q8 0 2 -3 L-5 -12 Q-9 -4 -17 -5Z',tint(c,-11,-28,4,-3,'#b39068','#5d5045','#453c37','#231d22'),1.9,edge)
  paint(c,'M-43 -7 C-40 -24 -24 -31 -13 -27 C-3 -25 5 -12 2 -6 C-4 4 -14 -14 -18 -13 Q-24 -7 -30 -6 Q-35 -6 -43 -7Z',tint(c,-27,-27,-17,-4,'#b08f68','#6f5c49','#383031','#2a2529'),1.85,edge)
  paint(c,'M-38 -12 Q-29 -30 -17 -25 Q-26 -25 -29 -19 L-24 -20 Q-33 -16 -38 -12','#fcdb9d6e')
  paint(c,'M-20 -13 Q-17 -18 -16 -17 L-11 -14 Q-16 -16 -20 -13Z','#1d1520ad')
  paint(c,'M16 6 C5 8 -6 4 -17 1 C-32 -4 -39 5 -32 14 C-22 25 -12 29 1 27 Q15 27 23 16',tint(c,-9,1,-13,24,'#91735b','#544839','#3b3332','#24232a'),1.8,edge)
  paint(c,'M-30 6 Q-29 1 -18 4 L-9 8 L-18 6 L-16 8 Q-28 4 -30 9Z','#f8d69471')
  paint(c,'M-28 14 Q-15 27 10 22 L6 25 Q-18 29 -28 14Z','#1b172084')
  c.restore()
  const warm=Math.max(decay(t,hits.glass,.092),.28*pulse(t,7.65,.64))
  if(warm>0){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha*=warm
    spot(c,strike.x,strike.y,57,43,'#ffecbb','#fda32f7c','#eb511300')
    c.restore()
  }
}
