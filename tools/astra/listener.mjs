// Separate the path of the sound source from the camera following it.
// The cinema and phone share a stereo master, so place sources using a
// constant listening angle, even when the phone lens is pulled wider.
import {PerspectiveCamera,Vector3} from 'three'
import {place,headlamp,drop,keys,bells,strings,speed} from '../../src/astra/route.ts'
import {wheelRadius,wheelBase} from '../../src/astra/streamliner.ts'
import {Swim} from '../../src/astra/swim.ts'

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
console.log(JSON.stringify({
  train:trace(11,33,headlamp),
  wheel:2*Math.PI*wheelRadius(2)/speed,
  axles:wheelBase.map(z=>z/speed),
  droplet:trace(7.6,32,drop),
  whale:trace(35.2,51.2,t=>{
    whale.pose(t)
    return whale.position.toArray()
  }),
  bronze:fixed(bells),keys:fixed(keys),cables:fixed(strings)
}))
