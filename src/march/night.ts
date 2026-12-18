import {type C,type Paints,ease,oval,paint,spot,tint,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,roomPlate,shot,tallY} from './camera.ts'
import {monitor} from './trials.ts'
import {sleepy} from './rest.ts'

// The aperture is inside the window frame. Occlude the moving lights
// behind the distant rooftops instead of crossfading between two rooms.
function dawn(c:C,t:number){
  const day=ease(3.87,8.32,t),k=ease(.4,6.52,t)
  const x=808-207*k,y=86+164*k*k-18*k
  const sx=776+23*day,sy=322-207*day
  c.save()
  c.clip(new Path2D('M609 1L870 -21V381L609 357Z'))
  c.save()
  c.clip(new Path2D('M595 -980H880V287H843V217H813V253H779V269H742V249H716V213L697 206H667V247H651V235H628V282H594Z'))
  c.save();c.translate(x,y)
  spot(c,0,0,78,78,'#fff6c96b','#fffcc314','#fffea300')
  paint(c,'M-6 -24 A25 25 0 1 1 -23 14 A23 23 0 0 0 -6 -24Z',tint(c,0,-25,0,25,'#fffbe9','#fff1ba','#ffdd95'))
  c.restore()
  c.globalAlpha*=day
  c.fillStyle=tint(c,0,-40,0,251,'#679fbb','#faac83','#ffe9ac','#ffc689')
  c.fillRect(590,-1000,300,1350)
  spot(c,sx,sy,147,120,'#fffdec','#ffffc7bb','#ffd76800')
  oval(c,sx,sy,26,26,'#fffce6')
  c.restore()
  c.globalAlpha*=day
  c.fillStyle=tint(c,0,150,0,360,'#fdc07200','#ffb66377','#e0874a68')
  c.fillRect(599,143,282,240)
  c.restore()
  if(day>0){
    c.save()
    c.globalAlpha*=day
    c.globalCompositeOperation='screen'
    spot(c,sx,sy,421,443,'#ffd164a6','#ffbf5d36','#ffb54e00')
    paint(c,'M746 133 L285 545 H620 L833 134Z',tint(c,793,142,472,531,'#fff8a232','#ffcd6800'))
    paint(c,'M856 160 L643 545 H732 L878 162Z',tint(c,788,119,620,551,'#fff3b547','#ffbe5600'))
    for(let i=0;i<42;i++){
      const dx=520+rand(i+11)*357+Math.sin(.7*t+i)*17,dy=133+rand(i+42)*270+t*4
      oval(c,dx,dy,rand(i)*1.16,rand(i)*1.1,'#fffad07e')
    }
    c.restore()
  }
}

export function drawNight(c:C,w:number,h:number,s:number,low:boolean,p:Paints,window:HTMLImageElement,crt:HTMLImageElement,folded:HTMLImageElement){
  const t=low?s<4.4?2.77:8.84:s
  const a=w/h,phone=a<1.12
  const focus=ease(1.02,6.7,t)-.73*ease(7.22,8.96,t)
  const width=phone?Math.max(551,822*a):Math.max(1000,a*532)
  const vw=width/(1+(phone?.042:.137)*focus)
  const v=phone?shot(w,h,651,286,vw,.5,tallY(a)):
    shot(w,h,668,320,vw,.736,mix(.565,.536,ease(1.77,2.43,a)))
  if(phone&&v.left+v.width>1000)v.left=1000-v.width
  c.save()
  lens(c,v)
  roomPlate(c,window,v,81.5)
  dawn(c,t)
  if(v.top<0){
    c.fillStyle=tint(c,0,Math.min(-58,v.top*.25),0,64,'#0a1a2a','#0a1a2a00')
    c.fillRect(0,v.top-1,1000,65-v.top)
  }
  monitor(c,crt,t)
  sleepy(c,p,t,low,folded)
  c.save();c.globalAlpha*=ease(5.3,8.3,t)
  c.globalCompositeOperation='screen'
  spot(c,801,183,325,339,'#ffd26e88','#ffbf6500')
  spot(c,626,481,311,81,'#ff924e33','#f3c37700')
  c.restore()
  c.restore()
}
