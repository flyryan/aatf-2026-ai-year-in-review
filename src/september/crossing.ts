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
    [2.45,12.4],[3.58,7.45],[4.88,6.53],[5.47,6.19],[6.16,6.38],[7.62,7.3],[10.96,13]])
  const x=travel(t,[[-3.45,28],[-2.34,27.6],[-.5,14],[.96,-7.13],[1.95,-14],
    [2.68,-11],[4.01,.11],[4.62,2.67],[5.58,.34],[6.72,-6.27],[8.6,2.8],[11,23]])
  // A continuous crane move. A little roll follows the glider, coming
  // level with the river in time to see the underside of the bascules.
  const roll=travel(t,[[-3.61,0],[-1.68,.009],[.12,-.084],[1.21,-.14],[2.45,-.083],
    [3.82,.021],[4.78,.011],[5.44,-.008],[6.59,-.038],[7.55,-.018],[9.4,0]])
  const yaw=travel(t,[[-3.61,.04],[-1.61,.038],[.24,.189],[1.61,.157],[3.49,.071],
    [4.41,.009],[5.49,-.044],[6.76,.067],[8.25,-.041],[10.69,-.018]])
  // Look down as we clear the rail. The piers and reflections travel
  // up frame while the nearby posts disappear below the lens.
  const tilt=travel(t,[[-3.43,.028],[-2.13,.021],[-1.36,-.016],[-.68,-.082],
    [.04,-.171],[1.39,-.205],[2.57,-.143],[3.65,-.088],[4.69,-.069],
    [5.43,-.116],[6.35,-.151],[7.52,-.094],[8.37,.034],[9.22,.101],[10.78,.37]])
  const rotation=new Quaternion().setFromEuler(new Euler(tilt,yaw,roll,'YXZ'))
  return {position:new Vector3(x,y,z),rotation}
}

// One rigid dart through both chapters. These offsets are in metres, not
// pixels. The path, paper folds, wake and reflection use the same vertices.
export function course(t:number){
  const p=chase(t).position
  // Dive from above the frame, down Skunky's line of sight. A path from
  // the right passes behind his head and comes out at his nose.
  // Let the camera overtake the rail, then stay above the folded sheet
  // through both turns. Passing through the wing plane hides the nose
  // behind the trailing edge even with perfect 3D velocity alignment.
  p.x+=travel(t,[[-2.57,.12],[-2.1,-.16],[-1.56,-.5],[-1.2,-.6],[-.8,-.93],[.58,-3.23],
    [1.28,-3.36],[2.26,-2.36],[3.56,-.95],[4.11,.38],[5.06,1.36],[5.8,.25],[6.81,-2.03],[7.55,-.34],[8.55,8]])
  p.y+=travel(t,[[-2.57,5.6],[-2.3,4.1],[-1.96,2.42],[-1.54,.96],[-1.06,-1.12],[-.45,-2.28],[.24,-2.96],
    [1.27,-2.78],[2.21,-2.35],[2.86,-2.06],[3.96,-1.87],[4.82,-2.13],[5.93,-2.56],
    [6.36,-2.19],[6.86,-.94],[7.12,.37],[7.31,2.31],[7.42,4.69],[7.51,8.03],[7.63,15.6],[8.14,42.4],[9.51,106]])
  // On the pull-up, trade horizontal speed for lift. The camera keeps
  // running downriver as it passes below the climbing paper.
  p.z-=travel(t,[[-2.41,3.28],[-1.89,4.3],[-1.41,5.84],[.12,7.84],[2.25,9.38],
    [3.94,8.63],[5.3,9.7],[6.42,10.3],[7.28,11.27],[7.44,10.39],[7.59,6.92],[7.74,2.46],[8.96,1.8]])
  return p
}

export function dart(t:number){
  const position=course(t)
  const step=mix(.046,.014,ease(6.33,7.11,t))
  const forward=course(t+step).sub(course(t-step)).normalize()
  const right=new Vector3().crossVectors(forward,new Vector3(0,1,0)).normalize()
  const up=new Vector3().crossVectors(right,forward)
  const bank=travel(t,[[-2.64,-.38],[-1.89,-.52],[-1.17,-.21],[.41,.244],[1.29,.375],
    [2.02,.326],[2.88,.206],[3.89,-.076],[4.63,-.326],[5.28,-.289],[6.27,.05],[7.08,.223],[7.82,.086],[8.5,-.43]])
  const trim=.134+.009*Math.sin(4.28*t)+.059*ease(.32,1.66,t)*(1-ease(4.65,5.82,t))+.066*ease(6.46,7.24,t)*(1-ease(7.41,7.76,t))
  const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward,up,right))
  rotation.multiply(new Quaternion().setFromEuler(new Euler(bank,0,trim,'ZXY')))
  return {position,rotation}
}

// The camera looks almost level from six metres up, so the dart's true
// mirror image stays below the frame for the whole flight. Lift it along
// the same vertical into the water in view. It rises to meet the dive,
// keeps pace along the river, and drops away as the dart climbs past the lens.
const across=new Vector3(1,0,0)
export function reflected(eye:Vector3,{position:p,rotation}:ReturnType<typeof dart>){
  const run=Math.hypot(p.x-eye.x,p.z-eye.z)
  const steep=Math.atan2(eye.y+p.y,run)
  const dive=Math.max(0,steep-.88),skim=Math.max(0,.88-steep)
  const climb=Math.max(0,1.8-eye.y+p.y)
  const fall=Math.min(1.4,.372+1.1*dive*dive+.3*skim+.1*climb*climb)
  // The true image is farther away and seen from much higher. Keep some of
  // both, so the wings read as a folded sheet and stay clear of the keel.
  const turn=new Quaternion().setFromAxisAngle(across,-.38*Math.max(0,steep-fall))
  return {position:new Vector3(p.x,eye.y-run*Math.tan(fall),p.z),rotation:turn.multiply(rotation),span:wing*.78}
}

// The lens passes below the dart on the pull-up. Cull the whole sheet
// before any fold can cross the focal plane and project back into view.
export function paperInView(cam:PerspectiveCamera,t:number){
  const flight=dart(t)
  const position=flight.position.clone().applyMatrix4(cam.matrixWorldInverse)
  if(-position.z<=wing*.7)return
  const orientation=cam.quaternion.clone().invert().multiply(flight.rotation)
  return {position,orientation,z:flight.position.z}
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

// The deck is close enough to see the camera climb over it before
// pitching down after the dart. Resolve distance and height separately
// around the contact point of Skunky's paws, including the camera bank.
export function balcony(w:number,h:number,t:number){
  const small=w/h<1.12
  const near=Math.min(w*.00191,h*(small?.00124:.00158))
  const approach=travel(t,[[-3.46,0],[-2.33,.026],[-1.59,.078],[-1,.17],
    [-.48,.312],[.31,.572],[1.21,.813]])
  const pull=1/(1-approach),k=near*pull
  const bank=travel(t,[[-3.38,.038],[-2.05,.028],[-1.13,.002],[.26,-.083],[1.3,-.14]])
  const rise=travel(t,[[-3.46,0],[-2.26,.004],[-1.51,.026],[-.97,.068],[-.31,.172],[.79,.255]])
  const aim=w*(small?.39:.54)
  const contactX=aim+(w-281*near-aim)*pull
  const lift=Math.min(1,near*820/h)
  const contactY=h+((pull-1)*.334+rise*pull)*lift*h-121*k
  const sin=Math.sin(bank),cos=Math.cos(bank)
  return {x:contactX-k*(294*cos-329*sin),y:contactY-k*(294*sin+329*cos),roll:bank,k}
}
