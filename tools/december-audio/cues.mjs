// Run the drawing functions on the exposure clock. Events stay tied to
// contact and changing speed if the editorial holds change in the future.
import {at,end,beat,bar,shots} from '../../src/december/timing.ts'
import {pose} from '../../src/december/robot.ts'
import {guests,hops,placed,flash} from '../../src/december/ceremony.ts'
import {silicon} from '../../src/december/flight.ts'
import {vane} from '../../src/december/board.ts'
import {plates} from '../../src/december/night.ts'
import {advance} from '../../src/december/archive.ts'
import {sockets,turnOn} from '../../src/december/measure.ts'
import {towers,flights} from '../../src/december/windows.ts'
import {pulls} from '../../src/december/brewer.ts'
import {marks} from '../../src/december/layers.ts'
import {flips} from '../../src/december/music.ts'
import {arrival,landing,order,square,drop,job,dropped} from '../../src/december/inquiry.ts'
import {drawn} from '../../src/december/genome.ts'
import {strikes,rise} from '../../src/december/arches.ts'
import {found,count} from '../../src/december/donut.ts'
import {foldProgress} from '../../src/december/fold.ts'
import {service} from '../../src/december/schedule.ts'
import {pitch,pickup,distance} from '../../src/december/departure.ts'
import {stride} from '../../src/astra/roller.ts'
import {last} from './last.mjs'

const list=(count,fn)=>Array.from({length:count},(_,i)=>fn(i))
const hz=120
function when(fn,end=15){
  let start=0
  if(!fn(end))throw Error('Cue never reached')
  for(let k=0;k<28;k++){
    const mid=(start+end)*.5
    if(fn(mid))end=mid
    else start=mid
  }
  return end
}
const travel=list(6*hz+1,i=>pose(i/hz))
// Each short hop of the wedding party ends in a footfall.
const feet=guests.flatMap((_,i)=>list(hops(i),k=>{
  const t=when(t=>placed(i,t).u>=(k+1)/hops(i)-1e-6)
  return [t,placed(i,t).x]
})).sort((a,b)=>a[0]-b[0])
const scan=list(7*hz+1,i=>advance(i/hz).speed/stride)
const film=[false,true].map(fast=>list(10*hz+1,i=>distance(i/hz,fast)/pitch))
// The band and the effects were recorded straight through. Claude's film and
// some later scenes were let into that print, so their clock skips them.
const skipped=['opus','locks','vote'].map(id=>[at[id],at[shots[shots.findIndex(s=>s.id===id)+1].id]-at[id]])
// Nine bars more of the train, let in where it has finished braking.
if(end-at.slowdown>9.6)skipped.push([at.slowdown+4.8,end-at.slowdown-9.6])
const run=t=>Math.round(skipped.reduce((u,[from,gap])=>t>from+gap/2?u-gap:u,t)*1e6)/1e6
const played=Object.fromEntries(Object.entries(at).filter(([id])=>!['opus','locks','vote'].includes(id)).map(([id,t])=>[id,run(t)]))
const cue={at:played,end:run(end),beat,bar,hz,travel,feet,flash,
  dressed:guests.map((_,i)=>placed(i,0).change).sort((a,b)=>a-b),
  scan,film,pickup,
  satellite:[.17,...list(6,i=>i).filter(i=>i!==2).map(i=>when(t=>silicon(t,i)>.998)).sort((a,b)=>a-b)],
  vanes:list(91,i=>vane(i,0).when+.27),
  survey:plates.map(p=>p.at),
  chips:list(sockets,i=>turnOn(i)+.062),
  windows:towers.map(({x,start,main})=>[start,x,main]),
  landings:flights(1920,1080).map(f=>[f.end,f.to.x]),
  layers:marks,flips,
  pulls, questions:order.map((_,i)=>arrival(i)+landing), drawn, drop,
  job,dropped,
  answers:list(100,i=>square(i).u+.145),
  arches:strikes.map(s=>s+.19), rise, points:list(count,found),
  creases:list(4,i=>when(t=>foldProgress(t)[i]>.68)),
  down:when(t=>service(t,false).blade>.998),
  halted:when(t=>service(t,false).x>126.99),
  days:list(14,i=>when(t=>service(t,true).day>=i+1)),
  up:when(t=>service(t,true).blade<.002),
  ...last(),
}
process.stdout.write(JSON.stringify(cue))
