// Every lamp in the rail yard, the rails that reach it and the engine, as
// the camera sees them. The score plays from this sheet.
import {yardCues as cues,june} from '../src/june/timing.ts'
import {lamps,trackAt,frontAt,noseAt,own,project,depth,yardCamera} from '../src/june/yard.ts'

const f=t=>yardCamera(1920,1080,t)
const across=(x,y,z,t)=>{const {left,width}=f(t);return 2*(project(x,y,z)[0]-left)/width-1}
export const relays=lamps
  .filter(l=>l.d<105&&l.turn>cues.from-.2&&l.turn<cues.to)
  .map(l=>({at:l.turn,side:across(l.x,1.1,l.z,l.turn),distance:l.d}))
  .filter(l=>Math.abs(l.side)<1.04).sort((a,b)=>a.at-b.at)
export const engine=t=>({at:t,distance:depth(own,noseAt(t)+1.3),side:across(own,4,Math.max(3,noseAt(t)+1.3),t)})
// The tips of the new rails, nearest first.
export const tips=t=>Array.from({length:20},(_,i)=>trackAt(i-6))
  .map(x=>{const z=frontAt(x,t)-9.5;return {distance:depth(x,z),side:across(x,0,Math.max(z,2),t)}})
  .filter(p=>p.distance>7&&Math.abs(p.side)<1.2).sort((a,b)=>a.distance-b.distance)

if(process.argv.includes('--export')){
  const path=[];for(let t=june.launch+5;t<=june.ace+1e-6;t+=.05)path.push({...engine(t),tips:tips(t).slice(0,4)})
  console.log(JSON.stringify({cues,relays,path}))
}
