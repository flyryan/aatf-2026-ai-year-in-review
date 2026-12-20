import counts from '../../art/october/manuscripts.json' with {type:'json'}
import {rand,smooth as ease,mix,TAU} from '../stage/math.ts'

// Original October 6 contents, by numbered family at revision adc7f124.
// Sort explicitly. The first 99 names have leading zeros and JS enumerates
// integer-like object keys before them. The launch index skipped five IDs.
export const folders=Object.entries(counts).sort(([x],[y])=>Number(x)-Number(y))
export const papers=folders.flatMap(([id,n],j)=>Array.from({length:n},(_,k)=>({
  id,j,k,seed:17*Number(id)+k
})))
type Paper=typeof papers[number]

// A climbing column of air feeds the open skylight. Everything rides the
// same current, including the first wisp leaving Skunky’s lamp. X, Y and Z
// are in the room’s coordinates, with positive Z toward the camera.
export function current(p:number,t:number,radial=1,lag=0){
  const v=ease(0,.17,p)
  const lift=ease(.78,1.08,p)
  const theta=2.21*TAU*(p-.227)+.32*Math.sin(.82*t+2*p)+lag
  const r=(148-48*p+16*Math.cos(5*p)+83*lift)*radial
  const x=mix(783,535+Math.sin(theta)*r,v)
  const y=682-598*p+lift*24*Math.cos(theta)
  const z=mix(-36,Math.cos(theta)*r,v)
  const k=1000/(1000-z)
  return {x:546+(x-546)*k,y:328+(y-328)*k,z,theta,k}
}
export function manuscript({j,k,seed}:Paper,t:number){
  const r=rand(seed*3)
  const released=14.91+4.134*(j/(folders.length-1))**.871+k*.012
  const age=Math.max(0,t-released)
  const p=age/(18.55+2.89*j/folders.length-released)*(.971+r*.061)
  const scatter=rand(j*71)**4
  const {x,y,z,theta,k:scale}=current(p,t,.93+.1*r+scatter*(rand(j+3)-.5)*.711,(rand(j)-.5)*.28+.055*k)
  const w=(9.5+13*rand(seed*6)**1.25)*scale*(.42+.58*ease(0,.10,p))
  const motion=theta+age*2.15+seed*1.93
  const bank=.52*Math.sin(motion)+.14*scatter
  const yaw=Math.atan(2.89*Math.cos(theta))+.14*Math.sin(age*4+j)+bank*.55
  const width=w*(.74+.26*Math.sin(motion))
  const height=w*1.34*(.82+.18*Math.cos(motion*.83))
  return {x,y:y+(r-.49)*(25+24*scatter)*ease(0,.16,p),z,w,width,height,yaw,
    bend:w*(.14+.081*Math.sin(motion))*Math.sin(theta+.57),
    intensity:rand(seed+44),light:.5+.5*Math.cos(motion-.21),
    alpha:ease(0,.095,age)*(1-ease(1,1.16,p))}
}
