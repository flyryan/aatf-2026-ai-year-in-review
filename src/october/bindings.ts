import {type Point,ease,pulse} from '../overture/paint.ts'
import {travel} from '../september/camera.ts'
import {at,rand} from '../september/stage.ts'
import {room} from './studio.ts'
import {type Mark} from './cupola.ts'
import {origins,center,answer,pace,rise} from './ribbons.ts'

// The shelf has a radius and a depth. Its fifty silk registration marks
// are in arc length and elevation, the same coordinates used by the books.
export const radius=4200,axis=524,target=488,base=600,pitch=230
export const interval=950,tiers=8,bays=3
export const release=168.2,leave=182.7,original=-2
export const sightline=(t:number)=>target-rise*ease(171.56,177.13,t)
export function hall(w:number,h:number,t:number){
  const zoom=travel(t,[[163.01,1.73],[163.62,1.95],[164.11,2.4],[164.59,2.28],[165.43,2.23],
    [166.65,1.86],[167.84,1.58],[168.2,1.61],[168.62,.99],[169.52,.661],[171.14,.484],
    [172.1,.495],[174.3,.822],[175.63,1.41],[177.38,2.6],[178.32,1.9],[179.92,1.058],
    [181,.982],[182.03,1.04],[leave,1.28],[183.75,1.87]])
  return room(w,h,axis,sightline(t),881,703,zoom,.704,.509,.626)
}
export const binding=(w:number,h:number,t:number)=>at(hall(w,h,t),axis,sightline(t))

export function orbit(w:number,h:number,t:number){
  const frame=hall(w,h,t),look=sightline(t)
  const [cx,cy]=at(frame,axis,look)
  const reaction=t>=176
  const yaw=travel(t,[[163.04,.22],[164.74,.074],[166.77,-.166],[168.24,-.063],[169.41,.056],
    [171.51,.168],[174.9,-.22],[177.31,-.052],[179.57,.138],[181.61,-.067],[leave,0]])
  const tilt=travel(t,[[163.1,.089],[164.49,.04],[166.15,.026],[168.06,-.073],[171.07,.119],
    [174.2,.178],[177.3,.073],[179.1,.139],[181.6,.032],[leave,0]])
  const focal=Math.min(w*1.28,h*1.21,Math.max(w*.78,h*.68))
  const distance=focal*frame.width/w
  const sy=Math.sin(yaw),by=Math.cos(yaw),sx=Math.sin(tilt),bx=Math.cos(tilt)
  const eyeY=look-distance*sx
  // The camera’s own place along the curve, measured like the books’.
  const eyeX=axis+radius*Math.atan2(distance*bx*sy,radius-distance*bx*by)
  // Project true 3D positions separately from points on the curve.
  function flat(x:number,y:number,z:number):Mark{
    x-=axis;y-=look
    const d=x*sy+z*by
    const depth=distance-d*bx+y*sx
    const k=focal/Math.max(1,depth)
    return {x:cx+k*(x*by-z*sy),y:cy+k*(y*bx+d*sx),depth}
  }
  function arc(x:number,y:number,z:number){
    const angle=(x-axis)/radius
    return flat(axis+(radius-z)*Math.sin(angle),y,radius-(radius-z)*Math.cos(angle))
  }
  return {w,h,frame,cx,cy,t,focal,distance,eyeX,eyeY,yaw,tilt,reaction,arc,flat}
}
export type Orbit=ReturnType<typeof orbit>
export type Volume={
  x:number,top:number,base:number,width:number,z:number,index:number,skin:number,
  serial:number,arrival:number,range:number,echo:number
}
function volumes(row:number,bay:number){
  const bottom=base+row*pitch
  const mid=axis+interval*bay
  const marks=origins.map(([x,y],index)=>({x,y,index})).filter(p=>
    bay===0&&p.y<bottom&&p.y>bottom-pitch)
  if(!row&&!bay)marks.push({x:axis,y:424,index:original})
  const seed=(row+tiers)*611+(bay+bays)*72
  const points:{x:number,y:number,index:number}[]=[]
  const left=mid-interval/2+13,right=mid+interval/2-13
  // Fill every other slot between the annotated volumes, leaving the
  // central spine exactly 34 units across for its close-up and return.
  function fill(x0:number,x1:number){
    const count=Math.round((x1-x0)/40)
    for(let i=1;i<count;i++){
      const n=seed+points.length
      points.push({x:x0+(x1-x0)*i/count+rand(n+18)*6-3,y:bottom-145-43*rand(n+23),index:-1})
    }
  }
  let last=left-19
  for(const p of marks){fill(last,p.x);points.push(p);last=p.x}
  fill(last,right+19)
  return points.map<Volume>(({x,y,index},i)=>{
    const serial=seed+i
    const dx=Math.min(x-(points[i-1]?.x??2*left-x),(points[i+1]?.x??2*right-x)-x)
    const hero=index===center||index===original
    const width=hero?34:dx-2
    const range=Math.hypot(x-axis,y-424)
    return {x,top:y,base:bottom,width,index,z:hero?0:rand(serial+214)*14-7,
      skin:Math.floor(rand(serial+109)*20),serial,arrival:release+range/548,range,echo:Math.hypot(x-axis,y-424+rise)}
  })
}
export const rows=Array.from({length:tiers*2+1},(_,j)=>{
  const row=j-tiers
  const shelf=base+row*pitch
  const sections=Array.from({length:bays*2+1},(_,i)=>volumes(row,i-bays))
  return {shelf,row,sections}
})
export const bindings=rows.flatMap(r=>r.sections.flat())
export const annotated=origins.map((_,i)=>bindings.find(v=>v.index===i)!)

// A travelling disturbance rolls through intact volumes. Its reflection
// on the return pass reaches only the part of the wall that carries silk.
export function response(v:Volume,t:number){
  const reaction=t>=176
  const dt=reaction?t-(answer+v.echo/pace):t-v.arrival
  const power=reaction?.78*(1-ease(488,921,v.echo)):1
  const recoil=dt<=0||dt>1.1?0:power*Math.sin(dt*19)*Math.exp(-dt*5.16)
  const stress=power*pulse(dt,.052,.127)
  const z=v.z-22*recoil
  const lean=Math.sign(v.x-axis)*4*recoil
  return {dt,z,lean,stress}
}
export function tab(cam:Orbit,v:Volume,wind:number){
  const {z,lean}=response(v,cam.t)
  return (x:number,y:number,u:number):Point=>{
    const p=cam.arc(x+lean*(v.base-y)/(v.base-v.top),y,z+u*(5+48*wind))
    return [p.x,p.y]
  }
}

// Coordinates of the red binding as it emerges, clears both neighbours,
// turns to face the audience and opens about its left edge.
export const thickness=34,width=133,height=176,top=424
export const pull={start:163.89,clear:164.29,face:165.1}
export function folio(t:number){
  const turn=Math.PI*.5*(1-ease(pull.clear,pull.face,t))
  const opening=Math.PI*ease(168.06,168.84,t)
  const reach=travel(t,[[pull.start,-width/2],[164.19,44],[164.31,89],[165.02,106],[166.63,83],[167.89,62],[168.24,83],[170.24,119],[172.09,187],[174,237]])
  const x0=axis+ease(168.09,168.8,t)*width/2
  const y0=top-22*ease(163.92,164.31,t)-6*Math.sin(t*2.7)*ease(165,166,t)
  const cos=Math.cos(turn),sin=Math.sin(turn)
  function page(u:number,v:number,d=0,fold=0):[number,number,number]{
    const x=(u*Math.cos(fold)-.5)*width
    const z=d+thickness/2+u*width*Math.sin(fold)
    return [x0+x*cos+z*sin,y0+v*height,reach+z*cos-x*sin]
  }
  return {turn,opening,reach,page}
}
