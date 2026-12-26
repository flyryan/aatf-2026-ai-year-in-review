import {type C,ease,mix,oval,paint,spot,tint,pulse,keys,windowed} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {chest,collar,forkAt,knotAt,proppedShoulder,proppingPaw} from '../overture/arms.ts'
import {blink} from '../february/desk.ts'
import {studyRoom} from './study.ts'
import {lens,shot,dolly} from '../march/camera.ts'
import type {Art} from './art.ts'
import {worktop} from './desk.ts'
import {board,dividers} from './brass.ts'
import {spacing,mx,my,slant,yaw,placement} from './pins.ts'
import {counts,field} from './field.ts'
import {may} from './timing.ts'
import {whole} from '../stage/whole.ts'

const desk='M406 368L1001 467V-250H390Z'

function skunky(c:C,a:Art,t:number,low:boolean){
  const p=a.character
  const lean=windowed(t,0.25,2.36,3.82,5.5)
  const impact=pulse(t,2.44,.143)+pulse(t,3.46,.14)
  const breath=Math.sin(2.69*t)
  const dx=-8*lean,dy=9*lean+1.32*impact+1.6*breath
  // His head turns on the neck inside the scarf, at 643,366 on the torso
  // drawing. Head and body share one scale there, as in the opening.
  const k=.884,x0=753+dx-k*643,y0=332+dy-k*366,wrist=-.023-.048*lean
  c.save()
  c.clip(new Path2D(desk))
  c.save()
  c.translate(904,434);c.rotate(-.075+.104*breath-.08*lean)
  c.drawImage(p.tail,-120,-351,426,426)
  c.restore()
  c.restore()

  // The elbow and cheek rest move very little. Rotate the forearm
  // from the grip so the far shoulder remains under the scarf.
  const {x,y}=placement(t)
  const arm=Math.atan2(353-y,744+dx-x)-.23
  // Seat the far upper arm behind the collar even when the paw is
  // raised. Its outer edge follows the elbow rather than the head.
  const ex=x+145*Math.cos(arm)-39*Math.sin(arm)
  const ey=y-13+145*Math.sin(arm)+39*Math.cos(arm)
  const sx=743+dx,sy=346+dy
  c.save()
  c.translate(ex,ey);c.rotate(Math.atan2(sy-ey,sx-ex))
  c.scale(Math.hypot(sx-ex,sy-ey)/100,1)
  paint(c,'M-10 -26Q25 -29 80 -38Q126 -42 127 10Q110 53 67 37Q31 35 -10 28Z',
    tint(c,0,-32,0,35,'#655544','#433638','#23222c'),1.8)
  c.restore()
  spot(c,667,431,74,13,'#25140272','#150d0400')
  c.save();c.translate(x,y-13);c.rotate(arm)
  c.scale(.632,.632)
  c.drawImage(a.grasp,-199,-157,550,412.5)
  c.restore()
  c.save();c.clip(new Path2D(desk))
  c.save();c.translate(x0,y0);c.scale(k,k)
  // Carry the fur past the sloping desktop. The desk cuts it off.
  c.save();c.translate(0,315);c.scale(1,1.12);c.translate(0,-315)
  chest(c,0,0)
  c.restore();c.restore()
  proppedShoulder(c,p,[x0+k*knotAt[0],y0+k*knotAt[1]],forkAt(878,448,wrist))
  c.translate(x0,y0);c.scale(k,k)
  collar(c,p,0,0)
  spot(c,670,355,104,38,'#2c0c0d80','#241a1700')
  c.restore()

  const gaze={
    look:keys(t,[[0,-.8],[2.3,-.93],[2.75,-.53],[3.34,-.36],[3.78,-.54],[5,-.64]]),
    down:.71+.27*lean,blink:low?0:blink(t,[0.57,2.71,4.36]),
    wide:.53-.38*lean+.24*ease(3.4,3.8,t),glint:.64,smile:.096+.45*ease(3.33,3.8,t),
    snap:impact*.76,quirk:.43+.22*lean
  }
  c.save();c.translate(753+dx,332+dy);c.scale(k,k)
  head(c,p,t+may.start+may.compass,0,0,-.05-.082*lean,low,false,undefined,gaze)
  c.restore()
  spot(c,872,451,67,14,'#1a0c04b3','#170c0500')
  proppingPaw(c,a.cheek,878,448,wrist)
}

export function benchCamera(w:number,h:number,t:number){
  const aspect=w/h,small=aspect<1.12,over=ease(4.24,6.05,t)
  const zoom=1+.049*ease(0.2,4.48,t)
  const span=(small?Math.max(626,aspect*876):Math.max(994,565*aspect))/zoom
  const studio=shot(w,h,1000,291,span,1,small?.62:.51)
  const close=shot(w,h,mx+5,my,small?Math.max(490,aspect*735):Math.max(824,508*aspect),small?.5:.684,small?.602:.51)
  return {over,frame:dolly(studio,close,mx,my,over)}
}

// Reduced motion: one still for each caption.
const still=(clock:number)=>clock<5.62?3.68:clock<10.05?8.69:clock<14.1?13:clock<may.pattern-may.compass?17.2:21.2
export function compass(c:C,w:number,h:number,clock:number,low:boolean,a:Art,manual?:number){
  const t=low&&manual===undefined?still(clock):clock
  const {over,frame}=benchCamera(w,h,t)
  const fade=low?Number(t>14):ease(14.05,15.16,t)
  if(fade<1){
    c.save();lens(c,frame)
    const change=ease(4.16,5.26,t)
    if(change<1){
      studyRoom(c,a.study,frame)
      skunky(c,a,t,low)
      whole(c)
    }
    if(change>0){
      c.save();c.globalAlpha*=change
      worktop(c,a.walnut,frame)
      c.restore()
    }
    c.save();c.translate(mx,my)
    c.scale(1,mix(slant,1,over))
    c.rotate(yaw*(1-over))
    board(c,t,a,over,manual)
    c.restore()
    if(change<1){
      // Occlusion of the top surface, plus a moving pair of shadows.
      const {x,y,angle,span}=placement(t)
      c.save();c.globalAlpha*=1-change;c.translate(x,y);c.rotate(angle);c.scale(span/spacing,1)
      for(const sign of [-1,1]){
        const d=t<2.36?1-ease(0.3,2.36,t):ease(3.89,5.5,t)
        spot(c,sign*spacing/2,138+d*49,13+17*d,4+8*d,'#160f0a62','#130a0500')
      }
      dividers(c)
      c.restore()
    }
    c.save();c.globalCompositeOperation='screen'
    spot(c,445,198,228,344,'#ffc36520','#ffca6200')
    c.restore();c.restore()
  }
  if(fade>0)field(c,w,h,t-14,fade,a)
}
export function compassCounts(c:C,w:number,h:number,clock:number,low:boolean){
  const t=low?still(clock):clock
  if(t>14)counts(c,w,h,t-14,low?1:ease(14.05,15.16,t))
}
