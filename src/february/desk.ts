import {type C,type Paints,spot,tint,ease,mix,pulse} from '../overture/paint.ts'
import {head,type Gaze} from '../overture/face.ts'
import {beyond,chest,wood,writingArm,type Desk} from '../overture/arms.ts'
import {deskShadow,drawArm,resting} from '../overture/far-arm.ts'

// The room, desk and all contact points share one 1000 × 562.5 camera.
// Keep the press tray in frame when changing between horizontal and portrait.
export function framing(w:number,h:number,focusX:number,zoom=1){
  const aspect=w/h,phone=aspect<1.12
  const width=phone?Math.max(521,aspect*817):Math.max(868,Math.min(1000,aspect*602),aspect*551)
  const height=width/aspect
  const center=Math.min(1000-width*.5,phone?focusX:mix(500,focusX,(1000-width)/307))
  const anchor=phone?313:350
  const fraction=phone?.637-.075*ease(817,1218,height):.74-(562.5*.74-anchor)/height
  const left=center-width*.5/zoom
  const top=anchor-height*fraction/zoom
  const scale=w*zoom/width
  return {left,top,scale,phone,aspect,width:width/zoom,height:height/zoom}
}
export function backdrop(c:C,v:ReturnType<typeof framing>,img:HTMLImageElement){
  c.scale(v.scale,v.scale)
  c.translate(-v.left,-v.top)
  const down=562.5,sy=img.height/down
  const dark='#091723'
  const left=Math.min(0,v.left-1),top=Math.min(0,v.top-1),bottom=Math.max(down,v.top+v.height+1)
  const band=(y:number,h:number,to:number,span:number)=>{
    if(left<0){
      c.drawImage(img,0,y*sy,img.width*.233,h*sy,left,to,233-left,span)
      c.drawImage(img,img.width*.231,y*sy,img.width*.769,h*sy,231,to,769,span)
    }else c.drawImage(img,0,y*sy,img.width,h*sy,0,to,1000,span)
  }
  // Preserve the rear edge of the table, the feet of the machine and the
  // lamp. Tall frames reveal more ceiling and foreground below the props.
  band(0,64,top,64-top)
  band(62,449,62,449)
  band(509,down-509,509,bottom-509)
  if(top<0){
    // The camera may cross the plate's upper edge, so the shade comes with the distance.
    c.save();c.globalAlpha*=Math.min(1,-top/40)
    c.fillStyle=tint(c,0,Math.min(top*.59,-71),0,59,dark,dark+'cb',dark+'00')
    c.fillRect(left,top,1000-left,60-top)
    c.restore()
  }
  if(bottom>down){
    c.fillStyle=tint(c,0,547,0,Math.max(655,bottom),'#24131c00','#1d121978','#14111ce9')
    c.fillRect(left,547,1000-left,bottom-547)
  }
}

export type Pose={
  x:number,y:number,k:number,angle:number,lean:number,raise:number,tail:number,gaze:Gaze
}
export function skunky(c:C,p:Paints,t:number,reduced:boolean,pose:Pose,over?:()=>void){
  const {x,y,k,lean,raise,gaze}=pose
  const dx=x-k*643,dy=y-k*370
  // The painted desk ends at this line. He sits behind it.
  const desk:Desk=[(262.6+.1932*dx-dy)/k,.1932]
  c.save()
  c.translate(dx,dy);c.scale(k,k)
  c.save();c.clip(beyond(desk));c.translate(787+lean*.26,486)
  c.rotate(pose.tail)
  c.drawImage(p.tail,-137,-364,426,426)
  c.restore()
  chest(c,lean,raise,desk)
  c.restore()
  over?.()
  c.save()
  c.translate(dx,dy);c.scale(k,k)
  const arm=resting(lean,raise)
  c.save();c.clip(wood(desk));deskShadow(c,arm,arm);c.restore()
  drawArm(c,p.arm,arm)
  writingArm(c,p,lean,raise,18,false,false,0,desk)
  spot(c,658+lean,354+raise,115,40,'#250e0b74','#2e160c00')
  head(c,p,t,643+lean+gaze.look*7,370+raise,pose.angle,reduced,false,undefined,gaze)
  c.restore()
}
export function blink(t:number,times:number[],n=.073){
  return Math.max(...times.map(at=>pulse(t,at,n)))
}
export function falloff(c:C,w:number,h:number){
  const r=Math.hypot(w,h)*.545
  const shadow=c.createRadialGradient(w*.51,h*.51,r*.42,w*.5,h*.48,r)
  shadow.addColorStop(0,'#1a0e0400')
  shadow.addColorStop(.68,'#190d0a13')
  shadow.addColorStop(1,'#0b06104d')
  c.fillStyle=shadow;c.fillRect(0,0,w,h)
}
