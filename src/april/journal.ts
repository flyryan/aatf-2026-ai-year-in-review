import {type C,paint,oval,spot,tint,type,TAU,ease,pulse} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'

// Brass mantel clock seen from slightly above the desk.
export function clock(c:C,t:number){
  c.save();c.translate(851,57);c.rotate(-.119)
  spot(c,-33,76,164,53,'#36120bc1','#33150da8','#250f0500')
  const gold=tint(c,-78,0,72,0,'#704630','#cf873d','#ffd572','#a06933','#faca65','#85522a')
  const border='#482518'
  paint(c,'M-82 70V-8Q-82 -83 -7 -88C43 -91 66 -52 66 -5V73Z','#6b3b21',2.6,border)
  paint(c,'M-71 75V-9Q-70 -77 -1 -81Q69 -77 69 -9V74Z',gold,2.5,border)
  paint(c,'M-74 66H73L80 80H-83Z',gold,2.06,border)
  paint(c,'M-83 80H80V89H-83Z','#946034',2.01,border)
  paint(c,'M-80 79H77 M-71 68H70',null,1.72,'#ffe59ccb')
  oval(c,0,0,65,65,gold,0,1.8,border)
  oval(c,0,0,59,59,'#564037',0,1.8,border)
  oval(c,0,2,56,56,tint(c,0,-58,0,55,'#b28962','#f9e6b4','#ffefbd','#dcba7f'),0,1.83,'#7e5333')
  c.save()
  for(let i=0;i<60;i++){
    c.rotate(TAU/60)
    paint(c,i%5?'M0 -49V-47':'M0 -50V-41',null,i%5?1:2.2,'#42281f')
  }
  c.restore()
  c.save();c.rotate(-1.04)
  paint(c,'M0 -34L4 -17L0 8L-4 -17Z','#493029',.94,'#301718')
  c.restore()
  c.save();c.rotate(.94)
  paint(c,'M0 -43L2.9 -16L0 11L-3 -16Z','#47302a',1,'#301718')
  c.restore()
  c.save();c.rotate(TAU/60*(16+Math.floor(t)+ease(.01,.12,t%1)))
  paint(c,'M0 14V-44',null,1.1,'#c54128')
  c.restore()
  oval(c,0,0,4.45,4.45,gold,0,1.62,border)
  paint(c,'M-49 -15Q-32 -59 18 -50L-44 30Q-53 18 -49 -15Z M-36 39L31 -43L38 -38L-31 43Z','#ffffe939')
  c.restore()
}

function engraving(c:C){
  c.save();c.translate(117,157);c.rotate(.632)
  const plate='#4d3329'
  paint(c,'M-9 32L-12 83L11 83L8 36Z','#e0c89b',2,plate)
  paint(c,'M-9 42L-6 42V79H-8 M7 44V79',null,1.12,plate)
  oval(c,0,0,37,44,'#ba4936',0,1.95,plate)
  c.save();c.clip(new Path2D('M-37 0A37 44 0 1 0 37 0A37 44 0 1 0 -37 0'))
  for(let x=-51;x<62;x+=3)paint(c,'M'+x+' -50l-41 119',null,.8,'#572a20b3')
  c.restore()
  oval(c,-36,-32,11,11,'#fff4da',0,1.58,plate)
  paint(c,'M-46 -28Q-41 -19 -29 -26',null,1.2,plate)
  c.restore()
}

// AATF's own dated clipping, using text and ink instead of a screenshot
// of a journal page. Its date and the match card stay separate for June.
export function journal(c:C,t:number,stock:HTMLImageElement){
  const k=ease(7.65,8.41,t)
  c.save();c.translate(467+4*k,77-22*k);c.rotate(.126-.019*k)
  spot(c,78,203,225,249,'#2a110adb','#2611128c','#270c0800')
  const shape='M0 0Q160 4 302 0L303 345L0 352Z'
  for(let i=5;i>=0;i--){
    c.save();c.translate(-i*.2,i*2.2);c.rotate(i*.002)
    paint(c,shape,i===5?'#593722':'#e1cda9',1.23,'#643d29')
    c.restore()
  }
  c.save();c.clip(new Path2D(shape))
  c.drawImage(stock,0,0,303,354)
  c.fillStyle=tint(c,32,213,191,-17,'#92572d68','#ffe3b125','#fffaf31d')
  c.fillRect(0,0,304,351)
  const pen='#35261e'
  type(c,'Nature',20,42,30,pen,'700 Georgia')
  type(c,'April 22, 2026',284,38,15.4,pen,'600 Jet','right',140)
  paint(c,'M20 51H281 M20 55H281',null,1.61,pen)
  type(c,'Robot table tennis',20,82,22.3,pen,'700 Gotham')
  engraving(c)
  for(let i=0;i<36;i++){
    const a=99+6.03*i
    if(i<22)paint(c,'M177 '+a+'h'+(77+rand(i+1)*27),null,1.22,'#5c4938ae')
    if(i>22)paint(c,'M20 '+a+'h'+(221+rand(i+13)*39),null,1.22,'#5c4938ae')
  }
  const appear=ease(8.11,8.41,t)
  if(appear){
    paint(c,'M141 43q'+(78*appear)+' -2 '+(137*appear)+' 1',null,2.6,'#b1321f')
    c.save();c.globalAlpha*=pulse(t,8.43,.18);c.globalCompositeOperation='screen'
    spot(c,228,31,98,28,'#ffb52c8a','#ffb52c00');c.restore()
  }
  c.restore();c.restore()
}
