import {type C,type Point,ease,mix,paint,spot,tint} from '../../overture/paint.ts'
import {alpha,cubic,edge,xy} from '../../august/stage.ts'

export function markTime(i:number){
  return i===49?68.22:63.32+1.02*Math.floor(i/10)+.082*(i%10)
}
export function square(i:number):Point{
  return [24+16.65*(i%10),-59+28*Math.floor(i/10)]
}

const graphite='#284046',red='#b23924'
const strokeTime=(i:number)=>i===49?.179:.052
const finished=markTime(49)+strokeTime(49)

// Without lifting the red pencil he circles the miss, drops to the printed score
// and circles that as well. The point lands on 68.58, as the sound does.
const missed=finished+.134,landed=68.58
export const circled=[68.61,68.99] as const
const around=(x:number,y:number,a:number,rx:number,ry:number,tilt:number):Point=>{
  const u=rx*Math.cos(a),v=ry*Math.sin(a)
  return [x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt)]
}
export function missRing(u:number):Point{
  // The line runs on from the foot of the cross out into the circle.
  const [x,y]=square(49),k=mix(.698,1,ease(0,.13,u))
  return around(x,y,2.171+6.6*u,9.65*k,13.4*k,.16)
}
export function scoreRing(u:number):Point{
  return around(99,106,-.62+6.62*u,73+3*u,22+2*u,-.034)
}
function circle(c:C,ring:(u:number)=>Point,u:number,width:number){
  const path=new Path2D()
  for(let i=0;i<=72;i++)path.lineTo(...ring(u*i/72))
  paint(c,path,null,width,red)
}

// The pencils and their lines use the same sample, including the little lift
// between strokes of the final cross. The order is illustrative.
export function point(i:number,u:number):Point{
  const [x,y]=square(i)
  if(i===49){
    if(u<.43)return xy([x-5,y-7],[x+5,y+7],u/.43)
    if(u<.57)return xy([x+5,y+7],[x+5,y-7],(u-.43)/.14)
    return xy([x+5,y-7],[x-5,y+7],(u-.57)/.43)
  }
  return u<.35?xy([x-5,y-1],[x-2,y+6],u/.35):xy([x-2,y+6],[x+5.5,y-7],(u-.35)/.65)
}
export function marks(c:C,t:number){
  c.save();c.lineCap='round'
  for(let i=0;i<50;i++){
    const u=ease(markTime(i),markTime(i)+strokeTime(i),t)
    if(u<=0)break
    if(i===49){
      edge(c,point(i,0),point(i,Math.min(u,.43)),2.95,red)
      if(u>.57)edge(c,point(i,.57),point(i,u),2.95,red)
      if(t>finished)circle(c,missRing,ease(finished,missed,t),1.46)
      if(t>circled[0])circle(c,scoreRing,ease(...circled,t),2.07)
    }else{
      edge(c,point(i,0),point(i,Math.min(u,.35)),2.66,graphite)
      if(u>.35)edge(c,point(i,.35),point(i,u),2.89,graphite)
    }
  }
  c.restore()
}

// The graphite pencil makes the 49 checks and then leaves the page upward.
const last=markTime(48)+strokeTime(48),away=[last,68.96] as const
export function graphiteTip(t:number):Point{
  if(t<markTime(0)){
    return cubic([207,-261],[110,-234],[14,-138],point(0,0),ease(62.43,markTime(0),t))
  }
  for(let i=0;i<49;i++){
    const start=markTime(i),end=start+strokeTime(i)
    if(t<end)return point(i,ease(start,end,t))
    if(i<48&&t<markTime(i+1)){
      const u=ease(end,markTime(i+1),t)
      const q=xy(point(i,1),point(i+1,0),u)
      return [q[0],q[1]-(i%10===9?24:3.6)*Math.sin(Math.PI*u)]
    }
  }
  return cubic(point(48,1),[167,18],[192,-150],[226,-296],ease(...away,t))
}
// The red one comes in from the right while the last checks are made. It waits
// lying nearly flat, so that the other has the room above to itself.
const comes=[67.14,68.02] as const,dips=[67.98,markTime(49)] as const,waits:Point=[188,39],laid=69.42
export function redTip(t:number):Point{
  if(t<markTime(49)){
    const [x,y]=cubic([356,-8],[272,22],[206,32],waits,ease(...comes,t)),[a,b]=point(49,0),u=ease(...dips,t)
    return [x+(a-waits[0])*u,y+(b-waits[1])*u]
  }
  if(t<=finished)return point(49,ease(markTime(49),finished,t))
  if(t<missed)return missRing(ease(finished,missed,t))
  if(t<circled[0]){
    const u=ease(missed,landed,t),[x,y]=xy(missRing(1),scoreRing(0),u)
    return [x,y-5*Math.sin(Math.PI*u)]
  }
  if(t<circled[1])return scoreRing(ease(...circled,t))
  return cubic(scoreRing(1),[182,107],[194,121],[197,139],ease(circled[1],laid,t))
}

// Where a pencil is, how it leans, how high above the paper, and how much of it is there.
export interface Pose{at:Point,angle:number,high:number,seen:number}
export function graphitePose(t:number):Pose{
  const at=graphiteTip(t),off=ease(...away,t)
  return {at,angle:.537-.00226*at[0]+.031*Math.sin(7.48*t),high:90*off,
    seen:ease(62.41,62.72,t)*(1-ease(68.76,away[1],t))}
}
export function redPose(t:number):Pose{
  const [x,y]=redTip(t),lift=ease(69.53,70.63,t)
  // With the page to itself it stands up into the hand, and at the end it is laid
  // down along the outer edge of the page.
  const writes=mix(1.24,.86-.0021*x,ease(68.3,68.88,t))
  return {at:[x+297*lift,y-197*lift],angle:mix(writes,-.025,ease(circled[1],laid+.04,t))+.46*lift,
    high:30*(1-ease(...dips,t))+70*lift,
    seen:ease(comes[0],comes[0]+.22,t)*(1-ease(70.18,70.63,t))}
}

type Lacquer=readonly [body:readonly string[],rim:string,face:string,light:string,shade:string,lead:string]
const yellow:Lacquer=[['#b25218','#ffd858','#e78221','#8b371b'],'#6c3418','#f9b521','#ffe271','#b4561e','#232633']
const scarlet:Lacquer=[['#7e1a16','#f0604a','#bd2a20','#5f1113'],'#4d1012','#d63b2c','#ff9a82','#8c1a17','#a82a1b']
function pencil(c:C,[body,rim,face,light,shade,lead]:Lacquer){
  const wood=tint(c,-9,0,8,0,'#ab5a29','#ffe3a2','#f0b14e','#b46229')
  const lacquer=tint(c,-8,0,8,0,...body)
  const metal=tint(c,-10,0,10,0,'#5d412c','#ffea8b','#df9958','#f7eabb','#855733')
  paint(c,'M0 0L-8 -26L-8 -159L8 -159V-26Z',wood,1.29,'#46261a')
  paint(c,'M0 0L-2.4 -8Q0 -10 2.4 -8Z',lead)
  paint(c,'M-8 -26Q-5 -32 -3 -26Q0 -31 3 -26Q6 -32 8 -26V-159H-8Z',lacquer,.81,rim)
  paint(c,'M-3 -26Q0 -31 3 -26V-158H-3Z',face)
  edge(c,[-3,-29],[-3,-149],1.2,light)
  edge(c,[4,-30],[4,-149],1.3,shade)
  paint(c,'M-8 -159V-170Q-8 -174 -4 -174H4Q8 -174 8 -170V-159Z',
    tint(c,-8,0,8,0,'#942c16','#ffa984','#ae3923'),1.21,'#602616')
  paint(c,'M-9 -148Q0 -146 9 -148V-162Q0 -160 -9 -162Z',metal,1.31,'#603719')
  for(let i=0;i<3;i++)paint(c,`M-8 ${-151-3.47*i}q8 1.42 16 0`,null,.89,'#96592b')
}
function shadow(c:C){
  spot(c,1,1,7,2.7,'#3b281b90','#38211800')
  paint(c,'M0 1L-3 -22L18 -169L33 -168L10 -22Z',
    tint(c,0,0,25,-170,'#482e217d','#32152e0e'))
}
const held=(c:C,{at:[x,y],angle,seen}:Pose,draw:()=>void)=>alpha(c,seen,()=>{
  c.translate(x,y);c.rotate(angle);c.scale(.96,.9);draw()
})
export function pencilPass(c:C,t:number){
  const both=[[graphitePose(t),yellow],[redPose(t),scarlet]] as const
  // A pencil in the air has its shadow further off, and paler.
  for(const [p] of both)held(c,{...p,at:[p.at[0]+.5*p.high,p.at[1]+.36*p.high],seen:p.seen*Math.exp(-p.high/38)},()=>shadow(c))
  for(const [p,lacquer] of both)held(c,p,()=>pencil(c,lacquer))
}
