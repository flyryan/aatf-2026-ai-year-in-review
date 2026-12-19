import {Matrix4,PerspectiveCamera} from 'three'
import {mix,smooth} from '../stage/math.ts'
import {libraryCamera} from './camera.ts'
import {ascent,shaft,surfaceTime,throat} from './ascent.ts'

export const mouth=15.22
export const start=24.18,open=29.42,through=29.95,clear=surfaceTime+.095
export function depth(t:number){return smooth(start,28.74,t)}

// s=0 is the library floor. s=1 is the open surface of the observatory pool.
// A short, luminous tail beyond it hides the room during the descent.
// That tail leaves the draw range before the lens gets to the threshold.
export function flume(s:number){
  const v=Math.min(s,1)
  return {r:(throat+.891*(1-v)**2.19)*(1-smooth(1,1.34,s)),y:-shaft*s**3.39}
}

// The local frame turns with the spiral. Pitch and framing are shared
// with the camera on the water side of the observatory railing.
export function passageCamera(eye:PerspectiveCamera,t:number,w:number,h:number){
  const cam=libraryCamera(t,w/h)
  const p=ascent(w,h,t)
  const height=mix(cam.position[1]/mouth,-shaft-throat*p.y,smooth(29,29.32,t))
  const turn=-cam.orbit-cam.roll-.46*smooth(29,31.24,t)
  const c=Math.cos(turn),s=Math.sin(turn)
  const side=smooth(29,29.55,t)
  const dx=.049*side*Math.sin((t-29.16)*4.21)
  const dz=.038*side*Math.cos((t-29.16)*4.21)
  // Follow the slight lateral bend of the water. The tunnel keeps
  // rotating while its opening remains in front of the lens.
  const end=3.7+t*.81,follow=smooth(29.38,30.36,t)
  const x=mix(c*dx-s*dz,.037*Math.cos(end),follow)
  const z=mix(s*dx+c*dz,.037*Math.sin(end),follow)
  eye.position.set(x,height,z)
  eye.up.set(s*p.sp,-p.cp,-c*p.sp)
  eye.lookAt(x-s*p.cp,height-p.sp,z+c*p.cp)
  eye.near=.001
  eye.far=12
  eye.fov=2*Math.atan(h/(2*p.f))*180/Math.PI
  eye.setViewOffset(w,h,w/2-p.u,h/2-p.v,w,h)
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  return eye
}

export function matrix(eye:PerspectiveCamera){
  return new Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
}
