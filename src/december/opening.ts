import {type Set,type Draw,halo,dissolve,windowed,ease} from './stage.ts'
import {robot} from './robot.ts'
import {orbit} from './flight.ts'
import {papers} from './ledger.ts'
import {grids} from './board.ts'
import {qwen,edit} from './desktop.ts'
import {locks} from './locks.ts'
import {planet,waymo,light} from './night.ts'
import {at,fade} from './timing.ts'
import {type Shot,project,layer} from './projection.ts'

const shots:Shot[]=[
  ['memory',robot,0],['orbit',orbit,.116],['hearing',papers,.215],
  ['grids',grids,.19],['qwen',qwen,.18],['locks',locks,.1],['edit',edit,.16],['planet',planet,fade.planet],['waymo',waymo,fade.waymo]
]
const next=layer()
export function opening(s:Set,carry=false,drawDesk?:Draw){
  const {t,w,h,c,k,low}=s
  project(s,shots,()=>next(w,h),carry)
  if(low||t<at.astra-.79)return
  const {headX:x,headY:y}=light({...s,t:t-at.waymo})
  const tilt=ease(at.astra-.74,at.astra-.17,t)
  const gleam=windowed(t,at.astra-.78,at.astra-.27,at.astra-.24,at.astra)
  if(drawDesk&&t>at.astra-.49){
    const q=next(w,h)
    drawDesk({...s,c:q})
    // Let the new room emerge from the edge of the cone. Only the
    // matching lamp crosses the hot spot. Keep the wheel off the face.
    const r=Math.hypot(w,h),p=ease(at.astra-.49,at.astra,t)
    const band=r*.27,inner=(r+band)*(1-p)-band
    const mask=q.createRadialGradient(x,y,Math.max(0,inner),x,y,Math.max(.01,inner+band))
    mask.addColorStop(0,'rgba(0,0,0,'+Math.max(0,-inner/band)+')')
    mask.addColorStop(1,'black')
    q.save();q.globalCompositeOperation='destination-in';q.fillStyle=mask
    q.fillRect(0,0,w,h);q.restore()
    c.drawImage(q.canvas,0,0)
  }
  dissolve(c,gleam,()=>{
    const r=(163+850*tilt)*k
    halo(c,x,y,r,r,'gold')
    halo(c,x,y,r*1.22,r*.107,'white')
  })
}
