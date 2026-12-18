import {type Point,ease,mix,TAU} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {cubic} from './frame.ts'
import {beat} from './timing.ts'
import score from '../../art/july/armillary.json' with {type:'json'}

// The mixer reads the same notes, hinge times and positions. Measure
// clockwise and anticlockwise from the feed on the left of the hoop.
export const {breach:entry,terminal}=score
export const traceNotes=terminal.traceNotes.map((_,i)=>(terminal.firstTraceBeat+i)*beat)
export const centre:Point=[635,157]
export const rim=98,facet=133
const west=-TAU/4
export function radial(angle:number,r:number):Point{return [r*Math.sin(angle),-r*Math.cos(angle)]}
const sockets:Point[]=[[86,244],[84,264],[83,278],[83,293],[81,305],[81,323],[79,337],[78,357]]

export const routes=score.shields.map(({octants},i)=>{
  const arc=octants*TAU/8,angle=west+arc
  const hit=(score.firstChimeBeat+i*score.chimeSpacingBeats)*beat
  const hinge=hit-score.hingeSeconds,join=hinge-Math.abs(octants)*score.rimSecondsPerOctant
  const launch=join-score.flightSeconds
  const send=(score.firstDownloadBeat+score.downloadSpacingBeats*i)*beat
  const [x,y]=sockets[i],port:Point=[x-centre[0],y-centre[1]]
  const input=(u:number)=>cubic(port,[-341,y-centre[1]+18],[-239,4+9*i],[-rim,0],u)
  const track=(u:number)=>radial(west+arc*u,rim)
  const lift=(u:number)=>radial(angle,mix(rim,facet,u))
  const output=(u:number)=>radial(angle+.31*u*Math.sin(3.5*u),facet+469*u)
  const position=(t:number):Point=>{
    if(t<join)return input(sat((t-launch)/score.flightSeconds))
    if(t<hinge)return track((t-join)/(hinge-join))
    return lift(ease(hinge,hit,t))
  }
  return {angle,launch,join,hinge,hit,send,input,track,lift,output,position}
})
export type Route=typeof routes[number]
export const sealed=routes.at(-1)!.hit+score.rimSecondsPerOctant*.5

// Both diagrams begin with the same top-left unit. A chime adds
// mirrored cells on the right and bottom, closing each new corner
// before the next square starts. The original cell never moves.
const additions:Point[][]=[
  [[1,0],[0,1]], [[1,1]],
  [[2,0],[0,2]], [[2,1],[1,2],[2,2]],
  [[3,0],[0,3]], [[3,1],[1,3]], [[3,2],[2,3]], [[3,3]]
]
export const parameterLights=additions.flatMap((cells,i)=>
  cells.map(([col,row])=>({col,row,hit:routes[i].hit})))
