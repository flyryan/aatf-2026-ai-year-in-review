import {type C,ease,mix,spot,tint,oval,windowed,pulse} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,shot,dolly} from '../march/camera.ts'
import {moonlight,type Night} from './bench.ts'
import {type Board,panToKey,passBoard,panEnd,sketchStart} from './track.ts'
import {type Specimen} from './specimen.ts'
import {flight,glassTime,lit,total,deskEnd,crossing,approach,descent} from './glassMotion.ts'
import {butterfly} from './butterfly.ts'

export function glassCamera(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const stand=1-ease(1.48,3,t),end=approach(t)
  const u=small?.5:.685,v=small?.592:.484
  const startX=685-crossing(t),wide=small?Math.max(622,a*839):Math.max(967,a*556)
  if(!end){
    const main=shot(w,h,startX,263,wide,u,v)
    const desk=shot(w,h,627,386,small?Math.max(404,a*558):Math.max(676,a*367),u,small?.605:.557)
    return dolly(main,desk,661,431,stand)
  }
  // Track the turn in the horizontal plane first. Tilting down before
  // the insect begins its descent would push the raised wing out of shot.
  const detail=small?Math.max(373,a*521):Math.max(624,a*331)
  const drop=descent(t)
  return shot(w,h,mix(startX,611,end),mix(263,401,drop),wide*(detail/wide)**end,
    u+ease(15.23,19.96,t)*(small?.085:.074),mix(v,small?.607:.536,drop))
}
export function scene(c:C,w:number,h:number,t:number,nocturne:Night,s:Specimen,f=glassCamera(w,h,t)){
  const dark=windowed(t,5.95,8.11,14.31,18.13)
  const swell=lit(t)/total*(1-ease(15.41,19.83,t))
  c.save();lens(c,f)
  moonlight(c,f,nocturne)
  const limit=f.width*h/w
  c.save();c.globalAlpha*=1-ease(deskEnd,deskEnd+sketchStart,t)
  c.fillStyle=tint(c,0,123,0,497,'#02182448','#031023a2','#34161348')
  c.fillRect(f.left-1,f.top-1,f.width+2,limit+2)
  c.restore()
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

export function drawGlass(c:C,w:number,h:number,age:number,low:boolean,room:Night,s:Specimen,g:Board){
  if(age>=0||low){scene(c,w,h,glassTime(age,low),room,s);return}
  const elapsed=age+panEnd
  const move=panToKey(glassCamera(w,h,0),elapsed)
  if(move.k)scene(c,w,h,age,room,s,move.camera)
  passBoard(c,move,elapsed,g,room.ground)
}
