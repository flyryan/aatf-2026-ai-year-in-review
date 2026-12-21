import counts from '../../art/october/manuscripts.json' with {type:'json'}
import {rand,smooth as ease,mix,TAU} from '../stage/math.ts'
import {crown,midline} from './cupola.ts'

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

// Three early sheets lead the rest of the release through the oculus.
// Distribute by a coprime stride so adjacent leaves don't share a course.
export const papers=folders.flatMap(([id,n],j)=>Array.from({length:n},(_,k)=>({
  id,j,k,seed:17*Number(id)+k
}))).map((paper,i)=>{
  const {seed,k,id}=paper
  const hero=id==='003'
  const spin=TAU*rand(seed+37)
  const stream=((i*193+53)%slots.length)/slots.length
  const across=((i*117+211)%slots.length)/slots.length-.5
  const slot=slots[(i*331+169)%slots.length]
  const lane=stream<.159?0:stream<.379?1:2
  const course=lane===2?(stream-.379)/.621:lane?(stream-.159)/.22:stream/.159
  const release=hero?28.644+.382*k:30.308+1.961*(1-course)+.423*rand(7*seed)+.292*(2-lane)
  const r=hero?1.64:1.07+3.56*Math.sqrt(rand(seed+14))
  const a=hero?.631+2.19*k:-1.75+across*4.36+stream*2.1
  const start={x:Math.sin(a)*r,y:crown,z:Math.cos(a)*r}
  const size=hero?.819:.293+.253*rand(seed*27)
  const settle=38.232+.515*rand(31*seed)+.059*slot.x
  const leave=43.921+.211*rand(seed*23)+.081*(slot.x+3.42)+.057*(3.59-slot.y)
  return {...paper,hero,slot,release,settle,leave,start,spin,size,lane,course,across}
})
export type Paper=typeof papers[number]
// A wave curls over an empty pocket, then breaks into the foreground.
// The low undertow, the whitecap and the spray are separate streams
// with different angular velocities around the same moving crest.
function breaker(p:Paper,t:number){
  const {seed,spin,course,lane,across}=p
  const spray=lane===0
  const u=t-34.82
  const d=course+.095*u+.051*Math.sin(3.3*across+.7*u)
  const a=Math.PI*2.19*(d-.555)
  const r=3.07+.24*Math.sin(4.8*u+spin)+.73*across
  const lip=ease(.887,1.324,d)
  const flow=ease(.363,.657,d)
  const height=lane===1?-.061+1.51*d+.81*Math.sin(5*d+u)+across*1.8:mix(.16+6.46*d,4.31+r*Math.sin(a),flow)
  const x0=lane===1?12.5*d-5.06:mix(-9.3+9.87*d,-.53-r*Math.cos(a)+2.34*lip,flow)
  const drift=lane===1?.413:spray?.941:.377
  const x=x0+.864*u+.814*across+drift*(Math.sin(spin+t*2.02)+.7*Math.sin(seed*3))
  const y=height+.32*Math.sin(3*d+2.6*across+.76*u)+drift*(Math.cos(spin+t*2.73)+Math.cos(seed*21))+(spray?1.02:0)
  const z=across*5.56+.513*Math.sin(spin+1.963*t)+Math.sin(3.13*d+1.282*across)*1.16-1.964*lip
  return {x,y,z}
}

// After the figure breaks apart, the same leaves orbit the chronometer.
// A few spiral in to meet us at the glass, the rest follow the next ascent.
export const problems=['146','148','153']
function wheel(p:Paper,t:number){
  const {seed,spin,course}=p
  const outer=rand(seed+8)
  const arc=spin+(t-43)*(.67+.29*outer)+.77*ease(51.43,55.32,t)
  const scatter=ease(50.87,54.24,t)
  const inward=ease(62.74,67.5,t)
  const orbit=3.03+2.81*outer+.27*Math.sin(spin+1.79*t)+.37*scatter
  const r=orbit+.36*inward
  const z=2.29*course+.71*Math.sin(arc*1.592)
  const last=ease(70.75+1.8*rand(seed+7),76.18,t)
  const theta=arc+last*1.76
  return {x:Math.cos(theta)*r*(1-last*.42),y:midline+Math.sin(theta)*r+last*(14+outer*14),z,
    width:.183+.16*course,roll:theta+1.57,yaw:.87*Math.sin(3.57*t+spin),pitch:.61*Math.cos(2.835*t+spin),
    bend:.174*Math.sin(spin+3.4*t),alpha:(1-.74*scatter+.3*inward)*(1-ease(73.36,75.63,t))}
}
export function manuscript(p:Paper,t:number){
  const {slot,seed,hero,k,spin,start,course}=p
  const age=t-p.release
  const q=ease(0,hero?4.8:.65+Math.max(.6,33.4-p.release),age)
  const set=ease(35.42+.924*rand(7*seed)+.2*slot.x,p.settle,t)
  const lift=ease(p.leave,p.leave+2.585,t)
  const roll=spin+age*(1.792+.76*rand(seed))
  const phase=spin+t*3.72
  const bob=Math.sin(phase)
  const sheet=breaker(p,t)
  // Wind the column from above and through the opening before fanning
  // out into the room. The leading pages narrowly miss the moving lens.
  const theta=age*(.591+.327*course)
  const rad=1+.18*Math.sin(Math.PI*q)
  let x=mix((start.x*Math.cos(theta)+start.z*Math.sin(theta))*rad,sheet.x,q)
  let y=mix(crown-4.51*age,sheet.y,q)
  let z=mix((start.z*Math.cos(theta)-start.x*Math.sin(theta))*rad,sheet.z,q)
  if(hero){
    const pass=30.946+.19*k
    const f=ease(p.release,pass,t)*(1-ease(pass,33.76+k*.26,t))
    x=mix(x,-.09+.42*k+(t-pass)*(k===1?3.02:-3.53),f)
    y=mix(y,3.996+.19*k-(t-pass)*4.73,f)
    z=mix(z,-.566+.32*k+(t-pass)*1.86,f)
  }
  // A pressure front travels out through the wave, suspending the pages.
  const swell=Math.sin(Math.PI*set)
  x=mix(x,slot.x+.002*bob,set)+swell*.77*Math.cos(spin+.43*t)
  y=mix(y,slot.y+.002*Math.cos(spin+t*2.1),set)+swell*(.714+.48*bob)
  z=mix(z,.096*Math.cos(1.04*slot.x+.51*slot.y-2.55*t)+.003*bob,set)-1.21*swell
  const flutter=(1-set)*Math.sin(roll)
  const fallPitch=mix(-Math.PI*.5,0,ease(.31,3.21,age))
  const angle=(1-set)*(1.91*Math.sin(roll*.78)+(hero?.373:.85)*Math.cos(phase))
  const orbit=wheel(p,t)
  const face=hero?ease(.07,1.41,age)*(1-ease(30.83,31.67,t-.17*k)):0
  x=mix(x,orbit.x,lift)
  y=mix(y,orbit.y,lift)
  z=mix(z,orbit.z,lift)
  const yaw=mix(mix(1.26*flutter+set*.073*bob,orbit.yaw,lift),bob*.31,face)
  const pitch=mix(mix((1-set)*(fallPitch+.945*Math.cos(roll*1.33)),orbit.pitch,lift),-1.41+.23*bob,face)
  return {x,y,z,width:mix(mix(p.size,.108,set),orbit.width,lift),
    alpha:(hero?ease(-.462,-.05,age):ease(-.986,-.29,age))*orbit.alpha,
    roll:mix(mix(angle+.019*bob,orbit.roll,lift),.07*Math.sin(t*4),face),yaw,pitch,bend:mix(.21*flutter,orbit.bend,lift)*(1-.734*face),
    light:Math.cos(yaw)*Math.cos(pitch),set,lift}
}
