import {type C,type Point,TAU,ease,mix,paint,tint} from '../overture/paint.ts'
import {travel} from './camera.ts'

// The humanoid's near hand, built like the painted far one: a palm, four fingers
// of three segments and a thumb. Lengths never change, only the angles of the
// joints do. In the hand, x runs to the fingertips, y from the forefinger to the
// little finger, and z out of the back of the hand. Units are those of the kitchen.
export type V=[number,number,number]
type Joints=[number,number,number]
const ink='#251d20'
export const knuckles:V[]=[[12.1,-4.75,0],[12.9,-1.6,.25],[12.4,1.6,.15],[11,4.6,-.2]]
export const segments:Joints[]=[[5.5,3.9,3.1],[6.1,4.3,3.3],[5.6,4,3.1],[4.4,3.1,2.7]]
const thick=[1.72,1.78,1.7,1.5]
const thumbRoot:V=[3.4,-4.6,-1.7],thumbBones:Joints=[5.3,4.6,3.7]

// Flexion at the knuckle and the two joints after it.
const loose:Joints[]=[[.2,.36,.22],[.28,.44,.26],[.36,.5,.3],[.45,.54,.32]]
const ready:Joints[]=[[-.06,.2,.12],[-.03,.2,.12],[0,.22,.14],[.04,.24,.16]]
const closed:Joints[]=[[.07,.24,.2],[.06,.27,.22],[.07,.27,.22],[.1,.24,.2]]
const lifted:Joints[]=[[-.3,.16,.1],[-.3,.18,.1],[-.32,.2,.12],[-.34,.22,.12]]
const fan=[-.2,-.05,.1,.27]
const thumbs:Record<'loose'|'ready'|'closed',V[]>={
  loose:[[.8,-.42,-.42],[.94,-.12,-.32],[.96,.02,-.27]],
  ready:[[.62,-.74,-.26],[.84,-.52,-.16],[.9,-.42,-.1]],
  closed:[[.5,-.52,-.69],[.8,-.12,-.59],[.94,.08,-.33]]
}
// He takes hold from the forefinger down and lets go from the little finger up.
// The forefinger and the thumb leave last, and with them the carton.
export const holdAt=(i:number)=>[169.78+.025*i,169.93+.025*i] as const
export const letGo=(i:number)=>[171.66+.085*(3-i),171.81+.085*(3-i)] as const
const relax=(i:number)=>[172.36+.055*i,172.86+.075*i] as const

const span=([a,b]:readonly [number,number],t:number)=>ease(a,b,t)
const joints=(a:Joints,b:Joints,k:number)=>a.map((v,i)=>mix(v,b[i],k)) as Joints
const unitary=([x,y,z]:V):V=>{const d=Math.hypot(x,y,z);return [x/d,y/d,z/d]}
const toward=(a:V[],b:V[],k:number)=>a.map((v,i)=>unitary(v.map((n,j)=>mix(n,b[i][j],k)) as V))
export function handPose(t:number){
  const open=ease(168.8,169.55,t)
  // After the drop the arm carries a loose hand, which swings a little behind it.
  const dt=Math.max(0,t-172.9),swing=.13*Math.sin(8.4*dt)*Math.exp(-1.7*dt)*ease(0,.1,dt)
  const fingers=knuckles.map((_,i)=>{
    const grip=span(holdAt(i),t),go=span(letGo(i),t),rest=span(relax(i),t)
    let a=joints(loose[i],ready[i],open)
    a=joints(joints(joints(a,closed[i],grip),lifted[i],go),loose[i],rest)
    const sway=swing*(1+.25*i)
    const out=fan[i]*mix(mix(.35,1,open)*(1-.8*grip)+.8*go,.3,rest)
    return {bend:[a[0]+sway,a[1]+sway,a[2]] as Joints,spread:out}
  })
  const last=ease(171.93,172.07,t)
  const thumb=toward(toward(toward(toward(thumbs.loose,thumbs.ready,open),thumbs.closed,ease(169.8,169.97,t)),
    thumbs.ready,last),thumbs.loose,ease(172.38,173,t))
  // The back of the hand faces us while it holds the carton. Then it turns up.
  const turn=travel(t,[[167.3,.5],[168.7,.62],[169.62,.1],[170.01,.03],[171.9,.03],[172.3,.12],
    [173.02,1.16],[173.5,1.1],[174.32,.52],[176,.5]])
  const droop=travel(t,[[167.3,.16],[168.8,.1],[169.6,0],[172.1,-.03],[172.35,-.1],[173.02,.44],[173.6,.36],[174.4,.16],[176,.16]])+swing
  return {fingers,thumb,turn,droop}
}

// The scene is seen a little from above.
const above=.3
export function view(wrist:Point,direction:number,turn:number,droop:number){
  const cb=Math.cos(droop),sb=Math.sin(droop),ct=Math.cos(turn),st=Math.sin(turn)
  const cr=Math.cos(direction),sr=Math.sin(direction),ca=Math.cos(above),sa=Math.sin(above)
  return ([x,y,z]:V):V=>{
    const x1=x*cb+z*sb,z1=z*cb-x*sb
    const y2=y*ct-z1*st,z2=y*st+z1*ct
    const X=x1*cr-y2*sr,Y=x1*sr+y2*cr
    return [wrist[0]+X,wrist[1]+Y*ca+z2*sa,z2*ca-Y*sa]
  }
}
const along=([x,y,z]:V,[u,v,w]:V,d:number):V=>[x+u*d,y+v*d,z+w*d]
export function bones(pose:ReturnType<typeof handPose>){
  const fingers=pose.fingers.map(({bend,spread},i)=>{
    const line=[knuckles[i]];let angle=0
    segments[i].forEach((length,j)=>{
      angle+=bend[j]
      line.push(along(line[j],[Math.cos(angle)*Math.cos(spread),Math.sin(spread),-Math.sin(angle)*Math.cos(spread)],length))
    })
    return line
  })
  const thumb=[thumbRoot]
  thumbBones.forEach((length,j)=>thumb.push(along(thumb[j],pose.thumb[j],length)))
  return {fingers,thumb}
}

type Ball=[Point,number]
// The outline around several balls, the shape a smooth shell over them would have.
function around(balls:Ball[]){
  const p:Point[]=[]
  for(const [[x,y],r] of balls)for(let i=0;i<20;i++)p.push([x+r*Math.cos(i*TAU/20),y+r*Math.sin(i*TAU/20)])
  p.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const half=(list:Point[])=>{
    const h:Point[]=[]
    for(const q of list){
      while(h.length>1){
        const a=h[h.length-2],b=h[h.length-1]
        if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break
        h.pop()
      }
      h.push(q)
    }
    return h.slice(0,-1)
  }
  const path=new Path2D()
  for(const q of [...half(p),...half(p.reverse())])path.lineTo(...q)
  path.closePath()
  return path
}
const white=['#fffaf0','#f1e8dc','#cfc9cf','#9a98b0','#6d6c85']
const flat=([x,y]:V):Point=>[x,y]
function segment(c:C,a:V,b:V,r0:number,r1:number){
  const [x,y]=a,[u,v]=b,d=Math.hypot(u-x,v-y)||1,r=Math.max(r0,r1)
  // The light comes from above, whichever way the segment lies.
  let nx=-(v-y)/d,ny=(u-x)/d
  if(ny<0){nx=-nx;ny=-ny}
  const path=around([[flat(a),r0],[flat(b),r1]])
  paint(c,path,tint(c,x-nx*r,y-ny*r,x+nx*r,y+ny*r,...white),.6,ink)
}
function digit(c:C,line:V[],r:number){
  // Dark joints sit in the gaps between the white shells.
  const between=(a:V,b:V,k:number)=>a.map((v,i)=>mix(v,b[i],k)) as V
  const order=[0,1,2].sort((i,j)=>line[i][2]+line[i+1][2]-line[j][2]-line[j+1][2])
  for(const i of order){
    const a=line[i],b=line[i+1],s=r*(1-.1*i)
    paint(c,around([[flat(a),.7*s]]),'#565869',.5,ink)
    if(i<2)paint(c,around([[flat(b),.68*s]]),'#565869',.5,ink)
    segment(c,between(a,b,.25),between(a,b,i<2?.79:.82),s,s*(i<2?.92:.8))
  }
}

const palm:[V,number][]=[[[1.6,-3.1,0],2.5],[[1.6,3,0],2.4],[[4.6,-4.3,-1.5],2.5],
  [[10.9,-4.6,0],2],[[11.8,-1.5,.2],2.1],[[11.3,1.6,.1],2],[[9.9,4.3,-.2],1.9]]
const plate:V[]=[[2.6,-2.7,2.2],[9.9,-4.1,1.9],[10.9,-1.4,2.1],[10.3,1.6,2],[8.8,3.8,1.6],[2.6,2.6,2.1]]
export function drawHand(c:C,wrist:Point,direction:number,t:number,part:'thumb'|'rest'){
  const pose=handPose(t),see=view(wrist,direction,pose.turn,pose.droop),{fingers,thumb}=bones(pose)
  if(part==='thumb'){digit(c,thumb.map(see),2.05);return}
  const body=palm.map(([v,r])=>[see(v),r] as const)
  const [top,low]=[see([6,-5,0]),see([6,5,0])]
  const back=see([6,0,1])[2]>see([6,0,0])[2]
  const drawn=fingers.map((line,i)=>({line:line.map(see),i}))
  const depth=(line:V[])=>line.reduce((n,v)=>n+v[2],0)/line.length
  const middle=body.reduce((n,[v])=>n+v[2],0)/body.length
  drawn.sort((a,b)=>depth(a.line)-depth(b.line))
  const show=(list:typeof drawn)=>{for(const {line,i} of list)digit(c,line,thick[i])}
  show(drawn.filter(f=>depth(f.line)<middle))
  const down=top[1]<low[1]?[top,low]:[low,top]
  paint(c,around(body.map(([v,r])=>[flat(v),r])),tint(c,down[0][0],down[0][1]-2.4,down[1][0],down[1][1]+2.6,...white),.8,ink)
  if(back){
    const path=new Path2D()
    for(const v of plate)path.lineTo(...flat(see(v)))
    path.closePath()
    paint(c,path,'#fffdf455',.5,'#77707f')
  }
  for(const [i,v] of knuckles.entries()){
    const [x,y]=see([v[0]-.5,v[1],v[2]+.4])
    if(back)paint(c,around([[[x,y],.95*thick[i]*.72]]),'#5c5d6e',.5,ink)
  }
  show(drawn.filter(f=>depth(f.line)>=middle))
}
