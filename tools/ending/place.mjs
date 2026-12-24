// The clock for the tools, from src/ending/timing.ts and nowhere else.
import {start,landing,duration,credits,stations,at,lasts} from '../../src/ending/timing.ts'
export {start,landing,duration,credits,stations,at,lasts}
// The second at which December is over in the released film, which opens with the rewind.
export const joins=start+32
// What a second of the whole ending shows: 'snow 12.34'.
export const station=t=>t<landing?'landing':stations.findLast(([id])=>at[id]<=t-landing+1e-6)[0]
export const begins=id=>id==='landing'?0:landing+at[id]
export const place=(t,digits=2)=>station(t)+' '+(t-begins(station(t))).toFixed(digits)
// A part of the ending, as somebody writes it: nothing for all of it, 41:53, or the
// name of a part, which comes with both of its handovers. `from` is 0 for the
// clock of the whole ending and `landing` for the clock of the credits.
export function part(text,from=0){
  if(!text||text.startsWith('--'))return [0,duration-from]
  if(text!=='landing'&&!(text in at))return text.split(':').map(Number)
  const a=begins(text)-from,b=a+(text==='landing'?landing:lasts[text])
  return [Math.max(0,+(a-2).toFixed(3)),Math.min(duration-from,+(b+2).toFixed(3))]
}
