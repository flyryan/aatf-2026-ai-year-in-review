import {type C,TAU,ease,mix,oval,spot} from '../overture/paint.ts'

// The camera closes on the red pin in the Martian sand until it fills the
// picture, then draws back from the red knob on the printing press. The ball
// itself is painted last and at full resolution on both sides of the cut.
export const cut=92
export const from=cut-.54,to=cut+.7
export type Red={x:number,y:number,r:number}
export const near=(t:number)=>t<cut?ease(from-.1,cut+.62,t)**2.3/ease(from-.1,cut+.62,cut)**2.3:
  (1-Math.min(1,(t-cut)/(to-cut)))**2.7
export const active=(t:number)=>t>from-.1&&t<to

function framed(w:number,h:number,red:Red,t:number){
  const u=Math.min(1,near(t)),full=.54*Math.hypot(w,h)
  const scale=Math.exp(u*Math.log(full/red.r))
  const go=ease(0,.86,u)
  return {u,scale,x:mix(red.x,w*.5,go),y:mix(red.y,h*.5,go)}
}
// Wrap the drawing of either scene. It works in screen pixels.
export function approach(c:C,w:number,h:number,red:Red,t:number,draw:()=>void){
  const {scale,x,y}=framed(w,h,red,t)
  c.save()
  c.translate(x,y);c.scale(scale,scale);c.translate(-red.x,-red.y)
  draw()
  c.restore()
}
export function ball(c:C,w:number,h:number,red:Red,t:number){
  const {u,scale,x,y}=framed(w,h,red,t),pin=t<cut
  // Cover the outline of the drawn pin head as well as its face.
  const r=red.r*scale*(pin?1.14:1)
  // The pin is seen from the side at first. Its flat head turns to the lens.
  const face=pin?ease(.05,.62,u):1,show=pin?ease(.04,.3,u):ease(.02,.2,u)
  if(show<=0)return
  c.save();c.globalAlpha*=show
  c.translate(x,y);c.rotate(.415*(1-face));c.scale(1,mix(.4,1,face))
  const body=c.createRadialGradient(-.32*r,-.36*r,.04*r,-.05*r,-.05*r,1.03*r)
  for(const [at,color] of [[0,'#f2765a'],[.2,'#dd4531'],[.52,'#b92a20'],[.8,'#861a18'],[1,'#4d0f13']] as const)body.addColorStop(at,color)
  c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=body;c.fill()
  c.save();c.clip()
  const shine=.32*Math.min(1,.4+u)
  c.globalCompositeOperation='screen'
  spot(c,-.4*r,-.46*r,.3*r,.21*r,`rgba(255,226,196,${shine*1.9})`,`rgba(255,196,150,${shine*.7})`,'#ffb48a00')
  spot(c,.32*r,.6*r,.52*r,.3*r,'#ff9a5a30','#ff8a4a00')
  c.restore()
  oval(c,0,0,r,r,'#0000',0,Math.max(1,.085*r*(1-.75*u)),'#26100f')
  c.restore()
}
