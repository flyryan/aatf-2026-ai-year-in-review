import {type Point,type C,type Paints,tint,paint,oval,spot} from '../overture/paint.ts'
import {chest,collar} from '../overture/arms.ts'
import {head} from '../overture/face.ts'
import {type Pose} from '../february/desk.ts'

import {april as cut} from './timing.ts'
import {pressPose} from './pressPose.ts'
type Arm=ReturnType<typeof pressPose>
// Only the far shoulder moves. The fingertips brace against the desk.
function rest(c:C,x:number,y:number){
  spot(c,733,381,59,14,'#170e0bcc','#21110600')
  const paw=new Path2D()
  paw.moveTo(x-14,y-11)
  paw.bezierCurveTo(x-24,y+2,757,346,736,347)
  paw.bezierCurveTo(719,344,698,351,695,365)
  paw.bezierCurveTo(691,378,700,380,704,378)
  paw.quadraticCurveTo(707,385,717,382)
  paw.quadraticCurveTo(725,389,735,380)
  paw.quadraticCurveTo(739,374,745,372)
  paw.bezierCurveTo(750,380,761,379,762,370)
  paw.bezierCurveTo(775,367,x+14,y+21,x+16,y+5)
  paw.quadraticCurveTo(x+14,y-14,x-14,y-11)
  paint(c,paw,tint(c,717,340,721,386,'#745b42','#463934','#302c31','#1c1b25'),1.7)
  paint(c,'M704 378 Q700 365 716 359 M717 382 Q712 370 729 362 M745 372 Q748 365 742 360',null,1.8)
  paint(c,'M699 361Q709 346 736 350Q712 350 699 361 M708 369Q710 362 717 361L708 369 M719 373L728 365Q723 365 719 373','#ffda9560')
  for(let i=0;i<2;i++){
    const v=752+6*i,z=351+5*i
    paint(c,'M'+v+' '+z+' L'+(v+12)+' '+(z-6)+' L'+(x+6*i)+' '+(y-3),null,1.35,'#cebfac99')
    oval(c,v,z,1.8,1.8,'#c8baa5')
  }
}

export function editor(c:C,p:Paints,tail:number,b:Arm){
  const k=.729
  const dx=813-k*643,dy=329-k*370
  // Anchor the tail at the seat and let its tip follow the shoulders.
  c.save()
  c.clip(new Path2D('M470 -40H1170V462L686 360H470Z'))
  c.save()
  c.translate(dx+.27*b.tx,dy)
  c.scale(k,k);c.translate(787,486);c.rotate(tail)
  c.drawImage(p.tail,-137,-364,426,426)
  c.restore()
  c.translate(b.dx,b.dy);c.rotate(b.turn);c.translate(dx,dy);c.scale(k,k)
  chest(c,0,0)
  c.restore()
  rest(c,b.farX,b.farY)
  c.save()
  c.translate(b.dx,b.dy);c.rotate(b.turn);c.translate(dx,dy);c.scale(k,k)
  collar(c,p,0,0)
  spot(c,658,354,115,40,'#250e0b74','#2e160c00')
  c.restore()
  // Draw the whole near arm on the camera side of the bandana.
  const {sx,sy,ex,ey}=b
  c.save();c.translate(sx,sy);c.rotate(Math.atan2(ey-sy,ex-sx));c.scale(b.upper/80,1)
  paint(c,'M-8 -26 C19 -36 59 -26 76 -20 C97 -16 97 17 74 20 Q33 21 -5 31 C-32 29 -39 -17 -8 -26Z',
    tint(c,14,-29,15,29,'#4b4140','#514641','#362f33','#1f1c26'),1.85)
  paint(c,'M-2 -26Q27 -37 79 -22 L66 -16 L72 -23 Q28 -30 -2 -26','#eab8783e')
  for(let i=0;i<3;i++){
    const a=4+8*i,j=3-7*i
    paint(c,'M'+a+' '+j+' h23l7 -4h22',null,1.33,'#c1baba91')
    oval(c,a,j,2.6,2.6,'#beb6aa')
    oval(c,a,j,1.21,1.21,'#524642')
  }
  c.restore()
}

// As he leans over the desk his face comes forward of the press.
export function editorHead(c:C,p:Paints,t:number,low:boolean,pose:Pick<Pose,'angle'|'gaze'>,b:Arm){
  const {gaze}=pose,k=.729
  c.save()
  c.translate(b.neckX,b.neckY)
  c.scale(k,k)
  head(c,p,t+cut.pressAction,gaze.look*7,0,pose.angle,low,false,undefined,gaze)
  c.restore()
}

// The stamp and the curling fingers share a local frame. Only the button
// above his knuckles and the lower shaft are visible from the front.
function handle(c:C){
  paint(c,'M-38 -8H38V7L32 9H-36Z','#26212a',1.5)
  const gloss=tint(c,-47,-7,46,-11,'#89321f','#dc6240','#af3927','#7c2319')
  paint(c,'M-46 -16L-38 -26H35L46 -15V3L40 5H-41L-46 2Z',gloss,1.65,'#351c1e')
  paint(c,'M-46 -16L-38 -26H35L46 -15Z',tint(c,-41,-25,40,-17,'#ffc57c','#da6940','#913126'),1,'#703323')
  paint(c,'M-44 -14L43 -14 M-42 -13L-39 1',null,1.3,'#ffce86a1')
  paint(c,'M-41 1 Q4 -2 41 0 L41 4 H-41Z','#5e1a1744')
  oval(c,2,-20,22,5,'#3914175e')
  const wood=tint(c,-15,-64,15,-65,'#84321d','#ee7b45','#bc4026','#86251c','#69201b')
  paint(c,'M-13 -80 Q-6 -37 -12 -30 C-22 -23 -8 -18 0 -18 C10 -18 20 -21 12 -30 Q6 -41 13 -80Z',wood,1.8,'#30191a')
  paint(c,'M-12 -29 Q0 -24 12 -29',null,1.6,'#672019')
  paint(c,'M-14 -23 Q-9 -21 -5 -21 M-8 -39 L-9 -32',null,1.7,'#ffd28a89')
  const knob=paint(c,'M-15 -62 C-28 -77 -20 -102 0 -102 C22 -102 27 -77 13 -62Z',
    tint(c,-17,-84,19,-89,'#9e3c22','#e46d40','#bd3824','#8d211c','#661c19'),1.8,'#321b1b')
  c.save();c.clip(knob)
  paint(c,'M-16 -97 Q-7 -80 16 -94 Q22 -105 0 -103Z','#a43821',1,'#61211c')
  paint(c,'M-16 -95 Q-6 -90 9 -96 Q-7 -94 0 -100 Q-10 -99 -16 -95','#ffbc76bd')
  oval(c,-13,-85,3.2,6.3,'#ffd591a6',.25)
  paint(c,'M-17 -82Q-16 -79 -15 -78 M12 -91 Q18 -81 10 -73',null,1.2,'#ffd18059')
  c.restore()
}

export function stampHand(c:C,b:Arm){
  const {x,y,angle,ex,ey,wx,wy,lift}=b
  c.save()
  c.globalAlpha*=1-lift/78
  spot(c,x+6,y+lift+4,66+lift*.31,15+lift*.24,'#29120eec','#3819068c','#22110600')
  spot(c,ex-15,ey+29,77,20,'#250f0a9a','#22100600')
  c.restore()
  c.save();c.translate(x,y);c.rotate(angle)
  c.save();c.scale(1,.91);handle(c);c.restore()
  c.translate(0,5)
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const u=(ex-x)*cos+(ey-y)*sin,v=(ey-y)*cos-(ex-x)*sin-5
  const beta=Math.atan2(ey-wy,ex-wx)-angle
  const E=(l:number,n:number):Point=>[u+l*Math.cos(beta)-n*Math.sin(beta),v+l*Math.sin(beta)+n*Math.cos(beta)]
  // One ink contour, from the elbow along the wrist and around the
  // knuckles of the left paw. The thumb is behind the vertical handle.
  const paw=new Path2D()
  paw.moveTo(...E(0,-22))
  paw.bezierCurveTo(...E(-38,-22),59,-74,34,-72)
  paw.bezierCurveTo(19,-82,3,-82,-8,-77)
  paw.bezierCurveTo(-21,-72,-31,-60,-25,-52)
  paw.quadraticCurveTo(-23,-49,-19,-49)
  paw.bezierCurveTo(-21,-42,-16,-36,-8,-37)
  paw.bezierCurveTo(-5,-29,2,-29,9,-32)
  paw.bezierCurveTo(18,-24,28,-31,38,-36)
  paw.bezierCurveTo(60,-37,...E(-39,22),...E(0,22))
  paw.bezierCurveTo(...E(30,22),...E(29,-22),...E(0,-22))
  paw.closePath()
  const cosB=Math.cos(beta*.68),sinB=Math.sin(beta*.68)
  const fur=tint(c,34+26*sinB,-55-26*cosB,34-24*sinB,-55+24*cosB,
    '#745e4c','#4e423d','#403737','#302c31','#211d27')
  paint(c,paw,fur,1.95)
  c.save();c.clip(paw)
  const under=new Path2D()
  under.moveTo(21,-35)
  under.bezierCurveTo(62,-39,...E(-24,15),...E(0,13))
  under.quadraticCurveTo(...E(20,7),...E(21,-5))
  under.lineTo(...E(34,37));under.lineTo(18,28);under.closePath()
  paint(c,under,'#10101c4e')
  paint(c,'M-21 -65 Q-1 -89 34 -72 L22 -73 L25 -75 Q11 -79 -4 -71 L-1 -75Q-14 -72 -21 -62','#ffcf884f')
  paint(c,'M-24 -57Q-19 -47 -12 -58 Q-15 -49 -7 -42 Q-5 -36 7 -43 Q8 -27 36 -39 L29 -24H-27Z','#14121d65')
  paint(c,'M-19 -49 Q-16 -61 -1 -66 M-8 -37Q-10 -48 6 -56 M9 -32Q5 -40 17 -47',null,1.85,'#1a151b')
  paint(c,'M-21 -61Q-16 -68 -9 -70 M-13 -54Q-10 -59 -6 -60 M-3 -47Q-1 -50 2 -51',null,1.64,'#ffdc9a42')
  const rim=new Path2D()
  rim.moveTo(38,-70);rim.bezierCurveTo(62,-72,...E(-25,-21),...E(2,-20))
  paint(c,rim,null,1.9,'#ffd98e4a')
  for(let j=0;j<3;j++){
    const a=35+7*j,off=10*(j-1)
    const p=new Path2D()
    p.moveTo(a,-55+off)
    p.bezierCurveTo(a+15,-55+off,...E(-45,off),...E(-31,off))
    p.lineTo(...E(-20,off-5));p.lineTo(...E(-4,off-5))
    paint(c,p,null,1.38,'#d6cfc198')
    oval(c,a,-55+off,2.1,2.1,'#d8cfbe')
  }
  c.restore();c.restore()
}
