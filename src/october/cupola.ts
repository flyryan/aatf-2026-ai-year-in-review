import {type Point,ease,mix,TAU} from '../overture/paint.ts'
import {at,portrait} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {room} from './studio.ts'

// Metres. The worktable overlooks the circular stacks, beneath a brass
// skylight. The camera leaves the balcony and looks up through that glass.
export const bays=32,radius=11.4,level=3.85,eaves=9.35
export const crown=12.4,opening=5.68
export const glass={x:500,y:371,rx:345.7,ry:335.2}
export const step=TAU/bays
export type Position={x:number,y:number,z:number}
export type Mark={x:number,y:number,depth:number}

export function deskCamera(w:number,h:number,t:number){
  const k=travel(t,[[18.6,1.176],[20.65,1.05],[23.84,1.082],[25.19,1.011],[27.7,.977]])
  const x=travel(t,[[19,585],[23.4,598],[25.32,574],[27.59,881]])
  const y=travel(t,[[18.6,452],[22.75,435],[24.84,427],[25.31,405],[26.08,174],[27.74,-863]])
  const f=room(w,h,x,y,667,539,k,.69,.51,.633)
  const extra=f.left+f.width-992
  f.left-=(extra+Math.hypot(extra,17))*.5
  return f
}

export function aperture(w:number,h:number,t:number){
  const k=travel(t,[[74,.972],[78,1.025],[82,1.19],[86,1.044],[90,1],[95.24,.921],[99.8,1.251]])
  return room(w,h,499,369,676,635,k,.702,.502,.635)
}

// Both the breaking wave and the type use the full proscenium. Slide
// the optical centre back over the desk for the clock. On the second
// look up, the painted glass and the live 3D roof share a single rim.
export const fullStage=(t:number)=>ease(25.85,27.66,t)*(1-ease(43.94,46.73,t))
export const midline=3.59
// On October 7 the camera dives past the dial to one desk in the gallery,
// backs away over the whole rotunda and then follows the pages up again.
// The first three say how far each part of the move has got.
export const visit={axis:step,r:10.93}
function detour(t:number){
  if(t<63.05||t>72.9)return
  return {
    near:travel(t,[[63.05,0],[64.62,1],[65.95,.984],[67.1,.74],[68.15,.37],[69.05,.2],[70.8,.31],[72.6,0]]),
    aim:travel(t,[[63.05,0],[64.15,1],[70.7,1],[72.7,0]]),
    rise:travel(t,[[63.05,0],[64.62,1],[70.7,1],[72.9,0]]),
    altitude:travel(t,[[64.62,4.12],[65.95,4.17],[67.1,4.9],[68.6,6.15],[70.9,6]]),
    lens:travel(t,[[63.05,1],[64.62,1.8],[65.95,1.76],[67.3,1.12],[68.6,1]]),
    top:travel(t,[[63.75,2.55],[64.62,2.7],[66.2,2.68],[68.8,3.3]])
  }
}
export function crane(w:number,h:number,t:number){
  const narrow=portrait(w,h)
  const frame=aperture(w,h,t)
  const [gx,gy]=at(frame,glass.x,glass.y)
  const through=ease(74.41,77.96,t),full=fullStage(t)
  const cx=mix(w*mix(narrow?.5:.704,.5,full),gx,through)
  const cy=mix(h*mix(narrow?.635:.511,.492,full),gy,through)
  let axis=travel(t,[[18,-.51],[24.2,-.461],[26.95,-.313],[30.7,-.599],[34.9,-.36],
    [37.21,.141],[39.12,.036],[42.8,-.035],[46.44,-.193],[50.4,.271],[53,.119],
    [58.36,-.033],[63.67,.021],[69.71,.255],[73.55,.563],[77.9,.81]])
  let r=travel(t,[[18,8.65],[24.28,8.462],[27.71,6.12],[30.67,.75],[31.3,1.07],
    [33.48,7.58],[34.91,8.67],[36.48,7.547],[37.56,6.89],[39,7.76],[43.68,7.39],
    [45.11,5.48],[48.71,6.45],[53.4,5.15],[59,5.3],[64.4,4.94],[68.66,6.75],
    [72.13,7.03],[75.49,1.36],[77.95,0]])
  let altitude=travel(t,[[19,.84],[24.46,.934],[27.25,1.69],[30.62,2.65],[31.52,2.22],
    [34.48,.42],[35.74,.8],[37.88,2.95],[40,3.35],[43.2,3.87],[45.18,4.03],[48.2,3.3],
    [54.06,3.432],[61.8,3.65],[67,3.22],[70.82,2.95],[73.41,3.8],[77.98,5.71]])
  const lift=travel(t,[[18,.147],[24.42,.155],[26.38,.307],[28.28,.844],[30.68,1.493],
    [31.2,1.407],[33.39,.502],[34.82,.347],[36.78,.211],[38.28,.066]])
  let pitch=mix(mix(lift,Math.atan2(midline-altitude,r),ease(36.6,38.87,t)),
    Math.atan2(crown-altitude,r),ease(71.8,76.27,t))
  let bank=travel(t,[[24.78,0],[28.71,.111],[30.92,-.178],[33.04,.174],[35.76,-.119],
    [36.96,-.067],[39,.013],[42.8,-.009],[45.88,-.097],[49.2,.021],[54.4,.014],
    [62.5,-.019],[65.81,.081],[69.2,-.018],[71.41,0],[74.25,-.22],[77.8,0]])
  const k=Math.min(w*mix(narrow?.86:.515,.895,full),h*mix(narrow?.662:.928,1.09,full))
  let f=mix(k*travel(t,[[19,1.137],[24.5,1.245],[27.25,.831],[30.8,.807],[34.41,.738],
    [36.23,.789],[39.06,.985],[43.31,1.003],[46,.939],[63.6,1.015],[66.89,.981],[72,1.12],[75.43,.882]]),
    w/frame.width*glass.rx*(crown-altitude)/opening,through)
  const trip=detour(t)
  if(trip){
    axis=mix(axis,visit.axis,trip.rise)
    r=mix(r,-9.72,trip.near)
    altitude=mix(altitude,trip.altitude,trip.rise)
    pitch=mix(pitch,Math.atan2(trip.top-altitude,r+visit.r),trip.aim)
    bank*=1-.9*trip.rise
    f*=trip.lens
  }
  const ca=Math.cos(axis),sa=Math.sin(axis)
  const cp=Math.cos(pitch),sp=Math.sin(pitch)
  const co=Math.cos(bank),si=Math.sin(bank)
  const ratio=1-through*(1-glass.ry/glass.rx)
  function project(x:number,y:number,z:number):Mark{
    const right=x*ca+z*sa
    const d=r-x*sa+z*ca
    const dy=y-altitude
    const down=d*sp-dy*cp
    const depth=d*cp+dy*sp
    const u=f/Math.max(.25,depth)
    return {x:cx+(right*co-down*si)*u,y:cy+(right*si+down*co)*u*ratio,depth}
  }
  // The same without the depth. The pages ask for thousands of corners a picture.
  function place(x:number,y:number,z:number):Point{
    const right=x*ca+z*sa
    const d=r-x*sa+z*ca
    const dy=y-altitude
    const down=d*sp-dy*cp
    const u=f/Math.max(.25,d*cp+dy*sp)
    return [cx+(right*co-down*si)*u,cy+(right*si+down*co)*u*ratio]
  }
  function unproject(x:number,y:number,depth:number):Position{
    const u=(x-cx)*depth/f,v=(y-cy)*depth/(ratio*f)
    const right=u*co+v*si,down=v*co-u*si
    const d=depth*cp+down*sp-r
    return {x:right*ca-d*sa,y:altitude+depth*sp-down*cp,z:right*sa+d*ca}
  }
  function ring(a:number,r:number,y:number){
    return project(Math.sin(a)*r,y,Math.cos(a)*r)
  }
  return {w,h,cx,cy,k,f,altitude,axis,bank,pitch,r,project,place,unproject,ring,through}
}
export type Camera=ReturnType<typeof crane>
export const point=(p:Mark):Point=>[p.x,p.y]
