import counts from '../../art/october/manuscripts.json' with {type:'json'}
import {rand,smooth as ease,mix,TAU} from '../stage/math.ts'
import {type Position,eaves,level,radius,step} from './cupola.ts'

// Original October 6 contents, by numbered family at revision adc7f124.
// Sort explicitly. The first 99 names have leading zeros and JS enumerates
// integer-like object keys before them. The launch index skipped five IDs.
export const folders=Object.entries(counts).sort(([x],[y])=>Number(x)-Number(y))

// All the actual manuscripts become the number. The two curved numerals
// use the same 256 places each, leaving 210 for the seven. Coordinates are
// in the atrium, so the typesetting retains depth as we orbit the figure.
function places(){
  const cells:{x:number,y:number}[]=[]
  function row(y:number,start:number,end:number){
    for(let i=start;i<end;i++)cells.push({x:(i-28.5)*.12,y:3.59+(12-y)*.148})
  }
  for(let j=0;j<25;j++){
    const x=12-.5*(j-5)
    if(j<5)row(j,0,18)
    else row(j,x,x+6)
  }
  for(const d of [20,40]){
    const cap=[[5,12],[3,15],[2,16],[1,17],[0,17],[0,6,12,18],[0,5,12,18],[12,18],[12,18],[12,18]]
    cap.forEach((ranges,y)=>{
      for(let i=0;i<ranges.length;i+=2)row(y,d+ranges[i],d+ranges[i+1])
    })
    for(let i=10;i<=20;i++)row(i,d+20-i,d+27-i)
    for(let i=21;i<=24;i++)row(i,d,d+18)
  }
  return cells
}
const slots=places()

// The flare travels outwards from one shelf, releasing its whole family
// of papers together. The three pages of 003 have a separate, earlier
// start at the desk. The percussion follows these cues in october-foley.
export function strike(a:number,y:number){
  return 15.387+.433*Math.abs(a-.243)+.043*Math.abs(y-2.65)
}
export const papers=folders.flatMap(([id,n],j)=>Array.from({length:n},(_,k)=>({
  id,j,k,seed:17*Number(id)+k
}))).map((paper,i)=>{
  const {seed,j,k,id}=paper
  const hero=id==='003'
  const a=(Math.floor(12*rand(4*j+12))-4+.11+.78*rand(j+2))*step
  const y=eaves-level*(.35+3.53*rand(j*9+27))
  const release=hero?14.618+.206*k:strike(a,y)+.016*k
  const slot=slots[(i*331+169)%slots.length]
  const settle=hero?17.58+.014*k:17.086+.419*rand(31*seed)+.044*slot.x
  const leave=19.087+.14*rand(seed*23)+.051*(3.59-slot.y)
  const x=hero?-2.34+.93*k:(rand(2*seed)-.5)*9.35
  const burst={x,y:hero?2.765+.138*k:2.24+4.68*(rand(13*seed)-.37),z:hero?-4.27:-1.64-4.45*rand(seed*29)**4}
  const start={x:Math.sin(a)*(radius-.16),y,z:Math.cos(a)*(radius-.16)}
  const size=hero?.248:.18+.193*rand(seed*27)
  const spin=TAU*rand(seed+37)
  return {...paper,hero,slot,release,settle,leave,start,burst,spin,size}
})
export type Paper=typeof papers[number]

export function manuscript(p:Paper,t:number,desk:Position=p.start){
  const {slot,seed,hero,k,spin}=p
  const age=t-p.release
  const q=t<16.53?ease(p.release,16.53,t):1
  const set=ease(16.28,p.settle,t)
  const lift=ease(p.leave,p.leave+1.34,t)
  const depart=hero?22.289:20.917+.599*rand(713*seed)
  const vanishing=ease(depart-(hero?.112:.236),depart,t)
  const arc=Math.sin(q*Math.PI)
  const noise=(1-set)*(hero?1:.62)
  const src=hero?desk:p.start
  const angle=spin+q*1.9
  let x=mix(src.x,p.burst.x,q)+Math.sin(angle)*arc*(hero?.16:1.6)
  let y=mix(src.y,p.burst.y,q)+arc*(hero?.39:1.3*Math.cos(angle))
  let z=mix(src.z,p.burst.z,q)-.27*arc
  const bob=Math.sin(spin+t*2.9)
  x=mix(x,slot.x+.002*bob,set)
  y=mix(y,slot.y+.002*Math.cos(spin+t*2.1),set)
  z=mix(z,.118*Math.cos(1.04*slot.x+.51*slot.y-3.8*t)+.003*bob,set)
  // Lift in a broad rotating wave, then stream through the oculus.
  const r=.473+3.493*rand(seed*89)
  const phase=spin+lift*3.23+1.76*Math.max(t-20.02,0)**1.51
  const jump=.78*ease(p.leave,p.leave+1.25,t)+.22*ease(p.leave,depart,t)
  x=mix(x,r*Math.sin(phase),lift)
  z=mix(z,r*Math.cos(phase),lift)
  y+=jump*(11.5+2.3*rand(seed)-y)
  if(!hero){
    // Pass through the opening at the top of the dome. Recede in depth
    // beyond the brass circle before the last glint of paper goes dark.
    const away=ease(depart-.937,depart+.197,t)
    y+=away*away*(36+33*rand(seed*693))
  }
  const alpha=ease(0,.071,age)*(1-vanishing)
  const width=mix(p.size,.108,set)+lift*(hero?.48:.181*rand(72*seed))
  const roll=hero?(1-set)*(.15+2.31*q*Math.sin(angle)):noise*(2.84*age+spin)
  const yaw=noise*Math.sin(angle+age*3.71)*1.34*(hero?ease(0,.57,age):1)+set*.111*bob+lift*(phase-.72)
  const pitch=noise*(hero?1.11*(1-ease(0,.43,age)):Math.cos(1.96*age+spin)*1.431)
  const turn=roll+.019*bob+lift*(spin-Math.PI)
  const curl=(noise+lift)*Math.sin(spin+4*age)*.202*(hero?ease(0,.43,age):1)
  if(hero&&t>19.96){
    // Follow the three pages from 003 into the brass lens. A quarter-turn
    // presents their gilt edges as a single vertical stripe in the glass.
    const collect=ease(19.96,20.981+.101*k,t),edge=ease(21.517,22.273,t)
    const spread=k===0?0:(k===1?-1:1)*(1-ease(21.254,21.81,t))
    x=mix(x,.495*spread,collect)
    y=mix(y,10.58+.22*k,collect)
    z=mix(z,-.058*spread,collect)
    const tilt=mix(yaw,0,collect)
    return {x,y,z,width:mix(width,1.43+.52*edge,collect),alpha,roll:mix(turn,-Math.PI*.5*edge,collect),
      yaw:tilt,pitch:mix(pitch-.11*set-1.38*lift,-Math.PI/2,collect),
      bend:mix(curl,.015*Math.sin(t*4+k)*(1-edge),collect),
      light:mix(Math.cos(yaw)*Math.cos(pitch),1-edge,collect),set,lift}
  }
  return {x,y,z,width,alpha,roll:turn,yaw,pitch:pitch-.11*set-1.38*lift,
    bend:curl,light:Math.cos(yaw)*Math.cos(pitch),set,lift}
}
