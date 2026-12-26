import {district} from '../../overture/vortex-city.ts'

// The 10,000 lights are the windows of the city. In the first version they go into
// the model, then they are the whirl themselves. Metres.
export const lights=10_000
// The film's city, a little smaller than the hall's own scale, far below.
export const K=.3
export const city=[0,-12.5,-27] as const
// One place for both: first a model stands there, later the lights alone. The
// size is metres for each unit of the paper's flow.
export const whirl={at:[0,3.1,-15.5] as const,size:1.42}

// When things happen in `swirl`, in its own seconds. `score` reads them too.
export const cues={
  // The windows come on, the first few while `music` is still going. Then the model
  // draws itself, and the lights leave for it.
  lamps:-.4,night:2.8,model:1.9,into:4,
  // The film stops in its own player, and goes on where it stopped.
  pointer:7.6,pause:9.4,circle:[10.4,11.6],note:[12,15.4],play:17,
  // The model goes, and with it all light. While the last lights still fall, one
  // window comes on.
  stroke:18.4,broken:20.4,
  // The windows are counted, and all of them make the whirl.
  one:20.8,ten:22.4,hundred:23.2,thousands:24,whirl:24.8,full:27.6,
  // Ryan’s second note, while the whirl turns
  // Once it has been read, the whirl gets three times as fast. Then it slows down to the
  // speed at which the next station takes it over.
  faster:[26.25,27.8],quicker:[30.95,32.55],film:31.3,calmer:[36.6,38.4],
  green:34.4,end:38.4} as const
// The film's own time. It stands while the film is paused: everything in the
// picture lives on it, only pointer, pencil and player do not.
export const held=cues.play-cues.pause
export const reel=(t:number)=>t<cues.pause?t:t<cues.play?cues.pause:t-held
const on=<K extends keyof typeof cues>(k:K)=>+reel(cues[k] as number).toFixed(3)
export const film={lamps:on('lamps'),night:on('night'),model:on('model'),into:on('into'),pause:on('pause'),stroke:on('stroke'),broken:on('broken'),
  one:on('one'),ten:on('ten'),hundred:on('hundred'),thousands:on('thousands'),whirl:on('whirl'),full:on('full'),fallen:14.4,green:on('green'),end:on('end')} as const
// The minute the player shows: the swirl stands at 0:58 in the film.
export const shown=(t:number)=>58+Math.max(0,reel(t)-cues.into)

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
// The second of the film in which window number n is counted
export function wakes(n:number){
  if(n<1)return film.one
  if(n<10)return film.ten+.08*(n-1)
  if(n<100)return film.hundred+.8*(n-10)/90
  return film.thousands+.8*Math.log10(n/100)/2
}
// How many windows are lit at a second of the film, for the counter.
export function lit(t:number){
  // A frame that falls right on the beat has the next one already.
  t+=1e-4
  if(t<film.one)return 0
  if(t<film.ten)return 1
  if(t<film.hundred)return 1+Math.min(9,1+Math.floor((t-film.ten)/.08))
  if(t<film.thousands)return Math.min(100,10+Math.floor((t-film.hundred)/.78*90))
  return Math.min(lights,Math.round(100*10**(2*Math.min(1,(t-1e-4-film.thousands)/.8))))
}

