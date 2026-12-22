// Separate the path of the sound source from the camera following it.
// The cinema and phone share a stereo master, so place sources using a
// constant listening angle, even when the phone lens is pulled wider.
import {PerspectiveCamera,Vector3} from 'three'
import {place,headlamp,drop,keys,bells,strings,speed} from '../../src/astra/route.ts'
import {turn,valve} from '../../src/astra/steam.ts'
import {wheelBase} from '../../src/astra/streamliner.ts'
import {Swim} from '../../src/astra/swim.ts'
import {departures} from '../../src/astra/arcs.ts'
import {shimmer} from '../../src/astra/current.ts'
import {towers} from '../../src/astra/turrets.ts'
import {pitch,feed,rack} from '../../src/astra/roller.ts'

const c=new PerspectiveCamera(),p=new Vector3(),local=new Vector3()
const whale=new Swim()
const round=x=>Math.round(x*1e4)/1e4
function microphone(t,pt){
  place(c,t,16/9)
  p.set(...pt)
  local.copy(p).applyMatrix4(c.matrixWorldInverse)
  const pan=local.x/Math.max(.3,Math.hypot(local.x,local.z))
  return [round(t),round(pan),round(local.length())]
}

const trace=(start,end,point)=>{
  const n=Math.round((end-start)*40)
  return Array.from({length:n+1},(_,i)=>{
    const t=start+i/40
    return microphone(t,point(t))
  })
}
const fixed=items=>items.map(({t,contact})=>trace(t,t+3,()=>contact))
const perforations=loop=>Array.from({length:801},(_,i)=>{
  const t=rack+i/200
  return [round(t),feed(t,false,loop)/pitch]
})
console.log(JSON.stringify({
  stock:perforations(false),
  loop:perforations(true),
  train:trace(11,33,headlamp),
  wheel:turn,valve,
  axles:wheelBase.map(z=>z/speed),
  droplet:trace(7.6,32,drop),
  whale:trace(35.2,51.2,t=>{
    whale.pose(t)
    return whale.position.toArray()
  }),
  fins:[-1,1].map(side=>trace(36.4,49,t=>whale.pose(t).tip(side))),
  currents:Array.from({length:5},(_,j)=>trace(32.15,35.2,t=>shimmer(t,j))),
  towers:towers.map(({x,top,z,appear})=>trace(appear,appear+3,t=>whale.pose(t).at([x,top,z]))),
  stars:departures().map(({flash,span,comet})=>trace(flash,flash+span,t=>comet((t-flash)/span))),
  bronze:fixed(bells),keys:fixed(keys),cables:fixed(strings)
}))
