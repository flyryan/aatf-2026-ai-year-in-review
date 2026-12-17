import {type C,ease,mix,oval,paint,spot,tint,pulse,keys,windowed} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {chest,collar} from '../overture/arms.ts'
import {blink} from '../february/desk.ts'
import {lens,plate,shot,dolly} from '../march/camera.ts'
import type {Art} from './art.ts'
import {worktop} from './desk.ts'
import {board,dividers,spacing} from './brass.ts'
import {field} from './field.ts'
import {may} from './timing.ts'

const mx=589,my=477,slant=.318,yaw=.273
const desk='M406 369L1001 463V-250H390Z'

// Registration measured on the two paw cels, in half-size pixels.
// The pose follows the tips, first about the left socket and then
// about both. Neither foot of the compass ever slips on the mat.
export function placement(t:number){
  const approach=ease(38.12,40.36,t),lift=ease(41.89,43.51,t)
  const u=Math.cos(yaw),v=Math.sin(yaw)
  const span=spacing*Math.hypot(u,slant*v)
  const angle=Math.atan2(slant*v,u)-.226*(1-ease(40.36,41.38,t))+.079*lift
  const leftX=mx+spacing*(-u+v*.5)-31*(1-approach)-17*lift
  const leftY=my+slant*spacing*(-v-u*.5)-1-55*(1-approach)-89*lift
  const x=leftX+Math.cos(angle)*span/2+135*Math.sin(angle)
  const y=leftY+Math.sin(angle)*span/2-135*Math.cos(angle)
  return {x,y,angle,span,leftX,leftY}
}

function skunky(c:C,a:Art,t:number,low:boolean){
  const p=a.character
  const lean=windowed(t,38.25,40.36,41.82,43.5)
  const impact=pulse(t,40.44,.143)+pulse(t,41.46,.14)
  const breath=Math.sin(2.69*(t-38))
  const dx=-8*lean,dy=9*lean+1.32*impact+1.6*breath
  const k=.78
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
  c.translate(753+dx-k*641,333+dy-k*319);c.scale(k,k)
  chest(c,0,0)
  collar(c,p,0,0)
  c.restore()

  // The upper arm lies under the supporting forearm, not across it.
  c.save();c.translate(804+dx,312+dy)
  paint(c,'M3 6C26 -28 69 -20 78 30L87 97Q85 140 53 117L1 57Z',tint(c,0,15,60,102,'#564744','#352e30','#23232b'),1.7)
  c.restore()
  const gaze={
    look:keys(t,[[38,-.8],[40.3,-.93],[40.75,-.53],[41.34,-.36],[41.78,-.54],[43,-.64]]),
    down:.71+.27*lean,blink:low?0:blink(t,[38.57,40.71,42.36]),
    wide:.53-.38*lean+.24*ease(41.4,41.8,t),glint:.64,smile:.096+.45*ease(41.33,41.8,t),
    snap:impact*.76,quirk:.43+.22*lean
  }
  c.save();c.translate(753+dx,332+dy);c.scale(.884,.884)
  head(c,p,t+may.start,0,0,-.05-.082*lean,low,false,undefined,gaze)
  c.restore()
  spot(c,872,451,67,14,'#1a0c04b3','#170c0500')
  c.save();c.translate(878,448)
  c.rotate(-.023-.048*lean)
  c.drawImage(a.cheek,-111,-215,177,236)
  c.restore()

}

export function benchCamera(w:number,h:number,t:number){
  const aspect=w/h,small=aspect<1.12,over=ease(42.24,44.05,t)
  const zoom=1+.049*ease(38.2,42.48,t)
  const span=(small?Math.max(626,aspect*876):Math.max(994,565*aspect))/zoom
  const studio=shot(w,h,1000,291,span,1,small?.62:.51)
  const close=shot(w,h,mx+5,my,small?Math.max(490,aspect*735):Math.max(824,508*aspect),small?.5:.684,small?.602:.51)
  return {over,frame:dolly(studio,close,mx,my,over)}
}

export function compass(c:C,w:number,h:number,clock:number,low:boolean,a:Art,manual?:number){
  const t=low&&manual===undefined?(clock<43.62?41.68:clock<48.05?46.69:clock<52.1?51:56):clock
  const {over,frame}=benchCamera(w,h,t)
  const fade=low?Number(t>52):ease(52.05,53.16,t)
  if(fade<1){
    c.save();lens(c,frame)
    const change=ease(42.16,43.26,t)
    if(change<1){
      plate(c,a.study,frame,14,529)
      skunky(c,a,t,low)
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
        const d=t<40.36?1-ease(38.3,40.36,t):ease(41.89,43.5,t)
        spot(c,sign*spacing/2,138+d*49,13+17*d,4+8*d,'#160f0a62','#130a0500')
      }
      dividers(c)
      c.restore()
    }
    c.save();c.globalCompositeOperation='screen'
    spot(c,445,198,228,344,'#ffc36520','#ffca6200')
    c.restore();c.restore()
  }
  if(fade>0)field(c,w,h,t-52,fade,a)
}
