import {TAU,ease,mix,type Point} from '../../overture/paint.ts'
import {travel} from '../../september/camera.ts'
import {pose} from '../../september/firefly.ts'
import {volume,lifted,seated} from './catalog.ts'

// Measured on the painted instrument, 1,100 px across, standing on the desk.
const scale=.3494,middle=8,desk=188
export const relay={width:1100*scale,x:middle,y:desk+(412.5-790)*scale}
export const spotAt=(px:number,py:number):Point=>[middle+(px-550)*scale,desk+(py-790)*scale]
export const mount=spotAt(550,128),holes=[[501,78],[599,78],[501,178],[599,178]].map(([x,y])=>spotAt(x,y))
export const domes=[238,550,861].map(px=>spotAt(px,497))
export const plates=[238,550,861].map(px=>spotAt(px,733))
export const ledge=desk-100*scale

// The request goes from the model to a tool and back to the model. It
// keeps running after the monitor above it has gone.
export const passes=[53.32,54.42,55.52,56.62,57.72,58.82,59.92]
export const passLength=.86
export function spark(t:number){
  const start=passes.findLast(p=>t>=p)
  if(start===undefined||t>start+passLength)return
  return travel(t-start,[[0,domes[0][0]],[.33,domes[1][0]],[.5,domes[1][0]],[passLength,domes[2][0]]])
}
export const arrivals=passes.flatMap(p=>[[p,0],[p+.33,1],[p+passLength,2]])

// Three screws let the monitor swing from the fourth. The last one
// goes at the bottom of the return swing.
export const radius=31,arm=.597*radius
const corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
export const screws=[54.87,55.13,55.41,55.88].map((at,i)=>({at,
  x:mount[0]+corners[i][0]*arm,y:mount[1]+corners[i][1]*arm,
  slide:[-58,62,104,-34][i],spin:[-9,8,11,-7][i]}))
const [,,swingFrom,last]=screws
export const loose=last.at,hit=loose+.5,rest=hit+1.05
const length=arm*Math.SQRT2
const floor=desk+5-radius,gravity=2000
const roll=(t:number)=>travel(t,[[hit,144],[hit+.25,161],[hit+.6,180],[hit+.85,175],[rest,177]])
export const bounces=[[hit,.25,13],[hit+.25,.13,4]]
export function sentry(t:number){
  if(t<swingFrom.at){
    const sag=.021*ease(screws[1].at,screws[1].at+.08,t)
    return {x:mount[0],y:mount[1]+22*sag,angle:sag,lean:0}
  }
  if(t<loose){
    const s=t-swingFrom.at,start=ease(0,.07,s)
    const swing=TAU/8*Math.cos(TAU*s*.75/(loose-swingFrom.at))*Math.exp(-.6*s)
    return {x:last.x+length*Math.sin(swing),y:last.y+length*Math.cos(swing),
      angle:mix(.021,TAU/8-swing,start),lean:0}
  }
  if(t<hit){
    const s=t-loose,T=hit-loose,y=last.y+length
    return {x:mix(last.x,144,s/T),y:y+((floor-y)/T-gravity*T/2)*s+gravity*s*s/2,
      angle:mix(TAU/8,.62,s/T),lean:0}
  }
  const x=roll(t)
  const hop=bounces.reduce((n,[at,dt,height])=>{
    const u=(t-at)/dt
    return u>0&&u<1?4*height*u*(1-u):n
  },0)
  return {x,y:floor-hop,angle:.62+(x-144)/radius,lean:ease(hit+.35,rest,t)}
}
// It follows each pass until it is cut off. The last light is gone
// before anyone asks where the monitor went.
export const attention=(t:number)=>ease(52.9,53.3,t)*(1-ease(hit-.05,57.05,t))*
  (t>loose&&t<57.1?.62+.38*Math.sin(41*t)*Math.sin(17*t):1)

// Each screw clips the top of the plinth, then comes to rest on the desk.
const fall=1900
function drop(i:number){
  const {at,x,y,slide}=screws[i]
  const up=-70,clip=(-up+Math.sqrt(up*up+2*fall*(ledge-y)))/fall
  const kick=-205-9*i,floor=desk+8+(i%2)*3
  const down=(-kick+Math.sqrt(kick*kick+2*fall*(floor-ledge)))/fall
  return {up,clip:at+clip,kick,floor,land:at+clip+down,speed:(slide-(x-mount[0]))/(clip+down+.09)}
}
export const drops=screws.map((_,i)=>drop(i))
export function screw(i:number,t:number){
  const {at,x,y,spin}=screws[i],{up,clip,kick,floor,land,speed}=drops[i]
  if(t<at)return {x,y,angle:-TAU*1.5*ease(at-.21,at,t),out:ease(at-.21,at,t),free:false}
  const s=Math.min(t,land)-at,slow=Math.max(0,t-land)
  const a=t<clip?y+up*s+fall*s*s/2:t<land?ledge+kick*(t-clip)+fall*(t-clip)**2/2:floor
  return {x:x+speed*(s+.09*(1-Math.exp(-slow/.09))),y:a,out:1,free:true,
    angle:spin*(s+.12*(1-Math.exp(-slow/.12)))}
}

// The user's question and the agent's answer flip up behind the glass.
export const asked=57.33,answered=58.45,folded=60.42
export function flag(t:number,i:number){
  const s=t-[asked,answered][i]
  if(s<=0)return 0
  return (1-Math.exp(-11*s)*Math.cos(19*s))*(1-ease(folded+.12*i,folded+.23+.12*i,t))
}
export const flags=[{x:-104,width:146},{x:120,width:112}]
export const hinge=-12,flagHeight=80

// October's clockwork firefly is the coding agent. It works around the
// four corners, shoulders the monitor off its hook, then hears the question.
const X:[number,number][]=[[53.7,292],[54.2,142],[54.7,-36],[54.89,-34],[55.1,50],[55.18,51],[55.39,50],[55.47,49],[55.68,-38],[55.79,-56],[55.9,-33],[56.14,6],[56.55,54],[57.2,60],[57.52,72],[58.1,56],[58.45,60],[58.63,45],[58.81,51],[59.12,124],[59.8,126],[60.2,160],[60.35,158],[lifted,153]]
const Y:[number,number][]=[[53.7,-173],[54.2,-132],[54.7,-13],[54.89,-15],[55.1,-12],[55.18,-14],[55.39,-73],[55.47,-74],[55.68,-101],[55.79,-79],[55.9,-65],[56.14,-83],[56.55,-86],[57.2,-90],[57.52,-107],[58.1,-46],[58.45,-10],[58.63,-66],[58.82,-117],[59.12,-122],[59.8,-119],[60.2,-141],[60.35,-140],[lifted,-139]]
const depth:[number,number][]=[[53.7,-190],[54.5,-9],[59.8,0],[60.25,-92],[lifted,-83],[seated,34],[62.45,96]]
const heading:[number,number][]=[[53.7,-2.72],[54.4,-2.48],[54.73,-.71],[54.9,-.62],[55.1,-2.4],[55.44,-2.46],[55.64,-1.7],[55.79,-.35],[55.92,-.12],[56.25,-.3],[56.6,.43],[57.3,.47],[57.53,2.62],[58.1,2.45],[58.44,.62],[58.74,.9],[59.14,2.41],[59.75,2.32],[60.15,-.55],[60.5,-.7],[60.86,-2.5],[61.7,-2.64],[62.1,-.33]]
export function agent(t:number){
  const place=(t:number):Point=>{
    const book=volume(t),carry=ease(60.4,60.86,t),leave=ease(61.72,62.52,t)
    const x=mix(travel(t,X),book.x-.12*book.width,carry)+253*leave
    const y=mix(travel(t,Y),book.y-.74*book.width-13,carry)+23*leave
    return [x+1.8*Math.sin(5.1*t),y+2.1*Math.sin(3.7*t+1)]
  }
  const [x,y]=place(t),[a,b]=place(t-.035),[u,v]=place(t+.035)
  const limit=(n:number,k:number)=>k*Math.tanh(n/k)
  const z=travel(t,depth)
  return {x,y,z,scale:1.62*330/(330-z),
    fly:pose([0,0,0],[travel(t,heading),limit((b-v)/.07/640,.52),limit((u-a)/.07/900,.42)],
      0,t*TAU*4.5+.5*Math.sin(5.7*t),[0,0,270])}
}
