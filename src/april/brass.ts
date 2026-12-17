import {type C,tint,spot,paint,oval,ease,pulse} from '../overture/paint.ts'
import {keyPose,keyContact} from './glassMotion.ts'

// The bow, shaft and bit stay on the desk even as the lens follows the flight.
export function key(c:C,t:number,star:HTMLCanvasElement){
  const {x,y,angle}=keyPose(t)
  const hit=pulse(t,keyContact,.195)
  c.save();c.translate(x,y);c.rotate(angle)
  spot(c,65,6,113,15,'#130811d1','#210d04bc','#170e0300')
  spot(c,0,4,42,23,'#240f06cd','#21100a00')
  c.scale(1,.715)
  const edge='#2b191a'
  const bit='M111 1H137V19H129V12H121V23H111Z'
  paint(c,'M111 2L137 0L141 4V23H132L129 20H125V26H114Z','#6b3821',1.7,edge)
  paint(c,bit,tint(c,111,7,137,7,'#b57336','#ffe2a2','#9e572e'),1.5,edge)
  paint(c,'M17 -5H118Q128 -7 140 -6Q150 2 140 9H19Z','#7b4522',1.8,edge)
  paint(c,'M16 -6H139Q145 0 139 6H15Z',
    tint(c,0,-7,0,7,'#6e3c21','#ffdea0','#bd853b','#7a3f21','#4b291b'),1.35,edge)
  paint(c,'M34 -3 H108 M119 -3 H136',null,1.2,'#ffe6bc')
  const brass=tint(c,-17,-14,6,21,'#ae692d','#ffe398','#dc9441','#8b4f29','#f1bb66')
  const ring=new Path2D()
  ring.arc(0,0,25.5,0,Math.PI*2)
  ring.moveTo(18,0);ring.arc(0,0,18,0,Math.PI*2,true)
  c.save();c.translate(2,3);paint(c,ring,'#6a3c29',1.7,edge);c.restore()
  paint(c,ring,brass,1.6,edge)
  paint(c,'M-20 -9Q-15 -23 3 -23 M-6 20 Q3 23 11 18',null,1.5,'#fff1b5')
  for(const [x,r] of [[22,10],[29,12],[34,9],[105,8],[109,9],[140,7]]){
    oval(c,x,0,3.36,r,brass,0,1.36,edge)
    oval(c,x-.69,-r*.45,1.47,2,'#ffedbb')
  }
  const glint=ease(16.17,20.3,t)
  c.save();c.globalCompositeOperation='lighter'
  const k=19+hit*33
  c.globalAlpha*=.24+.34*hit+.23*glint
  c.drawImage(star,14+glint*95-k,-4-k,2*k,2*k)
  c.restore();c.restore()
}
