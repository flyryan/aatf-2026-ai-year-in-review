import {type C,type Point,ease,mix} from '../../overture/paint.ts'
import {rand,sat} from '../../stage/math.ts'
import {cues,taps} from './times.ts'
import {dots,landing} from './page.ts'
import {leftGrasp} from './grasp.ts'

// The hand is an actor. It drums because it is thinking. It goes to the place
// where a word stood a year ago, sets the point down and does not write. It
// turns the pencil round, knocks twice with the other end, waits, turns it
// back. Then it knows.
export type Hand={tip:Point,lift:number,tilt:number,press:number,turn:number}
const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
// Up fast off the wood, slower at the top, down with its weight.
const bounce=(u:number)=>{const v=sat(u)**.82;return 4*v*(1-v)}
const hit=(t:number,at:number,long=.045)=>Math.exp(-(((t-at)/long)**2))
const [paper]=cues.paper,[knock,knock2]=cues.eraser,decided=taps[taps.length-1],[away,backAgain]=cues.turn

// How high the pencil is off the wood on its beat, 0 to about 1. Before the
// first beat he holds it up and waits.
export function tapping(t:number){
  if(t<taps[0])return .55*ease(taps[0],taps[0]-.13,t)+.03*Math.sin(t*2)
  const i=taps.findLastIndex(x=>x<=t+1e-9),from=taps[i],to=taps[i+1]??from+.4
  return (.62+.3*rand(i*3.3))*bounce((t-from)/(to-from))
}
// While the camera turns, the drumming comes along the desk to the page.
function near(i:number,phone:boolean):Point{
  const [x,y]=landing(i,phone),far=1-ease(8.8,10.9,taps[i])
  return phone?[x-60*far,y+330*far]:[x-300*far,y+60*far]
}
export function hand(t:number,phone:boolean):Hand|undefined{
  const places=dots(phone),k=phone?.8:1,plant=phone?.15:1
  const [d0,d1,d2]=cues.dots
  if(t>=d2+1.15)return
  const drum=taps.findLastIndex(x=>x<paper)
  if(t<taps[drum]){
    const i=Math.max(0,taps.findLastIndex(x=>x<=t+1e-9)),a=near(i,phone),b=near(i+1,phone)
    const from=taps[i],to=taps[i+1],u=sat((t-from)/(to-from))
    // The odd tap is lighter, as with anybody who isn't counting.
    const high=(.23+.09*rand(i*3.3))*(.9+.2*rand(i*7.1))
    return {tip:lerp(a,b,ease(.1,.8,u)),lift:high*bounce(u),tilt:.02*Math.sin(i*1.7)+.012*Math.sin(t*2.3),press:hit(t,from)+hit(t,to,.03),turn:0}
  }
  const wood=(at:number)=>landing(taps.findIndex(x=>x===at),phone)
  // The place on the line, a hair before the first letter.
  const start:Point=[places[0][0]-4*k,places[0][1]-1*k]
  if(t<paper){
    const a=near(drum,phone),D=paper-taps[drum],u=(t-taps[drum])/D
    // He holds over the paper for a moment before he trusts it.
    const lift=.34*ease(0,.2,u)*(1-.35*ease(.45,.62,u))*(1-ease(.76,1,u)**1.6)+.012*Math.sin(t*3.1)*ease(.4,.6,u)*(1-ease(.8,1,u))
    return {tip:lerp(a,start,ease(.10,.56,u)),lift,tilt:.22*ease(.1,.6,u)*plant,press:hit(t,taps[drum]),turn:0}
  }
  if(t<away[0]-.4){
    // The point stands on the paper. The wrist leans into the first stroke,
    // and nothing comes.
    const s=t-paper,lean1=ease(.18,.55,s)*(1-ease(.72,.98,s))
    return {tip:start,lift:0,tilt:.22*plant+.035*lean1+.004*Math.sin(t*9)*ease(.3,.6,s),press:.25+.65*lean1,turn:0}
  }
  if(t<knock){
    const u=(t-away[0]+.4)/(knock-away[0]+.4),turn=Math.PI*ease(away[0],away[1],t)
    const lift=.52*ease(0,.30,u)*(1-ease(.80,1,u)**1.5)
    return {tip:lerp(start,wood(knock),ease(.10,.82,u)),lift,tilt:.22*plant*(1-ease(.1,.8,u)),press:.9*ease(.45,0,u),turn}
  }
  if(t<decided){
    const s=t-knock,a=wood(knock),b=wood(knock2),c=wood(decided)
    if(t<knock2){const u=s/(knock2-knock);return {tip:lerp(a,b,ease(.2,.8,u)),lift:.27*bounce(u),tilt:.02*Math.sin(u*3),press:hit(t,knock)+hit(t,knock2,.03),turn:Math.PI}}
    // It comes to rest on its rubber end while he bends over the page.
    const q=t-knock2,turn=Math.PI*(1-ease(backAgain[0],backAgain[1],t))
    const rest=.16*Math.sin(Math.PI*sat(q/.42)),up=.46*ease(backAgain[0]-.35,backAgain[0]+.1,t)*(1-ease(decided-.2,decided,t)**1.4)
    const sigh=ease(cues.lean.breathIn,cues.lean.breathOut,t)*(1-ease(cues.lean.breathOut,cues.lean.breathOut+.5,t))
    return {tip:lerp(b,c,ease(backAgain[0]-.2,backAgain[1],t)),lift:rest+up,tilt:-.018*ease(.3,1.2,q)*(1-up)-.012*sigh,press:hit(t,knock2)+.12*(1-up)+hit(t,decided,.03),turn}
  }
  if(t<d0){
    // He is there. The next beat comes and he lets it pass.
    const a=wood(decided),go=ease(decided+.10,cues.hover[0]+.75,t),down=ease(d0-.42,d0,t)
    const sink=.11*ease(d0-1.30,d0-1.05,t)*(1-ease(d0-.88,d0-.45,t)),breath=.018*Math.sin(t*2.1)
    const above=.34+breath-sink-.05*ease(cues.hover[1]-.4,cues.hover[1],t)+.12*ease(d0-.75,d0-.42,t)
    const lift=mix(above*ease(decided,decided+.35,t),0,down*down)+.22*Math.sin(Math.PI*go)
    const wander:Point=[places[0][0]+(5*Math.sin(t*.9)-4)*k*(1-down),places[0][1]+(3*Math.sin(t*1.27+1)-3)*k*(1-down)]
    return {tip:lerp(a,wander,go),lift,tilt:.44*plant*go+.012*Math.sin(t*1.3),press:hit(t,decided),turn:0}
  }
  // Three dots. The tip lands, gives, turns, and is in no hurry to leave.
  for(const [i,at] of cues.dots.entries()){
    const next=cues.dots[i+1]
    if(next!==undefined&&t>=next)continue
    const s=t-at,here=places[i],press=ease(0,.09,s)*(1-ease(.24,.42,s))
    const twist=.035*Math.sin(Math.PI*sat(s/.4))
    if(next!==undefined){
      const off=ease(.34,.72,s),move=ease(.5,1.15,s),down=ease(1.2,1.6,s)
      const lift=off*(.27+.025*Math.sin(t*2.4)+.1*ease(1.02,1.24,s))*(1-down*down)
      return {tip:lerp(here,places[i+1],move),lift,tilt:(.44+.03*(i+move))*plant+twist,press,turn:0}
    }
    // The last one. He looks at it, then the hand goes to the lamp.
    const off=ease(.42,.8,s),leave=ease(.62,1.15,s)
    return {tip:[here[0]-(phone?120:250)*leave**1.4,here[1]+(phone?330:290)*leave**1.6],lift:.36*off+.5*leave,tilt:.50*plant+twist-.30*leave,press,turn:0}
  }
}

export function drawHand(c:C,at:Hand,phone:boolean){
  const {tip:[x,y],lift,tilt,press,turn}=at,size=phone?.40:.362
  // It turns about the wrist, which hardly leaves the desk.
  const wrist:Point=phone?[x+20,y+190]:[x-150,y+150]
  c.save()
  c.translate(...wrist);c.rotate(-.15*lift+.006*press);c.translate(-wrist[0],-wrist[1])
  leftGrasp(c,[x,y-10*lift],(phone?.62:-.03)+tilt,size,sat(lift),.35+.65*sat(press),turn)
  c.restore()
}
