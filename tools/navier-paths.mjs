// Offline spotting pass. Project the same glass wings and three-dimensional
// lights the audience sees. Nothing here runs in the browser player.
import {PerspectiveCamera,Vector3} from 'three'
import {agents,station,dispatch} from '../src/september/camera.ts'
import {align} from '../src/september/library.ts'
import {position,wingPhase} from '../src/september/emissary.ts'

const eye=new PerspectiveCamera(61,16/9,.05,135)
function screen(t,x,y,z){
  align(eye,t,1920,1080)
  eye.updateMatrixWorld()
  const v=new Vector3(x,y,z).applyMatrix4(eye.matrixWorldInverse)
  const distance=v.length(),depth=-v.z
  v.applyMatrix4(eye.projectionMatrix)
  return {x:v.x,y:v.y,distance,visible:depth>.05&&Math.abs(v.x)<1&&Math.abs(v.y)<1}
}

export function wings(i){
  const start=9.04+i*.61
  const steps=Array.from({length:745},(_,j)=>{
    const {x,y,q,kx,presence}=position(start+j/120,1920,1080,i)
    return [x/960-1,1-y/540,kx*presence,wingPhase(q)]
  })
  return {start,steps}
}

export function lamps(){
  // Group nearby stations into the rolling wave seen along the shelves.
  const points=[]
  for(let i=0;i<agents;i++){
    const {x,y,z,trigger}=station(i)
    const v=screen(trigger+.14,x,y,z)
    if(v.visible)points.push([trigger,v.x,v.distance])
  }
  return points.sort(([t],[u])=>t-u)
}

export function tracks(){
  const routes=[]
  for(let i=0;i<994;i++){
    const {start,duration,from,mid,to,final}=dispatch(i)
    const steps=Array.from({length:41},(_,j)=>{
      const s=j/40,u=1-s
      const p=from.map((a,k)=>u*u*a+2*u*s*mid[k]+s*s*to[k])
      const v=screen(start+duration*s,...p)
      return [v.x,v.y,v.distance,v.visible?1:0]
    })
    const visible=steps.filter(p=>p[3])
    if(visible.length<16)continue
    const mean=visible.reduce((s,p)=>s+1/p[2],0)/steps.length
    const span=Math.hypot(visible.at(-1)[0]-visible[0][0],visible.at(-1)[1]-visible[0][1])
    routes.push({start,duration,steps,final,strength:mean*Math.min(1,span)})
  }
  // One foreground crossing at a time, leaving the rest to the room.
  const hits=[]
  for(const route of routes.sort((a,b)=>b.strength-a.strength)){
    const peak=route.start+route.duration*.5
    if(peak>26.96||hits.some(d=>Math.abs(peak-d.start-d.duration*.5)<1.39))continue
    hits.push(route)
  }
  return hits.sort((a,b)=>a.start-b.start)
}
if(process.argv.includes('--export'))console.log(JSON.stringify({wings:[wings(0),wings(1)],lamps:lamps(),tracks:tracks()}))
