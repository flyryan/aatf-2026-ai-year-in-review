import {type Point,ease,mix} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'

// Original, anonymous flourishes. A curve list describes a single touch
// of the nib, from its initial point through each connected cubic.
type Script=[number,number,...[number,number,number,number,number,number][]]
const initials:Script[]=[
  [0,-8,[1,-17,18,-24,14,-15],[11,-8,-3,5,1,-1],[4,-7,15,2,20,-5]],
  [13,-14,[23,-24,1,-21,4,-14],[6,-10,21,-9,15,-4],[6,3,-5,0,3,-6],[7,-9,14,2,19,-3]],
  [1,-6,[5,-11,12,-26,9,-16],[5,-3,-3,8,5,-3],[11,-12,20,-21,16,-15],[12,-8,8,4,19,-5]],
  [0,-13,[9,-24,25,-16,14,-10],[-4,-1,0,-12,9,-6],[15,-3,13,1,20,-1]],
  [0,-8,[3,-16,17,-23,15,-16],[12,-10,-4,3,3,0],[11,-3,16,-13,16,-10],[17,-7,10,3,20,-4]],
  [2,-11,[12,-29,27,-11,11,-3],[-5,5,5,-9,9,-17],[7,-13,0,0,4,0],[8,1,16,-4,19,-8]],
  [1,-13,[-2,-19,16,-22,8,-9],[0,6,6,0,13,-11],[18,-21,20,-20,16,-7],[13,-1,15,-1,20,-4]],
  [16,-16,[24,-22,4,-22,2,-7],[0,4,10,-2,16,-9],[12,-2,12,3,20,-6]],
  [3,-2,[17,-24,12,-17,6,-14],[-7,-6,19,-29,15,-15],[10,-3,2,4,8,-2],[13,-5,14,-2,18,-3]]
]
const tails:Script[]=[
  [1,-6,[8,-21,3,1,7,-1],[12,-4,19,-21,17,-16],[11,-1,9,2,17,-6],[24,-13,18,1,24,-5],
    [31,-12,24,1,32,-6],[41,-14,30,0,36,-3],[40,-5,43,-5,49,-10]],
  [0,-4,[5,-13,16,-16,13,-8],[10,2,-1,1,10,-7],[16,-11,13,3,20,-6],[25,-12,20,1,26,-6],
    [32,-11,25,1,31,-5],[40,-15,33,1,39,-6],[43,-9,43,-5,49,-10]],
  [0,-8,[4,-19,14,-19,9,-7],[5,2,8,1,16,-8],[22,-14,14,1,23,-8],[29,-15,20,6,30,-4],
    [42,-17,28,-14,32,-6],[37,2,41,-12,45,-7],[42,-5,27,-4,14,2]],
  [0,-4,[5,-14,15,-18,10,-7],[7,-1,6,2,12,-3],[27,-17,26,-24,18,-11],[9,5,24,-9,23,-5],
    [22,0,26,-5,32,-8],[39,-12,25,7,24,4],[24,1,37,-7,48,-7]],
  [2,-3,[14,-16,7,-22,4,-12],[-3,9,12,-10,18,-10],[20,-10,11,0,18,-4],[30,-14,19,-1,27,-5],
    [39,-11,28,-1,37,-6],[43,-9,47,-8,44,-6],[38,-2,20,-3,8,3]],
  [0,-5,[12,-14,9,-21,5,-11],[0,3,10,-3,12,-6],[19,-17,8,-2,16,-4],[21,-5,22,-12,25,-9],
    [26,-6,20,-2,23,-3],[39,-10,36,-12,31,-5],[29,0,33,-8,48,-5]],
  [3,-12,[16,-21,2,2,7,-3],[12,-7,22,-18,15,-7],[11,1,16,-7,24,-6],[33,-5,33,-13,28,-8],
    [22,-4,22,0,37,-7],[46,-10,36,-6,40,-4],[42,-3,45,-5,47,-9]]
]
const joined:Script=[0,-8,[9,-21,23,-22,12,-10],[-2,5,1,2,12,-6],[22,-13,28,-21,23,-12],
  [20,-6,14,4,23,-5],[33,-15,23,1,33,-6],[47,-17,47,-24,38,-12],[30,1,37,-3,43,-7],
  [50,-12,39,0,48,-6],[54,-11,49,-1,54,-5],[66,-15,48,9,46,4],[44,1,61,-6,72,-6]]

function trace([x,y,...curves]:Script,left:number,base:number,sx=1,sy=1,slant=0){
  const map=(u:number,v:number):Point=>[left+sx*u-slant*v,base+sy*v]
  const points=[map(x,y)]
  for(const [a,b,c,d,e,f] of curves){
    for(let j=1;j<=14;j++){
      const t=j/14,s=1-t
      points.push(map(s*s*s*x+3*s*s*t*a+3*s*t*t*c+t*t*t*e,
        s*s*s*y+3*s*s*t*b+3*s*t*t*d+t*t*t*f))
    }
    x=e;y=f
  }
  return points
}

// Seven complete rows are already dry before the camera reaches the desk.
export const signed=Array.from({length:21},(_,i)=>{
  const x=511+i%3*92+6*rand(i+3),y=302+34*Math.floor(i/3)+5*rand(i)
  const sx=.78+.29*rand(i+1),sy=.72+.44*rand(i+6),slant=.47*rand(i+8)-.24
  const strokes=[
    trace(initials[(i+2)%initials.length],x,y,sx,sy,slant),
    trace(tails[i*3%tails.length],x+sx*24,y+6*rand(i+22)-3,sx,sy,slant)
  ]
  return {strokes,ink:['#33313a','#334157','#323d53','#2a2b33'][i%4],weight:.73+.26*rand(i+11)}
})

function stroke(start:number,end:number,points:Point[]){
  // Weight by distance but leave a little time on tightly curved segments
  // so the nib slows at a hairpin and accelerates through a long flourish.
  const time=[0]
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i],[a,b]=points[i-1]
    time.push(time[i-1]+.37+Math.hypot(x-a,y-b))
  }
  const last=time[time.length-1]
  return {start,end,points,time:time.map(t=>t/last)}
}

// Stage seconds. The first and last signatures have a space after the
// initial. The middle one runs all the way through its closing flourish.
export const strokes=[
  stroke(77.76,78.11,trace(initials[7],513,544,1,1.12)),
  stroke(78.25,78.81,trace(tails[5],539,544)),
  stroke(79.09,80.09,trace(joined,605,545)),
  stroke(80.36,80.74,trace(initials[1],694,544,1,1.1)),
  stroke(80.87,81.48,trace(tails[4],716,544,1.16,1.17))
]
export const settle=81.95

// One source of truth for the line and the pen. A seek during a lift
// shows only completed strokes, even if the tip crosses an earlier one.
export function writingAt(t:number){
  const done=strokes.filter(s=>t>=s.end).length
  const next=strokes[done]
  if(next&&t>=next.start){
    const {points,time,start,end}=next
    const v=(t-start)/(end-start),u=mix(v,ease(0,1,v),.32)
    const i=time.findIndex(f=>f>u)
    const k=(u-time[i-1])/(time[i]-time[i-1])
    const [x,y]=points[i-1],[a,b]=points[i]
    const tip:Point=[mix(x,a,k),mix(y,b,k)]
    return {done,line:[...points.slice(0,i),tip],tip,lift:0}
  }
  const prev=strokes[done-1]
  const [x,y]=prev?prev.points[prev.points.length-1]:[524,544]
  const [a,b]=next?next.points[0]:[804,554]
  const u=ease(prev?.end??77.1,next?.start??settle,t)
  const lift=!prev?20*(1-u):(next?48*(next.start-prev.end):24)*4*u*(1-u)
  const tip:Point=[mix(x,a,u),mix(y,b,u)-lift]
  return {done,line:[],tip,lift}
}
