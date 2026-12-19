import {smooth as ease} from '../stage/math.ts'
import {type Ascent,project,post} from './ascent.ts'
import {travel} from './camera.ts'

type Point=[number,number,number]
const rad=Math.PI/180
const goal=125*rad,sa=Math.sin(goal),ca=Math.cos(goal)
const heightView=10*rad,st=Math.sin(heightView),ct=Math.cos(heightView)
export const bodyBasis={sa,ca,st,ct}

export function bind(x:number,u:number,v:number):Point{
  const z=(ca*x-u+198)/sa
  const y=(v-469-st*(sa*x+ca*z))/ct
  return [x,y,z]
}
export function view(angle:number){
  const a=angle*goal,b=(-2+12*ease(.004,.102,angle)+1.2*ease(.16,.51,angle)-1.2*ease(.6,.96,angle))*rad
  const sy=Math.sin(a),cy=Math.cos(a),sp=Math.sin(b),cp=Math.cos(b)
  const map=([x,y,z]:Point):Point=>{
    const d=z*cy+x*sy
    const k=1/(1-.00108*d*(1-ease(.32,1,angle)))
    const j=1-.026*(1-ease(.46,1,angle))
    return [(x*cy-z*sy)*k,(y*cp*j+d*sp)*k,d*cp-y*sp]
  }
  const center=map(bind(-95,379,513))[0]*.65
  return {map,center}
}

// The same angular tables are used by the offline sculpt and the browser.
// Their origin is the near paw resting on the rail.
export const portraitSheet={cols:12,rows:9,tile:264,span:460}
// Socket from the held drawing. The browser uses this same outline for
// the eye tracking and blinks, in the atlas artist’s 360-unit square.
export const profileEye={
  x:101,y:203,width:32,height:56,irisX:-12,irisY:10.5,
  path:'M-19 31C-35 15 -26 -27 -6 -31C14 -36 36 -17 22 21Q5 23 -19 31Z'
}
export const coatSheet={cols:12,rows:11,tile:252,span:510}

export const pawSheet={cols:12,rows:11,tile:54,span:88}

export function stance(orbit:number,other:{x:number,y:number}){
  const yaw=travel(orbit,[[0,0],[.143,.154],[.31,.386],[.52,.668],[.685,.876],[.86,1]])
  const {map}=view(yaw)
  // A fractional centre would make the fingertip image slip on the
  // forearm between samples. Only the joints move between angles.
  const steps=coatSheet.rows*coatSheet.cols-1
  const {center}=view(Math.round(yaw*steps)/steps)
  function joint(x:number,u:number,v:number){
    const [X,Y]=map(bind(x,u,v))
    return {x:X,y:Y}
  }
  const look=travel(orbit,[[0,.01],[.074,.081],[.34,.494],[.51,.746],[.675,.946],[.84,1]])
  return {orbit,yaw,look,center,other,
    far:joint(-180,440,410),farElbow:joint(-192,361,451),
    head:joint(-97,359,249),bow:joint(-113,421,355),
    hips:joint(-95,405,529),
    foot:joint(-40,337,743),heel:joint(-158,461,727),
    root:joint(-128,462,605)}
}

export type Stance=ReturnType<typeof stance>
export const profile=stance(1,{x:161,y:-11})

export function rig(p:Ascent){
  const {paw,q,a,orbit}=p
  const origin=project(p,paw.x,paw.y,paw.z)
  const k=paw.y/232
  const size=origin.k*k
  function local(point:ReturnType<typeof project>){
    return {x:(point.x-origin.x)/size,y:(point.y-origin.y)/size}
  }
  // A fixed angle only fits a single aspect ratio. Walk along the curved
  // bar until the paws are a shoulder width apart in world coordinates.
  const height=q.railHeight/q.S
  let lo=0,hi=.36
  for(let i=0;i<18;i++){
    const span=(lo+hi)*.5
    const b=post(a-span,height)
    if(Math.hypot(b.x-paw.x,b.z-paw.z)<k*182)lo=span
    else hi=span
  }
  const b=post(a-(lo+hi)*.5,height)
  const other=local(project(p,b.x,b.y,b.z))
  return {origin,size,second:b,...stance(orbit,other)}
}

export type Rig=ReturnType<typeof rig>
