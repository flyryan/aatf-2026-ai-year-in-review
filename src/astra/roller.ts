import {PerspectiveCamera} from 'three'
import {mix,sat,smooth,TAU} from '../stage/math.ts'
import {duration,hits,step} from './cues.ts'
import type {Pt} from './route.ts'

// Eight perforations per image. Distances are measured along the stock,
// including the length wrapped around either driven drum.
export const pitch=.5,perfs=8,teeth=10
export const stride=perfs*pitch,windowLength=stride-.116
export const axle=9*pitch,radius=teeth*pitch/TAU
export const rack=hits.film[0]
export const pull=rack-.38
const beat=step*4
export const loopLength=duration+4*beat

export function format(ratio:number){
  const tall=ratio<1
  const across=tall?ratio:1/ratio
  const picture=.5*windowLength*across
  const row=picture+.275
  const edge=row+.192
  return {picture,row,edge,tall,across}
}

// Accelerate out of the first click in one quarter note, then cross the
// centre of the gate on every successive frame line. Keep running into
// the scanner shot, even at the last frame of the insert.
export function feed(t:number,low=false,loop=false){
  if(loop&&t>=duration){
    // The screening loop gets an extra bar. Coast exactly one photogram
    // in its first two beats, then register the film in the gate.
    const u=Math.min(1,(t-duration)/(2*beat))
    return stride*(5+2*(u-u*u*u*(1-.5*u)))
  }
  const u=Math.max(0,(t-rack)/beat)
  const frames=u>=1?u-.5:u*u*u*(1-u*.5)
  return stride*(low?4.625+.075*frames:frames)
}

export function speed(t:number,low=false,loop=false){
  if(loop&&t>=duration)return stride/beat*(1-smooth(0,2*beat,t-duration))
  return stride/beat*smooth(0,beat,t-rack)*(low?.075:1)
}

export function thread(x:number,y:number):Pt{
  const sign=Math.sign(x)
  const around=Math.abs(x)-axle
  if(around<=0)return [x,y,0]
  const a=Math.min(Math.PI*.5,around/radius)
  const more=Math.max(0,around-Math.PI*.5*radius)
  return [sign*(axle+Math.sin(a)*radius),y,radius*(Math.cos(a)-1)-more]
}

export function aim(camera:PerspectiveCamera,t:number,ratio:number,low=false,loop=false){
  const {tall,picture}=format(ratio)
  // At the end of the loop the camera is perpendicular to the stock
  // again. The two other axes unwind as the desk fills the screen.
  const left=sat((loopLength-t)/(loopLength-duration+.24))
  const u=left**3*(10-15*left+6*left*left)
  const back=loop?(3.24**u-1)/2.24:1
  const p=low?.916:smooth(pull,56.83,t)*back
  const late=low?0:smooth(55.9,58.39,t)*back
  const distance=mix(6.47,11.16,p)
  const v=(tall?.5*windowLength:picture)*(1+2.07*p+.182*late)
  camera.aspect=ratio
  camera.fov=360/Math.PI*Math.atan(v/distance)
  camera.position.set(-3.76*p+1.77*late,3.61*p+.37*late,distance)
  camera.up.set(tall?-1:0,tall?0:1,0)
  camera.lookAt(.36*p-.57*late,-.21*p,-.05*p)
  camera.rotateZ(-.096*p-.064*late)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return p
}
