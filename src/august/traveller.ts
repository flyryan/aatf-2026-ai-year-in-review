import {ease,keys,pulse,windowed} from '../overture/paint.ts'
import type {PassengerPose} from '../july/passenger.ts'
import {cues} from './timing.ts'

const blink=(t:number,peak:number)=>windowed(t,peak-.092,peak-.015,peak+.027,peak+.146)

// Start at the exact head position of July's last frame. His eyes lead
// his chin up to the stars and then back across the glider's path.
// The hands, sill and torso stay put throughout both shots.
export function watchFlight(t:number,low=false):PassengerPose{
  const q=t+80
  const glint=low?0:Math.max(...cues.results.map(u=>pulse(t,u+.091,.113)))
  const nod=keys(t,[[0,.015],[.85,-.042],[1.38,.004],[3.42,.078],[4.34,.097],[5.26,.045],
    [6.16,.024],[6.88,.09],[7.68,.073],[8.36,.019],[9.09,.067],[9.93,-.05],[10.75,-.018],[12.31,.049]])
  const dx=keys(t,[[0,-2],[.62,-7],[1.5,-9],[2.73,-3],[3.09,-6],[4.20,-10],[4.68,-1],[5.51,-4],[6.06,-6],[6.52,3],
    [7.63,-5],[8.83,-10],[9.55,-7],[10.19,-5],[11.92,-1]])
  const dy=keys(t,[[0,-8],[.63,7],[1.24,-8],[2.05,-16],[3.1,-13],[4.14,-15],[4.68,-14],[5.27,-9],[6.04,-6],
    [6.52,-17],[7.47,-15],[8.02,-11],[8.96,-16],[9.7,6],[10.27,3],[11.83,-9]])
  const reach=4+8*windowed(t,.18,1.15,2.18,3.56)-4*windowed(t,3.25,4.48,4.95,5.88)
    +9*windowed(t,7.11,9.04,10.6,12.08)
  const rise=1.81-1.3*Math.sin(q*3.52)+ease(.09,1,t)*(nod*34-1.63)
  return {nod:nod+.008*Math.sin(q*3.12),reach,rise,dx,dy,shine:.5+1.06*glint,
    blink:low?0:Math.max(blink(t,.89),blink(t,5.31),blink(t,9.55))}
}
