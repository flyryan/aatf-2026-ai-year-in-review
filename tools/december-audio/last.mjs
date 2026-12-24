// METR's test, the five terminals and the train. Every time is on its own
// scene's clock and comes from the picture itself.
import {cues as street} from '../../src/december/metr.ts'
import {where} from '../../src/december/marbles.ts'
import {cues as desk,speed as dive} from '../../src/december/thousands.ts'
import {cues as cab,clacks,lamps,speed} from '../../src/december/slowdown.ts'

const hz=120
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const spot=({t,x,v})=>[t,x,v]

export function last(){
  const s=street(),top=dive(11.2)
  return {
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
