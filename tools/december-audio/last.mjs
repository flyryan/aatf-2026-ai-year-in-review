// The locks, the vote, METR's test, the five terminals and the train. Every
// time is on its own scene's clock and comes from the picture itself.
import {cues as lock,main,hill,due} from '../../src/december/locks.ts'
import {cues as roll} from '../../src/december/rollcall.ts'
import {cues as street} from '../../src/december/metr.ts'
import {where} from '../../src/december/marbles.ts'
import {cues as desk,speed as dive} from '../../src/december/thousands.ts'
import {cues as cab,clacks,lamps,speed} from '../../src/december/slowdown.ts'

const hz=120
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const spot=({t,x,v})=>[t,x,v]

const turns=o=>list(7*o.rows,n=>[due(o,n%7,Math.floor(n/7)),o.x+n%7+.5,o.z]).sort((a,b)=>a[0]-b[0])

export function last(){
  const s=street(),top=dive(11.2)
  return {
    // The bolt of each window clacks .98 s after its turn began. Far up the hill
    // only the new lamp is seen, and every sixth of them is enough for the ear.
    locks:{...lock,
      house:turns(main).map(([t,x])=>[+(t+.98).toFixed(3),+(x/9).toFixed(3)]).filter(([t])=>t>7.5&&t!==+(lock.last+.98).toFixed(3)),
      town:hill.flatMap(turns).map(([t,x,z])=>[+(t+.6).toFixed(3),+(x/(12+z*.17)).toFixed(3)])
        .filter(([,x])=>Math.abs(x)<1).sort((a,b)=>a[0]-b[0]).filter((_,i)=>i%6===0)},
    vote:Object.fromEntries(Object.entries(roll()).map(([k,v])=>[k,v.t?[v.t,v.x]:v[0]?.t?v.map(({t,x})=>[t,x]):v])),
    metr:{
      run:s.run,lamp:s.lamp,bar:s.bar,halt:s.halt,rise:s.rise,
      stopped:s.stopped.map(spot),leaps:s.leaps.map(spot),clicks:s.clicks.map(spot),
      stairs:s.stairs.map(e=>[...spot(e),e.step]),
      white:s.white.map(({t,x})=>[t,x]),
      // How fast each of the two rolls over the desk, until everything stops.
      desk:s.desk.map(({in:t0,ball})=>({in:t0,speed:list(Math.ceil((s.halt-t0)*hz)+1,i=>{
        const a=where(ball,t0+i/hz),b=where(ball,Math.min(s.halt,t0+(i+1)/hz))
        return +(Math.hypot(b.x-a.x,b.z-a.z)*hz).toFixed(4)
      })})),
    },
    // From the dive on, the city's speed as a part of what it is at the cut.
    thousands:{...desk,rush:list(2*hz+1,i=>dive(desk.dive+i/hz)/top)},
    slowdown:{...cab,clacks,lamps,speed:list(13*hz+1,i=>speed(i/hz))},
  }
}
