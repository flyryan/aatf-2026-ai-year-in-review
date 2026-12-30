import {source} from '../overture/plates.ts'
import {type C,type Point,ease,mix,windowed,within} from '../overture/paint.ts'
import {mod} from '../stage/math.ts'
import {cues,stitchAt} from './timing.ts'
import type {JuneArt} from './art.ts'

// The two hands of the worker, as the camera on her forehead sees them. The
// paintings are turned until the knuckles lie level (tools/june-hands.mjs prints
// these numbers), so an arm bends in two rows: at the knuckles and at the wrist.
// `size` is one pixel in the units of the sewing machine.
export type Side='left'|'right'
export const arms={
  left:{size:.4887,turn:-7.3,tip:[1350.3,40.8],knuckles:228,wrist:486,width:1416,height:1287},
  right:{size:.3651,turn:-25.9,tip:[47.8,27.3],knuckles:320,wrist:655,width:926,height:1789}
} as const
export const sides:Side[]=['left','right']
const stitch=12.4,ride=6,cycle=8

// Where the index finger rests, in the cloth's own directions: across from the
// seam and along it from the needle, towards the worker. The left hand lies on
// the wide side of the seam, the right hand on the narrow strip at the raw edge.
// A hand rides the cloth for six stitches, then takes a new grip during two while
// the other one guides. No finger is ever in line with the needle.
const grips={left:{across:-72,along:20,starts:4},right:{across:37,along:110,starts:0}}
export function gripAt(side:Side,t:number){
  const {across,along,starts}=grips[side],{i,phase,run}=stitchAt(t)
  const n=i+phase,k=mod(n-starts,cycle),begun=n-k
  // Her first hold is behind the front edge of the cloth.
  const first=begun<0?34:0,far=along+first-ride*stitch
  const lift=k>ride?(k-ride)/(cycle-ride):0
  const hold=lift?mix(far,along,ease(.17,.84,lift)):along+first-(run-begun)*stitch
  // After the last stitch the left hand strokes the cloth flat towards her.
  const smooth=side==='left'?ease(75.83,76.22,t):0
  return {across:across-9*smooth,along:hold+27*smooth,lift,smooth}
}
// The cloth goes forward in steps. An arm is too heavy for that: the fingers go
// with the cloth and the wrist follows evenly.
function lag(t:number){
  let even=0
  for(let i=0;i<8;i++)even+=stitchAt(t+cues.period*((i+.5)/8-.5)).run/8
  return (stitchAt(t).run-even)*stitch
}

type Cloth={x:number,y:number}
const onCloth=(s:Cloth,u:number,v:number):Point=>[s.x+u+.93*v,s.y-.208*u+.544*v]
// Where the seam ends when the machine lets the cloth go.
const sewn={x:228,y:625}
const rest=(side:Side)=>onCloth({x:300,y:603},grips[side].across,grips[side].along-ride*stitch/2)

// How far the fingertip, the knuckles, the wrist and the elbow are from the
// painted pose, over the table (`ground`) and with the lift of the hand. The heel
// leaves the cloth first and the fingertips last. They hang a little while they
// are in the air, touch down again, and the heel settles after them.
export function poseAt(side:Side,t:number,s:Cloth,shape=1){
  const grip=gripAt(side,t),{lift:p}=grip
  // The left hand pulls the finished piece out. The right one lets go of it and
  // goes back to her lap.
  const leave=side==='right'?ease(77.34,78.6,t):0
  const held=leave?mix(1,0,ease(77.34,77.7,t)):1
  const [x,y]=onCloth(leave?sewn:s,grip.across,grip.along),[a,b]=rest(side)
  const dx=x-a+150*leave,dy=y-b+360*leave
  const up=(from:number,full:number,down:number,flat:number)=>Math.max(windowed(p,from,full,down,flat),1-held)
  const heel=21*up(0,.31,.6,1),middle=23*up(.07,.38,.6,.95),tip=11*up(.21,.45,.59,.85)
  const back=lag(t)*(p?1-windowed(p,0,.21,.79,1):1),curl=8*up(.18,.45,.6,.86)
  // An upright picture sees far down her sleeves, and the narrowest phones farther still. The
  // right one is painted with a corner at its end, so on most phones it has to go some of that way.
  const far=ease(side==='right'?.48:.45,.41,shape),reach=side==='right'?[100+80*far,140+150*far]:[-24-45*far,36+110*far]
  const press=2.4*grip.smooth*(1-ease(76.22,76.5,t))
  const r=arms[side].turn*Math.PI/180
  // From the fingertip towards the knuckles.
  const inward:Point=[-Math.sin(r),Math.cos(r)]
  const ground:Point[]=[
    [dx+curl*inward[0],dy+curl*inward[1]],
    [dx+.42*back*.93,dy+.42*back*.544],
    [dx+back*.93,dy+back*.544+press],
    // Her elbow stays where it is more than her hand does.
    [.56*(dx+back*.93)+reach[0],.56*(dy+back*.544)+reach[1]]]
  return {ground,lift:[tip,middle,heel,.3*heel],x:a,y:b}
}
export type Pose=ReturnType<typeof poseAt>

// The place of a painted point. Between two rows the shift changes evenly, so the
// three pieces of an arm always meet along the row they share.
function shifts(side:Side,pose:Pose,shade:number):[number,number,Point,Point][]{
  const {tip,knuckles,wrist,height}=arms[side],{ground,lift}=pose
  const at=ground.map(([x,y],i):Point=>shade?
    // Light from the ceiling, a little from the left and from behind the machine. A
    // higher hand throws its shadow farther towards her.
    [x+shade*(2+.3*lift[i]),y+shade*(5.2+.74*lift[i])]:[x,y-lift[i]])
  const u=knuckles/(knuckles-tip[1])
  const end:Point=[mix(at[1][0],at[0][0],u),mix(at[1][1],at[0][1],u)]
  return [[wrist,height,at[2],at[3]],[knuckles,wrist,at[1],at[2]],[0,knuckles,end,at[1]]]
}
export function place(side:Side,pose:Pose,X:number,Y:number):Point{
  const {tip,size,turn}=arms[side],r=turn*Math.PI/180,cos=size*Math.cos(r),sin=size*Math.sin(r)
  const [from,to,a,b]=shifts(side,pose,0).find(([from])=>Y>=from)!,u=(Y-from)/(to-from)
  const x=X-tip[0],y=Y-tip[1]
  return [pose.x+x*cos-y*sin+mix(a[0],b[0],u),pose.y+x*sin+y*cos+mix(a[1],b[1],u)]
}

// The shadow is a small soft silhouette, 5.6 times smaller, with 16 px around it.
const less=5.6,margin=16*less
function arm(c:C,im:HTMLImageElement,side:Side,pose:Pose,shade=0){
  const {tip,size,turn,width,height}=arms[side],r=turn*Math.PI/180,cos=size*Math.cos(r),sin=size*Math.sin(r)
  const m=shade?margin:0,k=shade?1/less:im.height/height,pic=source(im)
  for(const [from,to,a,b] of shifts(side,pose,shade)){
    // Two rows of overlap hide the cut between two pieces. Safari is quick with
    // whole rows only.
    const n=to-from,top=from?from-2:-m,bottom=to===height?height+m:to
    c.save()
    c.transform(cos,sin,-sin+(b[0]-a[0])/n,cos+(b[1]-a[1])/n,
      pose.x-tip[0]*cos+tip[1]*sin+a[0]-from*(b[0]-a[0])/n,pose.y-tip[0]*sin-tip[1]*cos+a[1]-from*(b[1]-a[1])/n)
    within(c,pic,0,(top+m)*k,(width+2*m)*k,(bottom-top)*k,-m,top,width+2*m,bottom-top)
    c.restore()
  }
}
export function hands(c:C,t:number,s:Cloth,a:JuneArt,shape:number){
  for(const side of sides){
    const pose=poseAt(side,t,s,shape),high=pose.lift[1]/23
    // The dark line under the hand goes as soon as it leaves the cloth. The wide
    // shadow stays, moves away and pales.
    for(const [far,dark] of [[2.1,.3-.08*high],[.62,.34*(1-.8*high)]]){
      c.save();c.globalAlpha*=dark
      arm(c,a[`hand-${side}-shade`],side,pose,far);c.restore()
    }
    arm(c,a[`hand-${side}`],side,pose)
  }
}
