import * as T from 'three'
import {bays,ceiling,floorHeight,levels,radius} from '../../september/camera.ts'
import {ascent,shaft,throat,type Ascent} from '../../september/ascent.ts'
import {flume,mouth,passageCamera} from '../../september/passage.ts'
import {align} from '../../september/library.ts'
import type {Lens} from './blend.ts'
import {TAU,mix,smooth} from '../../stage/math.ts'
import {Strokes,type P3} from './lines.ts'

// Everything stands in the library's own metres. The pool at the bottom of the
// library is the pool in front of Skunky: his room hangs under the shaft, head
// down, and the camera that falls through the one comes up in the other.
export const unit=throat*mouth
export const surface=-shaft*mouth
// Turn his room so that the last curve of the path leaves to the right.
export const under=new T.Matrix4().makeTranslation(0,surface,0)
  .multiply(new T.Matrix4().makeRotationX(Math.PI)).multiply(new T.Matrix4().makeRotationY(.35))
  .multiply(new T.Matrix4().makeScale(unit,unit,unit))

export function* libraryPlan(){
  const s=new Strokes(),n=100
  for(let i=0;i<=levels;i++){
    const y=i*floorHeight,o=.36+.5*i/levels
    s.ring(20.912,y+.023,{weight:2.1,ink:.62,order:o,span:.1},n)
    s.ring(21.26,y-.33,{weight:1,ink:.1,order:o,span:.1},n)
    if(i>0&&i<levels){
      s.ring(20.94,y+.899,{weight:1.4,ink:.4,order:o,span:.1},n)
      s.ring(20.958,y+.346,{weight:.7,ink:0,order:o,span:.1},n)
    }
    if(i<levels)for(let j=1;j<5;j++)s.ring(radius,y+floorHeight*(.02+.184*j),{weight:.62,ink:0,order:o,span:.1},n)
  }
  yield
  for(let k=0;k<bays;k++){
    const a=k*TAU/bays,x=Math.sin(a),z=Math.cos(a)
    const side:P3[]=[]
    for(let j=0;j<=levels;j++)side.push([x*21.925,j*floorHeight,z*21.925])
    s.line(side,{weight:k%5?.9:1.5,ink:k%5?.05:.35,order:.34,span:.54})
    for(let i=1;i<levels;i++)for(let m=0;m<3;m++){
      const b=a+m*TAU/bays/3,y=i*floorHeight
      s.line([[20.951*Math.sin(b),y,20.951*Math.cos(b)],[20.951*Math.sin(b),y+.88,20.951*Math.cos(b)]],
        {weight:.7,ink:.2,order:.36+.5*i/levels})
    }
  }
  yield
  // The skylight.
  for(let k=0;k<32;k++){
    const a=k*TAU/32
    s.line(Array.from({length:11},(_,j):P3=>{
      const b=1.5*(1-j/10)
      return [Math.sin(a)*radius*Math.cos(b),ceiling+12*Math.sin(b),Math.cos(a)*radius*Math.cos(b)]
    }).reverse(),{weight:.9,ink:.1,order:.86,span:.13})
  }
  for(let j=1;j<=6;j++){
    const a=1.412*j/6
    s.ring(radius*Math.cos(a),ceiling+12*Math.sin(a),{weight:1.1,ink:.3,order:.86+.11*(1-j/6),span:.03},n)
  }
  // The pool in its floor, and the shaft of water below it.
  for(const [r,w,ink] of [[mouth,2.4,.9],[15.66,1.2,.4],[16.02,1.2,.4],[18.4,.8,0]] as const)s.ring(r,.05,{weight:w,ink,order:.30,span:.05},128)
  for(let k=0;k<32;k++){
    const a=(k+.5)*TAU/32
    s.line([[Math.sin(a)*16.02,.05,Math.cos(a)*16.02],[Math.sin(a)*20.9,.05,Math.cos(a)*20.9]],{weight:.7,ink:0,order:.31,span:.05})
  }
  for(let i=1;i<=26;i++){
    const f=flume(i/26)
    s.ring(f.r*mouth,f.y*mouth,{weight:.9,ink:.12,order:.30*(1-i/26),span:.02},72)
  }
  for(let k=0;k<14;k++)s.line(Array.from({length:81},(_,i):P3=>{
    const v=i/80,f=flume(v),a=TAU*k/14+5.6*v+1.1*v*v
    return [f.r*mouth*Math.cos(a),f.y*mouth,f.r*mouth*Math.sin(a)]
  }).reverse(),{weight:1.1,ink:.25,order:.001,span:.30})
  return s
}

const eye=new T.PerspectiveCamera(),tmp=new T.PerspectiveCamera()
const at=new T.Vector3(),q=new T.Quaternion()
// The film's own camera at any second of its flight, in one space.
export function shot(w:number,h:number,t:number,c=new T.PerspectiveCamera()){
  if(t<29){align(c,t,w,h);c.updateMatrixWorld();return c}
  const p=ascent(w,h,t)
  passageCamera(eye,t,w,h)
  roomCamera(tmp,p)
  c.fov=tmp.fov;c.near=.05;c.far=190
  c.setViewOffset(w,h,w/2-p.u,h/2-p.v,w,h)
  c.position.copy(eye.position).multiplyScalar(mouth);c.quaternion.copy(eye.quaternion)
  const k=smooth(30.05,30.62,t)
  tmp.matrixWorld.premultiply(under)
  tmp.matrixWorld.decompose(at,q,new T.Vector3())
  c.position.lerp(at,k);c.quaternion.slerp(q,k)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  return c
}
export function* pathPlan(w:number,h:number,plan:readonly Lens[]){
  const s=new Strokes(),points:P3[]=[],n=300,from=23.6,c=new T.PerspectiveCamera()
  for(let i=0;i<=n;i++){
    if(i%75===74)yield
    points.push(shot(w,h,mix(from,30.62,i/n),c).position.toArray())
  }
  s.line(points,{weight:4.2,ink:2,order:.0001,span:1})
  return {library:s,room:planPath(plan)}
}
// The path as it was planned: the keys of the camera in the file from 2:32 AM.
export function planPath(plan:readonly Lens[]){
  const s=new Strokes()
  s.line(plan.filter(l=>l.at[1]>-1.9).map((l):P3=>at.set(...l.at).applyMatrix4(under).toArray()),{weight:4.2,ink:2,order:.0001,span:1})
  return s
}

// A camera drawn as one draws it in a plan: the lens is a point, the picture a
// frame in front of it. A matrix puts it where a real camera is and looks.
export function frame(weight=2.2){
  const s=new Strokes()
  const c:P3[]=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
  s.line([...c,c[0]],{weight:weight*1.5,ink:1.3})
  for(const p of c)s.line([[0,0,0],p],{weight:weight*.62,ink:1.8})
  s.line([[-.34,1.09,1],[0,1.42,1],[.34,1.09,1],[-.34,1.09,1]],{weight:weight*.8,ink:1.8})
  return s
}
const corner=(c:T.PerspectiveCamera,x:number,y:number,d:number)=>{
  const v=new T.Vector3(x,y,.5).applyMatrix4(c.projectionMatrixInverse)
  return v.multiplyScalar(-d/v.z).applyMatrix4(c.matrixWorld)
}
// Columns: half the picture to the right, half of it up, from the lens to its middle.
export function framed(c:T.PerspectiveCamera,d:number,out=new T.Matrix4(),box=[-1,-1,1,1]){
  const a=corner(c,box[0],box[1],d),b=corner(c,box[2],box[1],d),e=corner(c,box[0],box[3],d)
  const R=b.clone().sub(a).multiplyScalar(.5),U=e.clone().sub(a).multiplyScalar(.5),p=new T.Vector3().setFromMatrixPosition(c.matrixWorld)
  const m=a.add(R).add(U)
  return out.makeBasis(R,U,m.sub(p)).setPosition(p)
}
export function lensFrame(l:Lens,d:number,out=new T.Matrix4()){
  const A=new T.Vector3(...l.ahead),U=new T.Vector3(...l.up),R=A.clone().cross(U),p=new T.Vector3(...l.at)
  const k=d/l.f*.5,wide=16/9
  const m=A.clone().multiplyScalar(d).addScaledVector(R,l.x*d/l.f).addScaledVector(U,l.y*d/l.f)
  return out.makeBasis(R.multiplyScalar(k*wide),U.multiplyScalar(k),m).setPosition(p).premultiply(under)
}

// The film's camera above the water, for a room drawn in three dimensions.
export function roomCamera(c:T.PerspectiveCamera,p:Ascent){
  c.position.set(p.x,p.y,p.z)
  c.up.set(-p.sy*p.sp,p.cp,p.cy*p.sp)
  c.lookAt(p.x+p.sy*p.cp,p.y+p.sp,p.z-p.cy*p.cp)
  c.near=.004;c.far=24
  c.fov=2*Math.atan(p.h/(2*p.f))*180/Math.PI
  c.setViewOffset(p.w,p.h,p.w/2-p.u,p.h/2-p.v,p.w,p.h)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  return c
}
