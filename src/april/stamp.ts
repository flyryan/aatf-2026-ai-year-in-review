import {type Point,type C,type Paints,tint,paint,oval,spot} from '../overture/paint.ts'
import {chest,collar,readingArm} from '../overture/arms.ts'
import {head} from '../overture/face.ts'
import {type Pose} from '../february/desk.ts'

import {pressPose} from './pressPose.ts'
type Arm=ReturnType<typeof pressPose>
export function editor(c:C,p:Paints,t:number,low:boolean,pose:Pose,b:Arm){
  const {x,y,k,lean,raise,gaze}=pose
  const dx=x-k*643,dy=y-k*370
  c.save()
  c.clip(new Path2D('M470 -40H1170V462L686 360H470Z'))
  c.translate(dx,dy);c.scale(k,k)
  c.save();c.translate(787+lean*.26,486)
  c.rotate(pose.tail)
  c.drawImage(p.tail,-137,-364,426,426)
  c.restore()
  chest(c,lean,raise)
  c.restore()
  c.save();c.translate(dx,dy);c.scale(k,k)
  readingArm(c,lean,raise,365,13.6,false)
  c.restore()
  const {sx,sy,ex,ey}=b
  c.save();c.translate(sx,sy);c.rotate(Math.atan2(ey-sy,ex-sx));c.scale(b.upper/80,1)
  paint(c,'M-8 -26 C19 -36 61 -26 86 -22 C112 -19 111 22 83 23 Q33 23 -5 31 C-32 29 -39 -17 -8 -26Z',
    tint(c,14,-29,15,29,'#4b4140','#514641','#362f33','#1f1c26'),1.85)
  paint(c,'M-2 -26Q27 -37 79 -22 L66 -16 L72 -23 Q28 -30 -2 -26','#eab8783e')
  for(let i=0;i<3;i++){
    const a=4+8*i,j=3-7*i
    paint(c,'M'+a+' '+j+' h23l7 -4h22',null,1.33,'#c1baba91')
    oval(c,a,j,2.6,2.6,'#beb6aa')
    oval(c,a,j,1.21,1.21,'#524642')
  }
  c.restore()
  c.save();c.translate(dx,dy);c.scale(k,k)
  collar(c,p,lean,raise)
  spot(c,658+lean,354+raise,115,40,'#250e0b74','#2e160c00')
  head(c,p,t+187,643+lean+gaze.look*7,370+raise,pose.angle,low,false,undefined,gaze)
  c.restore()
}

export function stampHand(c:C,stamp:HTMLImageElement,b:Arm){
  const {x,y,k,angle,ex,ey,wx,wy,lift}=b
  const V=(u:number,v:number):Point=>[wx+u*Math.cos(angle)-v*Math.sin(angle),wy+u*Math.sin(angle)+v*Math.cos(angle)]
  const beta=Math.atan2(ey-wy,ex-wx)
  const E=(u:number,v:number):Point=>[ex+u*Math.cos(beta)-v*Math.sin(beta),ey+u*Math.sin(beta)+v*Math.cos(beta)]
  const profile=new Path2D()
  profile.moveTo(...V(-7,-20))
  profile.bezierCurveTo(...V(21,-25),...E(-30,-24),...E(0,-23))
  profile.bezierCurveTo(...E(32,-21),...E(31,21),...E(0,23))
  profile.bezierCurveTo(...E(-32,23),...V(27,24),...V(-5,19))
  profile.closePath()
  c.save()
  c.globalAlpha*=1-lift/91
  spot(c,x+6,y+lift+2,75,17,'#281409e0','#23100770','#22110600')
  c.restore()
  paint(c,profile,tint(c,...V(16,-23),...V(12,23),'#6d5b4a','#473d38','#342f32','#1f1e28'),1.93)
  c.save();c.clip(profile)
  for(const off of [-11,-1,9]){
    const p=new Path2D()
    p.moveTo(...V(0,off))
    p.bezierCurveTo(...V(22,off+3),...E(-41,off),...E(-22,off))
    p.lineTo(...E(-14,off+4));p.lineTo(...E(-5,off+4))
    paint(c,p,null,1.42,'#c6c0b396')
    oval(c,...E(-5,off+4),2,2,'#c2baad')
  }
  c.restore()
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(k,k);c.translate(-237,-400)
  c.clip(new Path2D('M0 0H395V450H0Z'))
  c.drawImage(stamp,0,0,600,450)
  c.restore()
}
