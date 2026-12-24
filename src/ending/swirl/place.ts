import {district} from '../../overture/vortex-city.ts'

// One place for `swirl` and `music`: the same 10,000 lights go from the
// city's windows to the whirl, to the staff, to the pixels of July's first
// version, to its lines, and to the finished picture. Metres.
export const lights=10_000
// The film's city, a little smaller than the hall's own scale, far below.
export const K=.3
export const city=[0,-12.5,-27] as const
// The gold model stands where the live whirl will turn later.
export const model={at:[0,2.35,-15] as const,size:1.0}
export const whirl={at:[0,3.1,-15.5] as const,size:1.42}
// `music` begins this far down the road.
export const onward=-40
// The staff: five lines, in the space of `music`. They stay to the end as
// the wires beside the track.
export const staff={z:-11,low:2.95,gap:.5,left:-15,right:15,calm:.10}

// When things happen in `swirl`, in its own seconds.
export const cues={settle:2.4,note:2.4,stroke:7.2,dark:9.6,black:12.8,one:13.8,ten:15.2,hundred:16,thousands:16.8,
  lift:17.6,whirl:19.2,flat:23.7,end:25.6} as const

let shared:ReturnType<typeof build>|undefined,raw:ReturnType<typeof district>|undefined
export const town=()=>shared??=build()
// The first half of the work, for a step of its own.
export const lots=()=>raw??=district()
function build(){
  const block=lots()
  const {home,flight}=block
  // The film's own first window, in the middle of the tower on the axis.
  let first=0,best=1e9
  for(let i=0;i<lights;i++)if(flight[4*i]===18){
    const d=Math.abs(home[4*i])
    if(d<best){best=d;first=i}
  }
  const [x0,y0,z0]=home.slice(4*first,4*first+3)
  // Nine more on the same floor and just below, then the tower, then all.
  const far=(i:number)=>{
    const dx=home[4*i]-x0,dy=home[4*i+1]-y0,dz=home[4*i+2]-z0
    return home[4*i+3]===0&&Math.abs(dz)<.1?Math.hypot(dx,dy*1.6):40+Math.hypot(dx,dy,dz)
  }
  const order=Array.from({length:lights},(_,i)=>i),away=order.map(far)
  order.sort((a,b)=>away[a]-away[b])
  // The first ten light up from left to right, one for each note.
  const ten=order.slice(1,10).sort((a,b)=>home[4*a]-home[4*b])
  order.splice(1,9,...ten)
  const rank=new Float32Array(lights),wake=new Float32Array(lights)
  order.forEach((i,n)=>{rank[i]=n;wake[i]=wakes(n)})
  return {block,rank,wake,first:[x0,y0,z0] as [number,number,number]}
}
// The moment light number n goes on.
export function wakes(n:number){
  if(n<1)return cues.one
  if(n<10)return cues.ten+.08*(n-1)
  if(n<100)return cues.hundred+.8*(n-10)/90
  return cues.thousands+.8*Math.log10(n/100)/2
}
// How many windows are lit, for the counter.
export function lit(t:number){
  if(t<cues.one)return 0
  if(t<cues.ten)return 1
  if(t<cues.hundred)return 1+Math.min(9,1+Math.floor((t-cues.ten)/.08+1e-6))
  if(t<cues.thousands)return Math.min(100,10+Math.floor((t-cues.hundred)/.78*90))
  return Math.min(lights,Math.round(100*10**(2*Math.min(1,(t-cues.thousands)/.8))))
}
export const station=(p:readonly [number,number,number]):[number,number,number]=>
  [city[0]+K*p[0],city[1]+K*p[1],city[2]-K*p[2]]

