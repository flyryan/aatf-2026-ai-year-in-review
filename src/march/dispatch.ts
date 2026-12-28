import {type C,type Paints,ease,spot,tint,pulse,keys} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {blink} from '../february/desk.ts'
import {dolly,lens,roomPlate,shot,tallY,closeup} from './camera.ts'
import {drawTeaCup} from './tea.ts'
import {nearArm} from './gesture.ts'
import {reachAt} from './reach.ts'
import {body,support,handset} from './grip.ts'
import {desktop} from './desktop.ts'

function foreground(c:C,p:Paints,cell:HTMLImageElement,cup:HTMLImageElement,t:number,low:boolean){
  const glance=ease(2.57,2.93,t),tap=pulse(t,2.45,.18)
  const tilt=keys(t,[[0,.042],[.91,-.033],[1.45,-.022],[2.48,-.109],[2.96,.014],[3.51,-.105]])
  const pose=reachAt(t),{x,y}=pose
  support(c,pose)
  c.save()
  c.clip(new Path2D('M604 -35H1100V457L940 436L502 504Z'))
  c.save()
  c.translate(947,455);c.rotate(.066+.095*Math.sin(t*2.16-.14))
  c.drawImage(p.tail,-103,-254,279,279);c.restore()
  body(c,p,pose)
  c.restore()
  handset(c,cell,pose)
  nearArm(c,pose)
  spot(c,x+10,y,118,24,'#2d1505ab','#21151200')
  c.save()
  c.translate(x,y);c.scale(.823,.823)
  head(c,p,t+149,0,0,tilt,low,false,undefined,{
    look:keys(t,[[0,-.67],[.52,-.79],[1.14,-.68],[1.38,-.79],[2.48,-.78],[2.74,-1]]),
    down:keys(t,[[0,.13],[.43,.39],[1.24,.54],[1.76,.84],[2.46,.87],[2.69,-.05]]),
    blink:low?0:blink(t,[1.07,2.574]),smile:.21+.49*glance+.19*ease(.4,1.3,t),
    wide:.14+.66*glance,snap:pulse(t,2.66,.179),glint:.28+.31*tap,
    quirk:.46*(1-glance)+.6*pulse(t,2.97,.332)
  })
  c.restore()
  drawTeaCup(c,cup,596,486,56,t)
}
export function drawDispatch(c:C,w:number,h:number,s:number,low:boolean,p:Paints,
  room:HTMLImageElement,cell:HTMLImageElement,cup:HTMLImageElement,photo:HTMLImageElement,plaster:HTMLImageElement){
  const t=low?(s<2.75?1.35:s<4.46?3.99:s<6.3?5.89:7.35):s
  const a=w/h,phone=a<1.12
  const away=ease(2.72,4.29,t)
  const through=ease(7.57,8.95,t)
  const startW=phone?Math.max(436,a*743):Math.max(905,a*500)
  const start=phone?shot(w,h,763,325,startW,.506,tallY(a)):
    shot(w,h,744,312,startW,.707,.51)
  start.left=Math.min(start.left,1000-startW)
  const targetW=phone?Math.max(163,a*277):Math.max(261,a*137)
  const file=shot(w,h,500,270,targetW,phone?.5:.688,phone?.61:.518)
  const close=closeup(w,h)
  const f=dolly(dolly(start,file,500,270,away),close,500,270,through)
  c.save();lens(c,f)
  // On a wide picture the painted ceiling is high enough. On a tall one the
  // headline stands above the room, in the dark.
  const ceiling=phone?1:Math.min(1,Math.max(0,(-43-f.top)/40))
  roomPlate(c,room,f,83,ceiling)
  if(f.top<0&&ceiling>0){
    c.save();c.globalAlpha*=ceiling
    c.fillStyle=tint(c,0,f.top*.48,0,48,'#081928','#081928de','#08192800')
    c.fillRect(0,f.top,1000,49-f.top)
    c.restore()
  }
  desktop(c,t,photo,plaster)
  // Let Skunky lower the phone out of frame. Only cull it when the camera
  // has cleared the near edge, including on very wide screens.
  if(away<1||f.left+f.width>604)foreground(c,p,cell,cup,Math.min(t,4.18),low)
  c.restore()
}
