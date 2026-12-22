import {type Point,ease,pulse} from '../overture/paint.ts'
import {cues} from './timing.ts'

// A two-color example of Erdős #183. On five stars, the gold and
// blue threads each form a five-cycle. A sixth star forces triangles
// in a single color. Here the blue one and gold one meet at that star.
export const stars:Point[]=[[-146,56],[-135,-42],[134,-38],[1,-78],[146,62],[3,34]]
const drawing=[
  [0,1,0],[0,4,0],[1,2,1],[2,3,1],[3,4,1],
  [0,2,2],[1,3,2],[2,4,2],[0,3,3],[1,4,3]
].map(([from,to,note])=>{
  const step=Math.abs(from-to)
  return {from,to,at:cues.results[note],gold:step===1||step===4}
})
// The fifth note lights the finished five-star drawing. On the next
// note, a thread from the top vertex lights a new star in the middle.
const sixth=[[3,5,true],[5,1,true],[5,2,false],[5,0,true],[5,4,false]] as const
const links=[...drawing,...sixth.map(([from,to,gold],i)=>({from,to,at:cues.results[5+i],gold}))]
const triangles=[
  {corners:[5,1,0],gold:true,at:cues.results[8]},
  {corners:[5,2,4],gold:false,at:cues.results[9]}
]

export function sketch(t:number,still=false){
  const u=still?cues.results[9]+.25:t
  const enter=ease(cues.results[5]-.115,cues.results[5]+.01,u)
  const spark=still?0:pulse(u,cues.results[4],.135)
  const strokes=links.map(line=>({...line,length:ease(line.at-.258,line.at,u)}))
  const fills=triangles.map(f=>({...f,light:ease(f.at-.018,f.at+.14,u)}))
  const change=ease(cues.results[5]-.23,cues.results[5]+.43,u)
  return {enter,spark,strokes,fills,change}
}
