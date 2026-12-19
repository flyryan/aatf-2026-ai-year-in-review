import {Euler,Matrix4,PerspectiveCamera,Quaternion,Vector3} from 'three'
import {ease,mix} from '../overture/paint.ts'
import {travel} from './camera.ts'

// Metres. Travel west up the Thames toward -Z. The two piers are fixed on
// the X axis, the surface at Y = 0. Zero on the clock is the month marker.
export const pierX=47,clearSpan=60,slab=12.48,deckHalfWidth=10.12
export const wing=2.38
export const firstSight=-3.1

export function chase(t:number){
  const z=travel(t,[[-3.47,654],[-2.23,617],[-1.06,553],[.21,458],[1.72,314],
    [3.11,178],[4.16,84],[4.91,25],[5.39,0],[5.86,-24],[6.61,-76],[7.96,-175],[11,-323]])
  const y=travel(t,[[-3.48,59],[-2.47,58],[-1.5,56],[0,49],[1.33,28],
    [2.45,10.3],[3.58,4.15],[4.88,3.75],[5.47,3.47],[6.16,3.73],[7.62,5.88],[10.96,13]])
  const x=travel(t,[[-3.45,28],[-2.34,27.6],[-.5,14],[.96,-7.13],[1.95,-14],
    [2.68,-11],[4.01,.11],[4.62,2.67],[5.58,.34],[6.72,-6.27],[8.6,2.8],[11,23]])
  // A continuous crane move. A little roll follows the glider, coming
  // level with the river in time to see the underside of the bascules.
  const roll=travel(t,[[-3.61,0],[-1.68,.009],[.12,-.084],[1.21,-.14],[2.45,-.083],
    [3.82,.021],[4.78,.011],[5.44,-.008],[6.59,-.038],[7.55,-.018],[9.4,0]])
  const yaw=travel(t,[[-3.61,.04],[-1.61,.038],[.24,.019],[2,-.021],[3.49,-.037],
    [4.41,-.001],[5.49,.044],[6.42,.022],[8.25,-.041],[10.69,-.018]])
  const tilt=travel(t,[[-3.43,.022],[-1.66,.018],[.04,-.051],[1.39,-.096],[2.57,-.053],
    [3.37,.058],[4.69,.076],[5.43,.019],[6.35,-.048],[7.52,-.057],[8.37,.131],[10.78,.37]])
  const rotation=new Quaternion().setFromEuler(new Euler(tilt,yaw,roll,'YXZ'))
  return {position:new Vector3(x,y,z),rotation}
}

// One rigid dart through both chapters. These offsets are in metres, not
// pixels. The path, paper folds, wake and reflection use the same vertices.
export function course(t:number){
  const p=chase(t).position
  p.x+=travel(t,[[-2.57,7.8],[-2.14,3.66],[-1.56,-.52],[-.8,-1.73],[.58,-1.98],
    [1.28,-1.58],[2.26,-.51],[3.56,.95],[4.11,1.02],[5.31,-.41],[6.51,-1.54],[7.55,.78],[8.55,8]])
  p.y+=travel(t,[[-2.57,3.33],[-1.96,1.98],[-1.54,1.54],[-1.06,.57],[-.45,-.98],[.24,-1.29],
    [1.27,-.38],[2.21,.43],[2.86,.69],[3.96,.19],[4.82,-.58],[5.93,-1.32],
    [6.56,-.82],[7.19,.52],[7.66,3.56],[8.46,19.5],[9.51,41.8]])
  p.z-=travel(t,[[-2.41,3.28],[-1.89,4.3],[-1.41,5.84],[.12,7.84],[2.25,9.38],
    [3.94,8.63],[5.3,9.7],[6.42,10.3],[7.55,11.39],[8.96,17.83]])
  return p
}

export function dart(t:number){
  const position=course(t)
  const forward=course(t+.046).sub(course(t-.046)).normalize()
  const right=new Vector3().crossVectors(forward,new Vector3(0,1,0)).normalize()
  const up=new Vector3().crossVectors(right,forward)
  const bank=travel(t,[[-2.64,.094],[-1.89,.421],[-1.17,.567],[.41,.658],[1.29,.748],
    [2.02,.589],[2.88,-.277],[3.89,-.119],[4.63,.004],[5.28,.151],[6.27,.427],[7.08,.274],[7.82,-.28],[8.5,-.76]])
  const trim=.071+.019*Math.sin(4.28*t)-.17*ease(1.36,2.75,t)*(1-ease(3.97,4.97,t))
  const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward,up,right))
  rotation.multiply(new Quaternion().setFromEuler(new Euler(bank,0,trim,'ZXY')))
  return {position,rotation}
}

export function cameraAt(cam:PerspectiveCamera,w:number,h:number,t:number){
  const {position,rotation}=chase(t)
  const phone=w/h<1.12
  const focus=Math.min(w*(phone?.997:.84),h*(phone?.791:1.255))
  const center=phone?.5:.671-.009*ease(4.5,6.7,t)
  const water=phone?mix(.639,.607,ease(5.5,7.12,t)):.532
  cam.position.copy(position)
  cam.quaternion.copy(rotation)
  cam.near=.095;cam.far=2900
  cam.aspect=w/h
  cam.fov=360*Math.atan(.5*h/focus)/Math.PI
  cam.updateProjectionMatrix()
  cam.projectionMatrix.elements[8]=1-2*center
  cam.projectionMatrix.elements[9]=2*water-1
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  return {focus,center,water}
}

// The near plane of the airship. Move past the passenger, then clear
// the brass rail. All dimensions are relative to the original cel.
export function balcony(w:number,h:number,t:number){
  const small=w/h<1.12
  const advance=ease(-3.34,-.86,t)*.067+.72*(Math.max(0,Math.min(1,(t+1.19)/2.41)))**2
  const pull=1/(1-advance)
  const base=Math.min(w*.00192,h*(small?.00121:.001449))
  const aimX=w*(small?.37:.52),aimY=h*.295
  const roll=-.047*ease(-1.62,.68,t)
  return {x:aimX+(w-584*base-aimX)*pull,y:aimY+(h-437*base-aimY)*pull,
    roll,k:base*pull}
}
