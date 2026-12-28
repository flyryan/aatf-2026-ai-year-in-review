import {type C,type Paints,ease,oval,paint,spot,tint,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {desk} from './relay.ts'
import {lens,roomPlate} from './camera.ts'
import {monitor,display} from './trials.ts'
import {sleepy} from './rest.ts'

// The aperture is inside the window frame. Occlude the moving lights
// behind the distant rooftops instead of crossfading between two rooms.
function dawn(c:C,t:number){
  const dusk=1-ease(.21,2.49,t)
  const day=ease(4.41,8.16,t),k=ease(1.14,6.52,t)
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
  if(dusk>0){
    c.save()
    c.globalAlpha*=dusk
    const set=ease(-.32,2.08,t)
    const sx=693-42*set,sy=125+186*set
    c.fillStyle=tint(c,0,-5,0,280,'#5a6891','#ac8187','#eca074','#ffe397')
    c.fillRect(590,-500,300,900)
    spot(c,sx,sy,132,94,'#fff3ab','#ffac645e','#ff871900')
    oval(c,sx,sy,22,22,'#fff6ca')
    for(const [dx,dy,r] of [[618,152,70],[766,182,52],[833,118,98]]){
      spot(c,dx+42*set,dy,r,8,'#fff1d177','#ffead000')
    }
    c.restore()
  }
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
  const v=desk(w,h,t,low)
  c.save()
  lens(c,v)
  roomPlate(c,window,v,81.5)
  dawn(c,t)
  if(v.top<0){
    // The frame of an iPad crosses this edge while the camera moves back.
    c.save();c.globalAlpha*=Math.min(1,-v.top/40)
    c.fillStyle=tint(c,0,Math.min(-58,v.top*.25),0,64,'#0a1a2a','#0a1a2a00')
    c.fillRect(0,v.top-1,1000,65-v.top)
    c.restore()
  }
  monitor(c,crt,t)
  if(t<-.2){
    // The windmill shines through the dark that lies over the whole room.
    // Until the dark has gone he is clear of the glass and of its glow.
    sleepy(c,p,t,low,folded)
    c.save();c.resetTransform()
    c.globalAlpha*=1-ease(-1,-.2,t)
    c.fillStyle='#111c23';c.fillRect(0,0,w,h)
    c.restore()
    display(c,t)
  }else{
    // Later his ear is in front of the glass, so nothing on it may cover him.
    display(c,t)
    sleepy(c,p,t,low,folded)
  }
  if(!low&&t<2.83){
    c.save()
    const light=ease(-1,-.2,t)*(1-ease(.25,2.83,t))
    c.globalAlpha*=light
    c.globalCompositeOperation='screen'
    spot(c,734,201,650,488,'#ffcb6d83','#ffab535b','#dd643000')
    spot(c,501,486,455,76,'#fc9b494d','#e47a2f00')
    // The low sun comes in slantwise. It has no edge that could be seen on the set.
    c.translate(606,200);c.rotate(-.63)
    spot(c,0,0,480,132,'#ffcb6f30','#ffcd721a','#ffd37a00')
    c.restore()
  }
  c.save();c.globalAlpha*=ease(5.3,8.3,t)
  c.globalCompositeOperation='screen'
  spot(c,801,183,325,339,'#ffd26e88','#ffbf6500')
  spot(c,626,481,311,81,'#ff924e33','#f3c37700')
  c.restore()
  c.restore()
}
