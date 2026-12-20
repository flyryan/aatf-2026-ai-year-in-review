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
  const k=travel(t,[[11,.96],[12.4,1],[14.07,1.078],[15.41,1.043],[16.84,1.23]])
  const x=travel(t,[[14.31,596],[15.27,573],[16.91,872]])
  const y=travel(t,[[14.47,434],[15.1,412],[15.58,237],[16.72,-714]])
  const f=room(w,h,x,y,667,539,k,.69,.51,.633)
  // The desk and its rail continue beyond the right side of frame.
  // Ease the pan over on very wide windows to keep that edge off film.
  const extra=f.left+f.width-992
  f.left-=(extra+Math.hypot(extra,17))*.5
  return f
}

export function aperture(w:number,h:number,t:number){
  const k=travel(t,[[20,1.74],[21.76,1.281],[23.5,1.069],[26.45,1],[30.5,.91],[38.9,.926],[41,1.22]])
  return room(w,h,499,369,676,635,k,.702,.502,.635)
}

// A single, asymmetric frustum leaves room for the text on either aspect.
// At the end of the crane the projected glass and the painted glass agree
// to subpixel precision. The interview can then use the usual 2D camera.
export function crane(w:number,h:number,t:number){
  const narrow=portrait(w,h)
  const frame=aperture(w,h,t)
  const [gx,gy]=at(frame,glass.x,glass.y)
  const through=ease(19.35,20.95,t)
  const align=ease(15.27,17.58,t)*(1-ease(19.047,20.32,t))
  const cx=mix(w*(narrow?.5:.704+.011*align),gx,through)
  const cy=mix(h*(narrow?.635:.512),gy,through)
  const axis=travel(t,[[11,-.452],[14.64,-.421],[16.2,-.296],[17.84,-.081],[19.23,.072],[19.9,.124],[20.95,0]])
  const r=travel(t,[[11,8.56],[14.74,8.413],[16.34,7.05],[17.96,7.435],[19.15,7.29],[19.88,4.03],[20.95,0]])
  const altitude=travel(t,[[11,.84],[14.6,.984],[16.31,1.82],[17.97,2.8],[19.2,3.45],[19.87,4.94],[20.95,5.98]])
  const pitch=travel(t,[[11,.161],[14.54,.148],[16.15,.171],[17.81,.102],[18.81,.046],[19.26,.028],[19.9,.711],[20.95,Math.PI*.5]])
  const bank=travel(t,[[14.35,0],[16.03,.084],[17.75,-.018],[18.85,0],[19.96,-.137],[20.95,0]])
  const k=Math.min(w*(narrow?.86:.515),h*(narrow?.662:.928))
  const f=mix(k*travel(t,[[11,1.137],[14.6,1.245],[16.28,.841],[17.84,.995],[19.23,1.012]]),
    w/frame.width*glass.rx*(crown-altitude)/opening,through)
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
  function unproject(x:number,y:number,depth:number):Position{
    const u=(x-cx)*depth/f,v=(y-cy)*depth/(ratio*f)
    const right=u*co+v*si,down=v*co-u*si
    const d=depth*cp+down*sp-r
    return {x:right*ca-d*sa,y:altitude+depth*sp-down*cp,z:right*sa+d*ca}
  }
  function ring(a:number,r:number,y:number){
    return project(Math.sin(a)*r,y,Math.cos(a)*r)
  }
  return {w,h,cx,cy,k,f,altitude,axis,bank,pitch,r,project,unproject,ring,through}
}
export type Camera=ReturnType<typeof crane>
export const point=(p:Mark):Point=>[p.x,p.y]
