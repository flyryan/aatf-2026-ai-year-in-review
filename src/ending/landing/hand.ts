import {type C,type Point,ease,mix,sheet} from '../../overture/paint.ts'
import {pencil} from '../../overture/hands.ts'
import {rand,sat} from '../../stage/math.ts'
import {cues,taps} from './times.ts'
import {dotSize,dots,landing,specks} from './page.ts'
import {grasp} from './grasp.ts'
import {circle} from './wax.ts'

// The hand is an actor. It drums on the wood beside the page because it is
// thinking. It goes to the place where a word stood a year ago, sets the point
// down and does not write. Then it knows: three dots, drawn in small circles.
// It lays the pencil beside the page and leaves.
//
// He sits at the lower right of the page, so his arm comes from there, always.
export type Hand={tip:Point,lift:number,tilt:number,press:number,held:boolean}
const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
// Up fast off the wood, slower at the top, down with its weight.
const bounce=(u:number)=>{const v=sat(u)**.82;return 4*v*(1-v)}
const hit=(t:number,at:number,long=.045)=>Math.exp(-(((t-at)/long)**2))
const [paper]=cues.paper,laid=cues.laid[1],away=cues.circles[2][1]+.2,last=taps.findLastIndex(x=>x<paper)

// How high the pencil is off the wood on its beat, 0 to about 1. Before the
// first beat he holds it up and waits, and while he moves on his stool too.
export function tapping(t:number){
  if(t<taps[0])return .55*ease(taps[0],taps[0]-.13,t)+.03*Math.sin(t*2)
  const i=taps.findLastIndex(x=>x<=t+1e-9),from=taps[i],to=taps[i+1]??from+.4
  if(to-from>1){
    const up=ease(from,from+.3,t)*(1-ease(to-.14,to,t)**1.6)
    return .5*up+.03*Math.sin(t*2)*up
  }
  return (.62+.3*rand(i*3.3))*bounce((t-from)/(to-from))
}
// Where his right shoulder is, in the page's own units.
const shoulder=(phone:boolean):Point=>phone?[900,900]:[1120,830]
// The arm points from the paw to the shoulder, wherever the paw goes.
export function reach([x,y]:Point,phone:boolean){
  const [X,Y]=shoulder(phone)
  return Math.atan2(Y-y,X-x)-.98
}
// The pencil when it lies on the wood along the page's right edge: its point,
// its angle and its length.
export const lying=(phone:boolean)=>phone?{x:447,y:262,angle:-1.24,long:264}:{x:752,y:286,angle:-1.24,long:246}
// The point comes off the last dot.
function lifted(t:number,phone:boolean,press:number):Hand{
  const to=cues.circles[2][1],[x,y]=dots(phone)[2],[cx,cy]=circle(2,1),r=dotSize(phone),k=phone?.8:1,off=ease(to,to+.35,t)
  return {tip:[x+cx*r+6*off*k,y+cy*r-4*off*k],lift:.30*off,tilt:.028*cx*(1-off)+.02*off,press,held:true}
}
export function hand(t:number,phone:boolean):Hand|undefined{
  const places=dots(phone),k=phone?.8:1,r=dotSize(phone)
  if(t>laid+.9)return
  if(t<taps[last]){
    const i=Math.min(last-1,Math.max(0,taps.findLastIndex(x=>x<=t+1e-9))),a=landing(i,phone),b=landing(i+1,phone)
    const from=taps[i],to=taps[i+1],u=sat((t-from)/(to-from))
    // The odd tap is lighter, as with anybody who isn't counting.
    const high=(.23+.09*rand(i*3.3))*(.9+.2*rand(i*7.1)),long=to-from>1
    const lift=long?.3*ease(0,.2,u)*(1-ease(1-.14/(to-from),1,u)**1.6):high*bounce(u)
    return {tip:lerp(a,b,ease(.1,.8,u)),lift,tilt:.02*Math.sin(i*1.7)+.012*Math.sin(t*2.3),press:hit(t,from)+hit(t,to,.03),held:true}
  }
  // The place on the line, a hair before the first letter.
  const start:Point=[places[0][0]-4*k,places[0][1]-1*k]
  if(t<paper){
    const D=paper-taps[last],u=(t-taps[last])/D
    // He holds over the paper for a moment before he trusts it.
    const lift=.40*ease(0,.2,u)*(1-.35*ease(.55,.72,u))*(1-ease(.80,1,u)**1.6)
    const way=ease(.05,.72,u),from=landing(last,phone),at=lerp(from,start,way)
    // A forearm swings, it does not slide.
    return {tip:[at[0],at[1]-(phone?26:34)*Math.sin(Math.PI*way)],lift,tilt:.05*Math.sin(Math.PI*way),press:hit(t,taps[last]),held:true}
  }
  const [h0,h1]=cues.hover,[first]=cues.dots
  if(t<h0-.45){
    // The point stands on the paper. The wrist leans into the first stroke,
    // and nothing comes. Then he breathes.
    const s=t-paper,lean=ease(.18,.55,s)*(1-ease(.72,.98,s)),sigh=ease(cues.lean.breathIn,cues.lean.breathOut-.3,t)
    return {tip:start,lift:0,tilt:.045*lean+.004*Math.sin(t*9)*ease(.3,.6,s)-.02*sigh,press:.25+.65*lean,held:true}
  }
  if(t<first){
    // The point comes off again. The next beat comes and he lets it pass.
    const go=ease(h0-.45,h0+.5,t),land=ease(first-.40,first,t),sink=.11*ease(h1-.5,h1-.2,t)*(1-ease(h1+.02,first-.3,t))
    const lift=mix((.34+.018*Math.sin(t*2.1)-sink)*go,0,land*land)
    const wander:Point=[places[0][0]+5*Math.sin(t*.9)*k,places[0][1]+(3*Math.sin(t*1.27+1)-3)*k],[cx,cy]=circle(0,0)
    return {tip:lerp(lerp(start,wander,go),[places[0][0]+cx*r,places[0][1]+cy*r],land),lift,tilt:.03*go*Math.sin(t*1.3),press:0,held:true}
  }
  // Three dots, each drawn in small circles, and no hurry between them.
  for(const [i,at] of cues.dots.entries()){
    const next=cues.dots[i+1],[from,to]=cues.circles[i]
    if(next!==undefined&&t>=next)continue
    const [x,y]=places[i],u=sat((t-from)/(to-from)),[cx,cy]=circle(i,u),here:Point=[x+cx*r,y+cy*r]
    const press=ease(0,.09,t-at)*(1-ease(to-.05,to+.12,t))*(.72+.28*Math.sin(u*40))
    if(t<=to)return {tip:here,lift:0,tilt:.028*cx,press,held:true}
    if(next!==undefined){
      const v=(t-to)/(next-to),[nx,ny]=circle(i+1,0),b=places[i+1],land=ease(.62,1,v)
      return {tip:lerp(here,[b[0]+nx*r,b[1]+ny*r],ease(.12,.72,v)),lift:.26*ease(0,.42,v)*(1-land*land),tilt:.02*Math.sin(v*3),press,held:true}
    }
    // The last one. He lifts the point and looks at it.
    if(t<away)return lifted(t,phone,press)
  }
  // Across to the wood on his side. The pencil turns as it goes down.
  const from=lifted(t,phone,0),to=lying(phone),goal:Point=[to.x,to.y]
  const u=ease(away,laid-.12,t),settle=to.angle-reach(goal,phone),at=lerp(from.tip,goal,u)
  if(t<laid)return {tip:[at[0],at[1]-(phone?34:46)*Math.sin(Math.PI*u)],lift:mix(from.lift,.34,Math.sin(Math.PI*u))*(1-ease(laid-.24,laid,t)**1.5),tilt:from.tilt*(1-u)+settle*ease(.25,.95,u),press:0,held:true}
  // Open now, and back towards him.
  const go=ease(laid+.05,laid+.9,t)
  return {tip:[goal[0]+(phone?300:420)*go**1.5,goal[1]+(phone?170:210)*go**1.5],lift:.26*ease(laid,laid+.3,t),tilt:settle*(1-ease(laid+.05,laid+.7,t)),press:0,held:false}
}
// It lies there from the moment his paw lets go.
export function lies(c:C,phone:boolean){
  const {x,y,angle,long}=lying(phone)
  c.save();c.globalAlpha*=.42;c.translate(x+5,y+7);c.rotate(angle)
  c.fillStyle='#2b130d';c.beginPath();c.ellipse(long*.5,0,long*.52,long*.045,0,0,7);c.fill();c.restore()
  pencil(c,x,y,angle,long,true)
}
// Pencil and crumbs as they stay on the wood, in one picture for each format, as
// fine as the page beside them. Drawn anew for every frame they are eighty strokes,
// and Chrome sometimes leaves a thin line across the picture after so many.
const left=new Map<boolean,HTMLCanvasElement>(),fine=3
const around=(phone:boolean)=>phone?{x:425,y:-14,w:150,h:390}:{x:690,y:26,w:172,h:330}
export const forgetLeft=()=>left.clear()
export function prepareLeft(phone:boolean){
  const {x,y,w,h}=around(phone),c=sheet(w*fine,h*fine)
  c.scale(fine,fine);c.translate(-x,-y)
  specks(c,laid,phone,cues.room.leave);lies(c,phone)
  left.set(phone,c.canvas);return c.canvas
}
export function drawLeft(c:C,phone:boolean){
  const {x,y,w,h}=around(phone);c.drawImage(left.get(phone)??prepareLeft(phone),x,y,w,h)
}
export function drawHand(c:C,at:Hand,phone:boolean){
  const {tip:[x,y],lift,tilt,press,held}=at,size=phone?.40:.362,angle=reach(at.tip,phone)
  // It turns about the wrist, which hardly leaves the desk.
  const wrist:Point=[x+170*Math.cos(angle+.75),y+170*Math.sin(angle+.75)]
  c.save()
  c.translate(...wrist);c.rotate(.15*lift-.006*press);c.translate(-wrist[0],-wrist[1])
  grasp(c,[x,y-10*lift],angle+tilt,size,sat(lift),.35+.65*sat(press),held)
  c.restore()
}
