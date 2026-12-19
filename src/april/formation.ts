import {TAU,ease,mix} from '../overture/paint.ts'
import {mod,rand,sat} from '../stage/math.ts'

// Camera-space blocking. Positive distance is away from the lens. Start
// January's hundred on a continuous circuit, with the same tangent and
// roll rate on the two sides of its seam.
type Knot=[time:number,x:number,y:number,distance:number,bank:number]
const circuit:Knot[]=[
  [-.59,.487,.489,2.96,.82],
  [0,.426,.546,2.32,.78],
  [.92,.214,.586,1.55,.52],
  [1.59,.112,.711,1.13,.71],
  [2.17,.203,.837,.86,1.13],
  [3.07,.426,.818,.71,.621],
  [4.11,.674,.601,1.08,.54],
  [5.04,.859,.454,1.56,.88],
  [5.69,.911,.336,2.03,1.46],
  [6.32,.838,.268,2.67,1.09],
  [7.15,.68,.278,3.15,.81],
  [7.92,.548,.354,3.32,.52],
  [8.61,.487,.489,2.96,.82],
  [9.2,.426,.546,2.32,.78],
  [10.12,.214,.586,1.55,.52],
]

// Each new stream crosses the original at a different altitude, then
// arcs into the city and joins the bank above the clouds.
const west:Knot[]=[
  [-.14,-.123,.703,1.19,.53],
  [0,-.019,.722,1.09,.71],
  [.231,.159,.753,.94,.95],
  [.505,.371,.681,1.03,1.14],
  [.855,.621,.496,1.35,.43],
  [1.18,.823,.492,1.58,.83],
  [1.50,.917,.652,1.43,1.61],
  [1.831,.842,.795,1.21,1.19],
  [2.25,.644,.824,1.43,.76],
  [2.74,.409,.716,1.84,.42],
  [3.22,.225,.665,1.95,.88],
  [3.58,.119,.801,1.58,1.6],
  [3.96,.273,.882,1.11,1.21],
  [4.41,.527,.699,.97,.84],
  [4.95,.734,.447,1.21,.61],
  [5.34,.782,.246,2.14,.98],
  [5.74,.626,.185,2.97,1.52],
  [6.14,.51,.286,3.12,.69],
  [6.57,.467,.412,2.73,.58],
  [6.99,.465,.582,2.35,.45],
]
const east:Knot[]=[
  [-.16,1.147,.448,2.14,1.34],
  [0,1.017,.356,1.92,1.18],
  [.246,.849,.311,1.61,.87],
  [.536,.655,.347,1.27,.56],
  [.861,.479,.527,1.02,.69],
  [1.12,.312,.696,.96,1.08],
  [1.314,.174,.813,1.16,1.32],
  [1.558,.089,.68,1.43,1.82],
  [1.91,.242,.555,1.78,1.26],
  [2.302,.491,.55,1.62,.84],
  [2.667,.626,.347,1.37,.69],
  [3.009,.761,.228,1.63,1.44],
  [3.34,.927,.366,1.977,1.78],
  [3.672,.861,.572,1.64,.99],
  [4.11,.664,.686,1.11,.48],
  [4.48,.462,.841,1.04,.88],
  [4.92,.212,.794,1.26,1.59],
  [5.27,.128,.617,1.48,1.21],
]

// Keep the red dart close on the first climb. It rolls over in the sun,
// dives underneath the crossing streams and passes the eye at 7.48 s.
const red:Knot[]=[
  [-.89,.323,.731,1.31,1.42],
  [0,.466,.74,1.04,.91],
  [.75,.584,.682,.941,.71],
  [1.59,.696,.533,.938,.722],
  [2.36,.777,.441,1.074,.52],
  [3.24,.868,.324,1.52,1.09],
  [3.83,.817,.228,1.95,1.63],
  [4.46,.677,.253,2.04,1.24],
  [5.15,.536,.458,1.79,.71],
  [5.84,.331,.654,1.56,.53],
  [6.29,.199,.735,1.25,.91],
  [6.641,.233,.797,1.085,1.36],
  [7.04,.394,.749,.889,.88],
  [7.301,.526,.69,.624,.598],
  [7.413,.635,.678,.433,.433],
  [7.48,.806,.634,.295,.477],
  [7.58,1.43,.553,.208,.986],
  [7.72,2.96,.372,.196,1.312],
  [8.12,7.22,-.148,.196,1.14],
  [9.25,19.25,-1.617,.196,1.14],
]

// Let each new stream gather speed, then slow down for the carry into
// the next hundred. In the middle one plane arrives every 1/60 second.
export const first=2.4,interval=108/60
const schedule=Array.from({length:201},(_,n)=>{
  const step=n%100
  const extra=step===0?0:step===1?3:step===99?5:4
  return first+Math.floor(n/100)*interval+(step+extra)/60
})
export const launchAt=(n:number)=>schedule[n]
export function flightTime(t:number,low=false){
  if(low)return t<first?1.59:t<first+interval?first+interval:first+interval*2+.16
  // Keep the two incoming streams flying at cruising speed through the
  // last pass. Leave room for the tangent samples at the end of the track.
  const after=Math.max(0,t-7.7)
  return t-.14*(after-.26*(1-Math.exp(-after/.26)))
}

// Both the lettering and the launch schedule follow the same two waves.
// Fractional arrivals keep the number moving smoothly between launches.
export function arrivals(t:number,low=false){
  const age=flightTime(t,low)
  if(age<=first)return 0
  const n=schedule.findLastIndex(when=>when<=age)
  return n===200?n:n+(age-schedule[n])/(schedule[n+1]-schedule[n])
}
export function flightCount(t:number,low=false){
  return 100+Math.floor(arrivals(t,low)+1e-8)
}

type Member={
  id:number,group:number,birth:number,route:Knot[],speed:number,offset:number,
  spread:number,phase:number,span:number,gold:boolean,trim:number
}

// Offset the whole track along its normal at each control station. Wings
// on the outside of a bank have further to fly, so the rows fan out in a
// bend and come back together afterwards.
function offsetTrack(path:Knot[],side:number):Knot[]{
  return path.map(([t,x,y,d,bank],j)=>{
    const i=path===circuit&&j===0?path.length-3:path===circuit&&j===path.length-1?2:j
    const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
    const turn=Math.atan2((b[2]-a[2])*.5625,b[1]-a[1])
    const width=path===circuit?.04+.047*sat(1.66-d*.75):.100-.037*ease(1.52,2.5,d)
    const dx=path!==circuit&&j<=1?0:-Math.sin(turn)*width*.551*side
    const yOffset=Math.cos(turn)*width*side
    if(path===east&&t>1&&t<2)return [t,x+dx*.662,y+yOffset*.43,d,bank]
    if(path===west&&t>3&&t<4)return [t,x+dx*.816,y+yOffset*.537,d,bank]
    return [t,x+dx,y+yOffset,d,bank]
  })
}
const ranks=(path:Knot[],count:number)=>Array.from({length:count},(_,i)=>offsetTrack(path,i*2/(count-1)-1))
const routes=[ranks(circuit,3),ranks(west,5),ranks(east,5)]

const members:Member[]=Array.from({length:300},(_,id)=>{
  const group=Math.floor(id/100)
  const rank=id%100
  const lane=group?(rank*3)%5:(rank*2)%3
  const route=id===0?red:routes[group][lane]
  const p=17.451*id
  // Interleave the wing rows so that adjacent launches do not occupy the
  // same sightline. A little variation in trim keeps them from locking.
  return {
    id,group,route,birth:group?launchAt(id-99):0,
    speed:group?.994+.007*(rand(p+7)-.5)+.008*(lane-2):1,
    offset:9.2*(id-1+.24*rand(p+8))/99,
    spread:rand(p+1)-.5,
    phase:rand(p+5)*TAU,trim:rand(p+9)-.5,
    span:id===0?.225:(group?.026:.0395)*(.85+rand(p+2)*.309),
    gold:group===1?rand(p+4)<.82:group===2?rand(p+4)<.073:rand(p+4)<.34
  }
})

export type View={w:number,h:number,scale:number,mobile:boolean,focal:number}
export function flightView(w:number,h:number):View{
  const mobile=w/h<1.12
  const scale=mobile?Math.min(w*1.48,h*1.17):Math.min(w,h*1.88)
  return {w,h,mobile,scale,focal:Math.max(w*1.26,h*.96)}
}

export type Location={x:number,y:number,z:number,bank:number}
export type Plane=Location&{
  id:number,group:number,span:number,gold:boolean,fold:number,angle:number,pitch:number
}

function path(out:Location,knots:Knot[],t:number){
  let i=1
  while(i<knots.length-1&&t>knots[i][0])i++
  const a=knots[Math.max(i-2,0)],b=knots[i-1],d=knots[i],e=knots[Math.min(i+1,knots.length-1)]
  const dt=d[0]-b[0],u=sat((t-b[0])/dt),u2=u*u
  const k=u2*(3-2*u)
  const l=u*(1-u)*(1-u)*dt/(d[0]-a[0]),r=u2*(u-1)*dt/(e[0]-b[0])
  function coord(j:number){return mix(b[j],d[j],k)+l*(d[j]-a[j])+r*(e[j]-b[j])}
  out.x=coord(1);out.y=coord(2);out.z=coord(3);out.bank=coord(4)
}

function location(out:Location,v:View,m:Member,t:number){
  const {w,h,mobile}=v
  const age=t-m.birth,lead=m.id===0
  const clock=lead?t:m.group?age*m.speed:mod(t+m.offset,9.2)
  path(out,m.route,clock)
  if(lead){
    if(mobile)out.x=.5+(out.x-.5)*mix(.731,1,ease(6.66,7.49,t))
    out.bank+=.068*Math.sin(4.51*t)
  }else{
    const wave=m.group
    const spread=ease(0,.23,age)
    const open=wave?spread:1
    const r=m.phase
    const near=sat(1.31-out.z*.36)
    const arc=(.62+.38*near)
    const air=Math.sin(t*2.6+out.x*5+out.y*4+r)
    out.x+=open*(m.spread*.016+.006*air+.009*Math.sin(t*1.2+out.y*4))*arc
    // Bring the nose through the edge on the launch count. At very
    // different aspect ratios this needs a fraction of a wingspan of trim.
    if(wave&&open<1)out.x+=(1-open)*(wave===1?.019-.012*v.scale/w:-.017+.006*v.scale/w)
    out.y+=arc*(m.spread*.019+.007*Math.sin(3*t+r)+.007*air+.015*Math.cos(t*1.32+out.x*5))
    out.z*=1+.162*m.trim+.037*Math.sin(t*2.1+r)
    out.bank+=.49*m.trim+.166*air+.096*Math.sin(t*4.93+r)
  }
  if(mobile){
    out.y=.236+.734*out.y-.049*(1-ease(2.27,3.81,t))
    if(lead)out.y+=.043*ease(.89,1.1,w/h)*ease(7.11,7.6,t)
  }else{
    // The left-hand cloud bank sits behind the overlaid date and caption.
    // Raise its flight floor gently without clipping the wing tips.
    const floor=.588-.462*ease(.386,.667,out.x)
    const d=out.y-floor
    out.y=floor+.5*(d+Math.sqrt(d*d+.0028))
  }
  out.x*=w;out.y*=h
}

const [a,b,d,e]=Array.from({length:4},():Location=>({x:0,y:0,z:0,bank:0}))
function bearing(from:Location,to:Location,reference:number){
  if(from.x===to.x&&from.y===to.y)return reference
  const value=Math.atan2(to.y-from.y,to.x-from.x)
  return value+TAU*Math.round((reference-value)/TAU)
}
function distance(a:Location,b:Location){
  const x=a.x-b.x,y=a.y-b.y
  return Math.sqrt(x*x+y*y)
}

export function planeAt(v:View,id:number,t:number):Plane{
  const m=members[id]
  const p:Plane={id,group:m.group,span:0,x:0,y:0,z:0,angle:0,pitch:0,
    bank:0,gold:m.gold,fold:m.group?ease(.035,.352,t-m.birth):1}
  location(p,v,m,t)
  // Blend bearings across the turn. Near a tight apex the foreshortened
  // tangent can almost vanish, even though the craft is travelling fast.
  const dt=id===0?.112-.076*ease(6.82,7.35,t):.115
  location(a,v,m,t-2*dt);location(b,v,m,t-dt)
  location(d,v,m,t+dt);location(e,v,m,t+2*dt)
  const ab=bearing(a,b,bearing(b,p,0)),bc=bearing(b,p,ab)
  const cd=bearing(p,d,bc),de=bearing(d,e,cd)
  p.angle=.188*(ab+de)+.312*(bc+cd)
  const len=distance(b,p)+distance(p,d)+.31*(distance(a,b)+distance(d,e))
  const approach=(d.z-b.z+.31*(b.z-a.z+e.z-d.z))*v.focal/(p.z*Math.max(1e-6,len))
  p.pitch=id===0?.609*(1-ease(2.45,4.19,t))+.745*Math.atan(approach*.16):
    (m.group?.327:.482)+.612*Math.atan(approach*.38)
  p.span=v.scale*m.span/p.z
  return p
}

export function formation(v:View,t:number,low=false){
  const time=flightTime(t,low)
  return Array.from({length:flightCount(t,low)},(_,id)=>planeAt(v,id,time))
}
