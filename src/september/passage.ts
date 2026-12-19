import {Matrix4,PerspectiveCamera} from 'three'
import {mix,smooth} from '../stage/math.ts'
import {libraryCamera,travel} from './camera.ts'
import type {Chamber} from './chamber.ts'

export const mouth=15.22
export const start=24.18,clear=33.36
export function depth(t:number){
  return smooth(start,28.74,t)*(1-smooth(30.78,clear,t))
}

// A flared lip, a narrowing neck and a closing end. The axial coordinate
// is measured downward in pool radii. There is no disk inside this mesh.
export function flume(s:number){
  const v=Math.min(s,1)
  return {r:(.109+.891*(1-v)**2.19)*(1-smooth(1,1.34,s)),y:-1.83*s**3.39}
}

// Continue the library camera down the axis. Its eye crosses the waterline,
// drifts around the deepest point of the move, then clears the nearer lip.
// In the exit shot solve for the lens shift that gives the projected rim
// the *exact* ellipse of the gallery. For obliqueness e the near side
// is 1/(1-e) times as large as the center and occludes the deeper water.
export function passageCamera(eye:PerspectiveCamera,t:number,w:number,h:number,q:Chamber){
  const cam=libraryCamera(t,w/h)
  const join=smooth(29,29.32,t)
  const lift=travel(t,[[30.01,0],[30.23,.115],[30.43,.536],[30.65,.892],[30.79,1]])
  const d0=cam.position[1]/mouth
  const dive=travel(t,[[29,.29],[29.24,.094],[29.5,-.437],[29.75,-.775],
    [29.91,-.634],[30.14,-.057],[30.32,.461],[30.58,.965],[30.81,1.64]])
  const distance=mix(d0,dive,join)
  const e=travel(t,[[30,.82],[30.55,.718],[30.78,.617],[31.23,.446],[31.83,.35],[32.5,.18],[clear,.001]])
  const sine=mix(36/278,q.waterY/q.waterX,smooth(30.5,30.79,t))*Math.sqrt(1-e*e)
  const elevation=mix(Math.PI/2,Math.asin(sine),lift)
  const sa=Math.sin(elevation),ca=Math.cos(elevation)
  const far=Math.sqrt(1-sine*sine)/e
  const d=mix(distance,far,smooth(30.24,30.79,t))
  const baseLens=h*.5/Math.tan(cam.fov*Math.PI/360)
  const zoom=travel(t,[[30.01,baseLens/h],[30.35,1.114],[30.51,1.425],[30.64,1.951],[30.78,3.05],[30.96,3.86]])
  const focal=mix(h*zoom,q.waterX*Math.sqrt(1-e*e)*far,smooth(30.7,30.94,t))
  const sway=smooth(29,29.58,t)*(1-smooth(30.12,30.57,t))
  const dx=.053*sway*Math.sin((t-29.16)*4.21)
  const dz=.042*sway*Math.cos((t-29.16)*4.21)
  const turn=q.turn-.396*smooth(29,30.2,t)*(1-smooth(30.2,32.4,t))
  const c=Math.cos(turn),s=Math.sin(turn)
  // Keep the far rim registered to the floor while the front lip still
  // travels through the frame. The two sides meet the rail at different speeds.
  const back=q.Y-Math.min(q.waterY,.152*q.waterX)
  const center=mix(h*.5,back+focal*sa/Math.max(.1,d+ca),smooth(30.24,30.48,t))
  eye.position.set(c*dx-s*(dz+d*ca),d*sa,s*dx+c*(dz+d*ca))
  eye.up.set(s*sa,ca,-c*sa)
  eye.lookAt(eye.position.x+s*ca,eye.position.y-sa,eye.position.z-c*ca)
  eye.near=Math.max(.003,d*.005)
  eye.far=Math.max(20,d+10)
  eye.fov=360/Math.PI*Math.atan(h*.5/focal)
  eye.setViewOffset(w,h,w*.5-q.X,h*.5-center,w,h)
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  return eye
}

export function matrix(eye:PerspectiveCamera){
  return new Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
}
