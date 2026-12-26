import {PerspectiveCamera,Vector3} from 'three'
import {mix} from '../stage/math.ts'
import type {Pose} from './room.ts'
import {down,type Head} from './bust.ts'
import {bump,ramp,sat,snap} from './clock.ts'
import {lots,top} from './town.ts'
import {ground} from './land.ts'
import {view} from './shots.ts'

// Line 6, "A tree too big for anyone to climb". Skunky watches it grow. His
// eyes are on its tip, wherever that is in the picture at the moment, and his
// head comes after them. When the tree is as tall as it gets, on "climb", his
// mouth falls open, and that is the drawing the shot had from the start.
//
// The tree has a clock of its own in the room, where it can be folded away. The
// film's is the poem's, so there `tree` is always the beat itself. Without a tree
// he looks at the place it stood on, with his head low.

const eye=new PerspectiveCamera(),tip=new Vector3()
// How far above his eyes the tip is in the picture, in degrees: where it was
// over the last little while, through the camera of now.
function rise(b:number,aspect:number,lags:readonly number[],[x,y]:readonly number[],tree=b){
  const {view:v,frame}=view(b,aspect),[px,pz]=lots.tree
  eye.fov=v.fov;eye.aspect=aspect;eye.near=.1;eye.far=300
  eye.position.copy(v.eye);eye.up.set(Math.sin(v.roll),Math.cos(v.roll),0);eye.lookAt(v.at);eye.updateMatrixWorld();eye.updateProjectionMatrix()
  let sum=0
  for(const lag of lags){
    tip.set(px,ground(px,pz)+top(tree-lag),pz).project(eye)
    sum+=Math.atan2(y-frame.y+tip.y*.5*frame.width/aspect,Math.max(40,x-frame.x-tip.x*.5*frame.width))
  }
  return sum/lags.length*180/Math.PI
}
const quick=[.05,.15,.25,.35],slow=[.3,.45,.6,.75,.9,1.05]
// His eyes on the grid, cheeks in his paws and later at the edge of the desk.
const leaning=[762,262],upright=[732,167]

// He looks past the hill first, cheeks in his paws. Only this shot has the
// opening's own Skunky, whose eyes go wherever they are told.
export function watch(b:number,aspect:number,pose:Pose,tree=b){
  const e=rise(b,aspect,quick,leaning,tree),h=rise(b,aspect,slow,leaning,tree)
  const g=pose.gaze
  g.look=-.62;g.down=Math.min(.92,Math.max(-.62,-e/38))
  g.wide=Math.max(g.wide,.3+.5*ramp(48,49.2,tree));g.blink=0
  pose.turn+=.0011*Math.max(-30,Math.min(26,h));pose.y-=.1*Math.max(-20,Math.min(26,h))
}

// Half way between the low head and the level one the two have the same outline.
const half=down/2
const opens=53.72,rests=54.95
// Whether his head is still a piece of its own.
export const loose=(tree:number)=>tree<rests
const once=(find:(aspect:number)=>number)=>{
  const known=new Map<number,number>()
  return (aspect:number)=>{
    let v=known.get(aspect)
    if(v===undefined)known.set(aspect,v=find(aspect))
    return v
  }
}
// How far up he looks in the end. In an upright picture that is steeper.
const tallest=once(aspect=>rise(54.6,aspect,quick,upright))
function nod(b:number,aspect:number,tree=b){
  // Up with the tip, a short dip, and into the look of awe.
  if(tree>=opens)return -1.6*(1-snap(opens,opens+1.25,tree,.5))
  const h=rise(b,aspect,slow,upright,tree),k=sat((h+38)/(tallest(aspect)+32))
  return mix(-down*(1-k*k*(3-2*k)),-1.6,ramp(53,opens,tree))
}
// The beat at which he is half way up, for one shape of picture.
export const swap=once(aspect=>{
  let a=50,z=53
  for(let i=0;i<24;i++){const m=(a+z)/2;if(nod(m,aspect)<-half)a=m;else z=m}
  return z
})
export function follow(b:number,aspect:number,pose:Pose,still:boolean,tree=b):Head{
  const along=tree===b,turn=nod(b,aspect,tree),drag=still||!along?0:turn-nod(Math.max(49.75,b-.4),aspect)
  if(tree>=opens){
    pose.y-=4*bump(opens+.35,.4,tree)
    return {who:'awe',turn,look:[0,0],lids:0,drag}
  }
  const at=along?swap(aspect):52.4,who=(along?b<at:turn<-half)?'low':'level',e=rise(b,aspect,quick,upright,tree)
  // Where that head itself is facing, and what is left for his eyes to do.
  const facing=who==='low'?-10+(turn+down):4+turn,s=(e-facing)/22,up=Math.max(-1,Math.min(1,s/(1+.4*Math.abs(s))))
  // He blinks once, as one drawing takes over from the other.
  const lids=still?0:Math.min(sat((b-at+.3)/.18),1-sat((b-at-.16)/.2))
  return {who,turn,look:[-.35-.3*Math.abs(up),up],lids,drag}
}
