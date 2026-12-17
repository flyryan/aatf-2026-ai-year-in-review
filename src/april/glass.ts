import {type C,ease,spot,tint,oval,windowed,pulse} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,shot,plate,dolly} from '../march/camera.ts'
import {drawHarbor} from '../march/harbor.ts'
import {type Specimen} from './specimen.ts'
import {flight,glassTime,lit,total} from './glassMotion.ts'
import {butterfly} from './butterfly.ts'

export type Board={board:HTMLImageElement,plaster:HTMLImageElement}
export function glassCamera(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const stand=1-ease(1.48,4.12,t),end=ease(18.27,21.65,t)
  const u=small?.5:.685,v=small?.592:.484
  const main=shot(w,h,685,263,small?Math.max(622,a*839):Math.max(967,a*556),u,v)
  const desk=shot(w,h,627,386,small?Math.max(404,a*558):Math.max(676,a*367),u,small?.605:.557)
  const detail=shot(w,h,611,401,small?Math.max(373,a*521):Math.max(624,a*331),u,small?.607:.536)
  return end?dolly(main,detail,625,446,end):dolly(main,desk,661,431,stand)
}
export function scene(c:C,w:number,h:number,t:number,nocturne:HTMLImageElement,s:Specimen){
  const f=glassCamera(w,h,t)
  const dark=windowed(t,5.95,8.11,14.31,18.13)
  const swell=lit(t)/total*(1-ease(15.41,19.83,t))
  c.save();lens(c,f)
  plate(c,nocturne,f,41,517)
  const limit=f.width*h/w
  c.fillStyle=tint(c,0,123,0,497,'#02182448','#031023a2','#34161348')
  c.fillRect(f.left-1,f.top-1,f.width+2,limit+2)
  if(dark){
    c.save();c.globalAlpha*=dark*.88;c.fillStyle='#010c1e'
    c.fillRect(f.left-1,f.top-1,f.width+2,limit+2);c.restore()
  }
  const pose=flight(t)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=.63+.37*swell
  spot(c,700,111,377,350,'#80c8ff4d','#84d4ff17','#aebfff00')
  spot(c,632,453,328,62,'#ffce7877','#ffc27021','#ffb53400')
  for(let i=1;i<64;i++){
    const z=rand(i+42)
    const x=419+556*rand(i*22.453)+13*Math.sin(.46*t+i)+2*t
    const y=413*rand(i*33.45)+12*Math.cos(.45*t+i)-1.15*t
    const r=.23+z*z*1.36
    oval(c,x,y,r,r,'#fff6cc42')
  }
  c.restore()
  butterfly(c,s,pose,t)
  const peak=pulse(t,14.264,.39)
  if(peak>.01){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha*=peak*.72
    spot(c,pose.x,pose.y,515,355,'#ffdfa958','#ffd78921','#ffe78600')
    c.restore()
  }
  c.restore()
}

// Tilt up from March's board. The board slides below the field of view
// while the moonlit desk travels with its upper edge.
export function drawGlass(c:C,w:number,h:number,age:number,low:boolean,room:HTMLImageElement,s:Specimen,g:Board){
  const t=glassTime(age,low)
  if(t>=1.16){scene(c,w,h,t,room,s);return}
  const u=ease(.04,1.16,t)
  const y=h*u
  c.save()
  c.translate(0,y)
  drawHarbor(c,w,h,11+t,false,g.plaster,g.board)
  c.restore()
  c.save()
  if(y===0){c.restore();return}
  c.translate(0,y-h)
  c.beginPath();c.rect(0,0,w,h);c.clip()
  scene(c,w,h,t,room,s)
  c.restore()
  const band=.083*h*Math.sin(Math.PI*u)
  if(band>0){
    c.fillStyle=tint(c,0,y-band,0,y+band,'#250e0000','#1b101cfb','#210d0000')
    c.fillRect(0,y-band,w,band*2)
  }
}
