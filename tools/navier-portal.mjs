// A listener at the camera, from the top of the library to the rail.
// Sample both framing choices off line. The player has one stereo track.
import {PerspectiveCamera} from 'three'
import {align} from '../src/september/library.ts'
import {mouth,passageCamera,start,depth,open,through} from '../src/september/passage.ts'
import {ascent,surfaceTime,shaft,settled} from '../src/september/ascent.ts'
import {waterline} from '../src/september/breach.ts'

export const hz=120
export const marks={start,open,through,surfaceTime,settled}
export function listen(w,h){
  const eye=new PerspectiveCamera()
  return Array.from({length:Math.ceil((settled+.5-start)*hz)+1},(_,i)=>{
    const t=start+i/hz
    if(t<29){
      align(eye,t,w,h)
      eye.updateMatrixWorld()
    }else passageCamera(eye,t,w,h)
    const pos=eye.position.y/(t<29?mouth:1)
    // Invert the longitudinal profile of flume() a short distance
    // ahead of the eye. Follow one crest of the turning sheet, with a
    // smooth lead into the bend as the camera crosses the library floor.
    const s=Math.min(1,((Math.log1p(Math.exp(-14*pos))/14+.018)/shaft)**(1/3.39))
    const a=1.95*t+5.6*s+1.1*s*s
    const right=eye.matrixWorld.elements
    const crest=Math.cos(a)*right[0]+Math.sin(a)*right[2]
    const q=ascent(w,h,t)
    const distance=Math.hypot(q.x,q.z)
    const pool=-(q.cy*q.x+q.sy*q.z)/Math.max(.02,distance)
    // Fraction of the film above the surface. Sample across the lens,
    // including the small ripples and the portrait crop.
    let air=0
    for(let j=0;j<31;j++){
      const x=((j+.5)/31-.5)*w/h
      air+=Math.max(0,Math.min(1,waterline(t-surfaceTime,x)))/31
    }
    return {t,pos,depth:depth(t),crest,air,orbit:q.orbit,pool,distance,x:q.x,z:q.z,yaw:q.yaw}
  })
}
if(process.argv.includes('--export')){
  const wide=listen(1920,1080),phone=listen(390,844)
  console.log(JSON.stringify({marks,wide,phone}))
}
