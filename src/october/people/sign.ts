import {type C,type Point,ease,oval,spot,type as label} from '../../overture/paint.ts'
import {edge} from '../../august/stage.ts'
import {polygon} from '../studio.ts'
import {sat} from '../../stage/math.ts'
import {deck} from './board.ts'
import {ebony} from './stage.ts'

// A panel on two posts, hinged along the far side of the board. It lies folded
// back behind the board, one corner on the floor, and swings up when the bag
// has gone through the hole. All in the board's own inches: along the deck, and
// above the floor while it stands. Upright it is level, as a sign should be.
const slope=8.5/48,run=Math.sqrt(1-slope**2),hinge=2.5
const panel={left:16,right:49,low:14.2,high:27.2,thick:1.1}
export const folded=1.83

// Turn a place on the standing panel about the hinge. `back` is the depth
// behind its face.
function turn(x:number,z:number,angle:number,back=0){
  const h=x*run,v=z-hinge
  const along=h*run+v*slope,out=v*run-h*slope
  const up=out*Math.cos(angle)-back*Math.sin(angle)
  return {x:(along*run-up*slope)/run,y:-out*Math.sin(angle)-back*Math.cos(angle),z:hinge+along*slope+up*run}
}
export function corners(angle:number,back=0){
  const {left,right,low,high}=panel
  return ([[left,high],[right,high],[right,low],[left,low]] as const).map(([x,z])=>turn(x,z,angle,back))
}
export function signAt(t:number){
  // It meets its stop at 95.98 and trembles for a moment.
  const past=Math.max(0,t-95.98)
  return folded*(1-ease(95.65,95.98,t))+.035*Math.sin(past*31)*Math.exp(-past*8)
}

export function sign(c:C,t:number){
  const angle=signAt(t)
  const on=(x:number,z:number,back=0):Point=>{const p=turn(x,z,angle,back);return deck(p.x,p.y,p.z)}
  const quad=(inset:number,back=0)=>{
    const {left,right,low,high}=panel
    return [on(left+inset,high-inset,back),on(right-inset,high-inset,back),on(right-inset,low+inset,back),on(left+inset,low+inset,back)]
  }
  const rest=sat(angle/folded)
  if(rest>.5)spot(c,...deck(20,-19,0),62,9,'#381712'+Math.round(150*(2*rest-1)).toString(16).padStart(2,'0'),'#38171200')
  for(const x of [19,46]){
    const foot=on(x,hinge+slope*x),top=on(x,panel.low+3,panel.thick)
    edge(c,foot,top,4,ebony);edge(c,foot,top,1.7,'#ae7956')
  }
  const face=quad(0),rear=quad(0,panel.thick)
  polygon(c,rear,'#3c251d',1.4,ebony)
  polygon(c,[rear[0],rear[1],face[1],face[0]],'#a46a42',.9,ebony)
  polygon(c,[rear[0],face[0],face[3],rear[3]],'#74452e',.9,ebony)
  polygon(c,face,'#14232e',1.4,'#593728')
  polygon(c,quad(.95),null,.9,'#edc479')
  // The lettering lies in the plane of the panel.
  const x=(panel.left+panel.right)/2,z=(panel.low+panel.high)/2
  const [ax,ay]=on(x,z),[bx,by]=on(x+1,z),[dx,dy]=on(x,z-1)
  c.save()
  c.transform(bx-ax,by-ay,dx-ax,dy-ay,ax,ay)
  label(c,'7 in a row',0,1.05,5.5,'#ffdb76','900 Gotham','center')
  for(let i=0;i<7;i++)oval(c,(i-3)*3.25,4,.82,.82,'#ffb74b')
  c.restore()
}

// The windows are behind the board, so the standing sign shades the deck.
export function signShade(c:C,t:number){
  const angle=signAt(t)
  if(angle>1.2)return
  c.save()
  c.clip(polygon(c,[deck(0,0),deck(0,24),deck(48,24),deck(48,0)],null))
  polygon(c,corners(angle).map(({x,y,z})=>{
    const above=z-3.5-slope*x
    return deck(x-.3*above,y+.62*above)
  }),'#4a1f0c'+Math.round(74*(1-ease(.2,1.2,angle))).toString(16).padStart(2,'0'))
  c.restore()
}
