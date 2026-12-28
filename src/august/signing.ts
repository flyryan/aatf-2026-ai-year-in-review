import {type C,keys,paint,tint,windowed,ease} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {hand,type Hand} from './gesture.ts'
import {signTime} from './timing.ts'
import {inkHands} from './hand-ink.ts'
import {alpha} from './stage.ts'

// The elbow leads the cuff. Each sleeve has its own inward crease,
// ribbing and a small shadow where the wrist emerges from the wool.
function sleeve(c:C,{side,w,elbow}:Hand){
  const [x,y]=w,[ex,ey]=elbow
  const dx=x-ex,dy=y-ey,span=Math.hypot(dx,dy)
  const ink='#141c1e'
  c.save()
  if(side===-1)c.transform(-1,0,0,1,384,0)
  const x0=side===1?ex:384-ex
  const delta=(80-x0)*.67
  const cut=new Path2D('M50 393Q60 309 87 275L95 266Q98 290 99 329Q105 355 115 377L116 406L107 451H49Z')
  c.save();c.clip(cut)
  const wall=side===1?['#d8b692','#cba883','#b68e70','#a78268','#a0785f']:['#dbb78a','#d3a97c','#c9a077','#ba936e','#ab8666']
  c.fillStyle=tint(c,86,267,58,450,...wall)
  c.fillRect(46,264,85,190)
  c.restore()
  paint(c,'M99 314L109 344L112 369L97 355Z','#233841')
  paint(c,'M109 332Q117 395 115 409L108 449',null,2.19,ink)
  const arm=new Path2D(`M99 263 C${71-delta*.33} 270 ${71-delta} ${ey-72} ${x0-26} ${ey-10}
    C${x0-41} ${ey+23} ${x0+10} ${ey+43} ${x0+24} ${ey+8}
    Q${92-delta*.65} ${ey-4} 110 340 L102 307`)
  const cloth=tint(c,100,274,x0,ey+28,side===1?'#304e54':'#405c53','#315053','#20363e','#192f37')
  // With the hand down, out of the picture, the arm hangs in one piece.
  const hang=ease(.7,.94,dy/span)
  if(hang<1){
    paint(c,arm,cloth,2,ink)
    c.save();c.clip(arm)
    paint(c,`M104 259Q${80-delta*.56} 279 ${x0-18} ${ey+7}H-44V258Z`,side===-1?'#a49e7791':'#10223460')
    paint(c,`M108 309Q${95-delta*.6} 361 ${x0+2} ${ey+13}L109 417L119 354Z`,'#0a1c258a')
    paint(c,'M78 288L118 260L125 312L105 328L94 300L103 321Z','#304d5119')
    c.restore()
  }
  c.restore()
  if(hang<1)forearm(c,ex,ey,dx,dy,span,ink)
  if(!hang)return
  c.save()
  if(side===-1)c.transform(-1,0,0,1,384,0)
  const ux=side*dx/span,uy=dy/span
  // A point under the elbow, along the arm and out to the side.
  const low=(out:number,along=66)=>`${x0+ux*along-uy*out} ${ey+uy*along+ux*out}`
  const whole=new Path2D(`M99 263C${71-delta*.33} 270 ${71-delta} ${ey-72} ${x0-26} ${ey-10}
    Q${x0-29} ${ey+9} ${low(25)}L${low(-24)}L${x0+25} ${ey+2}Q${97-delta*.65} ${ey-20} 110 340L102 307`)
  alpha(c,hang,()=>{
    paint(c,whole,cloth,2,ink)
    c.clip(whole)
    paint(c,`M104 259Q${80-delta*.56} 279 ${x0-18} ${ey-6}Q${x0-20} ${ey+9} ${low(17)}H-44V258Z`,side===-1?'#a49e7791':'#10223460')
    paint(c,`M108 309Q${95-delta*.6} 361 ${x0+9} ${ey-4}L${low(-5)}L${low(-30)}L119 354Z`,'#0a1c258a')
    paint(c,'M78 288L118 260L125 312L105 328L94 300L103 321Z','#304d5119')
    paint(c,`M${x0+25} ${ey-3}q-9 5 -20 2`,null,1.3,ink)
  })
  c.restore()
}
function forearm(c:C,ex:number,ey:number,dx:number,dy:number,span:number,ink:string){
  c.save();c.translate(ex,ey);c.rotate(Math.atan2(dy,dx))
  const edge=span-11,at=Math.max(3,edge-18)
  const wool=tint(c,0,-24,-3,26,'#345056','#375961','#254147','#172c33')
  paint(c,`M-1 -26 Q${span*.33} -27 ${at} -21 L${edge} -18 L${edge} 18 L${at} 21 Q${span*.4} 31 -1 27 C-33 25 -36 -26 -1 -26Z`,wool,2.1,ink)
  paint(c,`M-24 6 Q-12 35 ${at} 18 Q${span*.39} 19 15 9 Q-13 20 -24 6`,'#111f2858')
  if(span>55){
    paint(c,`M8 -25Q18 -21 ${at*.68} -8Q${at*.61} -18 8 -25`,'#14262b82')
    paint(c,`M${at-1} 19Q${at-14} 12 ${at-16} -2 Q${at-18} 14 ${at-5} 21`,'#0d182b55')
  }
  paint(c,'M-22 -9Q-15 -25 -2 -23L14 -21Q-11 -20 -22 -9','#95a48754')
  paint(c,'M-4 19Q-9 14 -15 6Q-11 17 0 23','#091b2f66')
  c.translate(edge,0)
  paint(c,'M-19 -20Q-12 -23 0 -19Q5 -7 0 18Q-5 23 -19 21Q-15 -2 -19 -20Z',wool,1.82,ink)
  for(let j=-14;j<=14;j+=5.5)paint(c,'M-16 '+j+'q6 -1 14 0',null,1.25,'#132b3399')
  c.restore()
}

function blink(c:C,a:number){
  if(a<.02)return
  for(const flip of [false,true]){
    c.save()
    if(flip)c.transform(-1,0,0,1,384,0)
    const lash=139+17*a
    paint(c,`M147 144Q165 122 182 142L182 151 Q169 ${lash+3} 147 144`,tint(c,160,130,162,158,'#b9684380','#e59561','#efa76d'))
    paint(c,`M147 143Q165 ${lash-6} 181 150 Q165 ${lash+3} 147 143`,'#411e12')
    c.restore()
  }
}

// The feed itself is drawn in the same canvas as the rest of the film.
// This also makes the reference study reproducible for arbitrary seeks.
export function signer(c:C,time:number,image:HTMLImageElement){
  const gesture=signTime(time)
  const t=gesture*.63
  const b=source(image)
  const tilt=keys(t,[[0,.014],[.7,-.046],[1.4,-.078],[2.5,.054],[3.61,.035],[4.42,.017],[5.42,-.028],[6.78,.017],[8.95,-.014]])
  const y=keys(t,[[0,0],[.71,-3],[1.38,3],[2.17,-1],[2.69,1],[3.28,-1],[3.69,4],[4.34,1],[5.18,-1],[6.64,2],[7.16,0],[9.27,1]])
  c.save()
  c.beginPath();c.rect(0,0,384,450);c.clip()
  c.drawImage(b,0,0,384,512)
  c.save()
  c.beginPath();c.rect(0,0,384,234);c.clip()
  c.translate(192,226+y)
  c.rotate(tilt);c.translate(-192,-226)
  c.drawImage(b,0,0,384,512)
  blink(c,Math.max(windowed(time,32.29,32.37,32.4,32.51),windowed(time,34.68,34.76,34.798,34.918),windowed(time,36.94,37.02,37.05,37.17)))
  c.restore()
  const r=hand(gesture,1),l=hand(gesture,-1)
  sleeve(c,l);sleeve(c,r)
  inkHands(c,r,l)
  c.restore()
}
