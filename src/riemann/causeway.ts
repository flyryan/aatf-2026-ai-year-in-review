import {type Point,mix,ease} from '../overture/paint.ts'
import {type Vec,plus,mul,cross,dot,delta,unit} from './origami.ts'
import {type View,track} from './light.ts'

// The city is built in metres, with the water at Y=0. North is -Z.
// Every arch, branch, passenger and reflection uses the same route.
export function bend(s:number){
  return track(s,[[-95,-11,.24],[-16,0],[84,0],[156,-13],[251,10],[324,-19],[392,-12,.32],[499,27],[606,9,-.19],[785,0],[894,-13],[1130,77],[1468,-52],[1714,0]])
}
export function level(s:number){
  return track(s,[[-80,27],[0,24],[84,24],[146,28],[220,24],[319,29],[377,19],[484,31,.156],[568,45],[820,21],[1057,25],[1218,33],[1400,25],[1513,27],[1716,17]])
}
export type Place=(s:number,u?:number,h?:number)=>Vec
export const road:Place=(s,u=0,h=0)=>{
  const m=bend(s+.5)-bend(s-.5)
  const dx=u/Math.sqrt(1+m*m)
  return [bend(s)+dx,level(s)+h,-s+m*dx]
}
export const pitch=4
export const tiles=20
export const primelights=[2,3,5,7,11,13,17,19]
export const lightsAt=(n:number)=>105.7+.284*(n-1)
export const beamAt=(t:number)=>pitch*(t-105.7)/.284+pitch
export function travel(t:number){
  return track(t,[[104,beamAt(104),pitch/.284],[lightsAt(tiles),tiles*pitch,pitch/.284],[113.5,91,4],
    [117.5,109,5],[122.44,140,9],[125.4,172,13],[127.27,211,33],
    [130.27,326,42],[132.93,455,53],[135.63,588,42],[139.85,726,24],[144,806,16],[145,822,16],[150,899,18]])
}
// A branching viaduct curls off the spine toward each sleeping district.
// Lay out the districts in pairs on the way north. Each approach curves
// away from the main road and enters its tower on the radius. Measure
// distance along the curve so light crosses every span at constant speed.
export const turret=11.75
export const mainHalf=4.4,sideHalf=2.25
export const parapet=mainHalf-.31,sideRail=sideHalf-.219
// Project onto the local cross-section of the curved main deck. Even
// the outside edges of each fork meet the road at the same elevation.
export function station(x:number,z:number){
  let s=-z
  for(let i=0;i<6;i++){
    const slope=bend(s+.5)-bend(s-.5)
    s=-z+(x-bend(s))*slope
  }
  const dx=x-bend(s)
  return {s,u:Math.sign(dx)*Math.hypot(dx,s+z)}
}
function district(at:number,x:number,north:number,tier:number,arrival:number){
  const side=Math.sign(x)
  const [start,height]=road(at)
  const D=Math.hypot(x-start,north-at)
  const dx=(bend(at+.5)-bend(at-.5))*D*.33
  const approach=at+D*.33
  function path(f:number):Vec{
    const u=1-f
    const X=start*u**3+3*u*f*(u*(start+dx)+f*(x-side*.28*D))+x*f**3
    const Z=-at*u**3-3*u**2*f*approach-north*f*f*(3-2*f)
    const {s,u:offset}=station(X,Z)
    const climb=ease(6.53,18.5,Math.abs(offset))*ease(.08,.75,f)
    return [X,mix(level(s),height+tier,climb),Z]
  }
  const n=224
  const pathPoints=Array.from({length:n+1},(_,j)=>path(j/n))
  const length=[0]
  for(let i=1;i<=n;i++)length.push(length[i-1]+Math.hypot(...delta(pathPoints[i],pathPoints[i-1])))
  const len=length[n]
  function point(s:number){
    let a=0,b=n
    while(b-a>1){
      const mid=(a+b)>>1
      if(length[mid]>s)b=mid
      else a=mid
    }
    const f=(s-length[a])/(length[b]-length[a]),p=pathPoints[a],q=pathPoints[b]
    return [mix(p[0],q[0],f),mix(p[1],q[1],f),mix(p[2],q[2],f)] as Vec
  }
  // At the road level the face of the lantern room meets the beam.
  const touch=len-turret*.997
  return {at,side,len,touch,arrival,point}
}
export type Avenue=ReturnType<typeof district>
export const avenues=[
  district(91,-47,120,-9,115.061),
  district(109,35,138,-5,115.91),
  district(130,-43,182,2,116.758),
  district(147,69,182,-1,117.606),
  district(165,-82,213,0,118.454),
  district(208,41,223,3,119.303)
]
export function branch({point}:Avenue):Place{
  return (s,u=0,h=0)=>{
    const p=point(s)
    if(!u)return [p[0],p[1]+h,p[2]]
    const [x,,z]=delta(point(s+.1),point(s-.1))
    const length=Math.hypot(x,z)
    const X=p[0]-u*z/length,Z=p[2]+u*x/length
    const d=Math.abs(p[0]-bend(-p[2]))
    if(d>=11)return [X,p[1]+h,Z]
    const ramp=level(station(X,Z).s)
    return [X,mix(ramp,p[1],ease(6.4,11,d))+h,Z]
  }
}

// The rail on the near side leaves the main deck first. The return
// rail meets it farther along, leaving a real walkable opening.
export const forks=avenues.map(a=>{
  const route=branch(a)
  function intersection(u:number){
    let lo=0,hi=a.touch
    for(let i=0;i<22;i++){
      const p=(lo+hi)/2,[x,,z]=route(p,u)
      if(a.side*station(x,z).u<parapet)lo=p
      else hi=p
    }
    const [x,,z]=route(hi,u)
    return {u,along:hi,main:station(x,z).s}
  }
  return {a,route,begin:intersection(a.side*sideRail),end:intersection(-a.side*sideRail)}
})

export const crossingAt=(side:number,start:number,end:number)=>
  forks.find(f=>f.a.side===side&&end>f.begin.main&&start<f.end.main)

export function flyby(t:number,v:View){
  const {w,h,portrait:p}=v
  const center=travel(t)
  // Look down the line of lit numbers, pull up and away in a single
  // crane move, and then swoop back onto the road as daylight breaks.
  const azimuth=track(t,[[104,1.012],[107,1.113,.038],[110.67,1.156,-.036],[114.7,.465,-.159],
    [119,-.211],[122,.019,.097],[124.43,.242],[126.51,.015,-.13],[128,0]])
  const altitude=track(t,[[104,19,-1.18],[106.36,13.89],[110,14.7,.66],[112.16,24.5,10.58],
    [116.26,73.2,8.57],[119.96,86.72],[123.57,70,-6.7],[125.17,46,-24.22],[126.77,13,-11.27],
    [127.98,4.51],[129.82,6.3],[131.26,4.21],[134.24,4.95,.73],[136,22,19.1],
    [138.7,88,21.4],[142,133,9.7],[144,151,8.9],[150,187,5]])
  const horizontal=track(t,[[104,15.6,-1.2],[107,12.2],[110.5,13.2,1.08],[114.01,44,10.44],[118,71.28,3.31],
    [121.56,80],[125.64,42.1,-20],[127.29,16.11,-8],[128.66,0]])
  const look=ease(111,119.91,t)*(1-ease(122.92,127.73,t))
  const target=road(center,0,0)
  const crane:Vec=plus(target,[horizontal*Math.sin(azimuth),altitude,horizontal*Math.cos(azimuth)])
  const path=road(center,3.02*Math.sin((t-127)*.92),altitude)
  const approach=ease(125,127.94,t),launch=ease(133.46,138.73,t)
  const camera:Vec=plus(mul(crane,1-approach),mul(path,approach))
  camera[0]+=launch*track(t,[[134,0],[136,9,8],[141,41,4.2],[144,52,2],[150,62,1]])
  const near:Vec=plus(target,[0,27*look,-31*look])
  const heading=road(center+30+54*launch,0,6.37+launch*119)
  const follow=unit(delta(heading,camera))
  const director=unit(plus(mul(unit(delta(near,camera)),1-ease(125.23,127.61,t)),mul(follow,ease(125.23,127.61,t))))
  const horizon=unit(delta([0,206,-1750],camera))
  const dir=unit(plus(mul(director,1-launch),mul(horizon,launch)))
  const right=unit(cross(dir,[0,1,0])),up=cross(right,dir)
  const bank=track(t,[[104,.07],[106,.013],[111.83,-.022],[115.47,.097],[119.44,-.043],[123.17,.035],
    [126.47,-.066,-.104],[128.55,-.171],[130.5,.182],[132.83,.063,-.134],[134.72,-.168],
    [136.72,-.044,.082],[139.08,.03],[143.44,-.011]])
  const X=plus(mul(right,Math.cos(bank)),mul(up,Math.sin(bank)))
  const Y=unit(cross(X,dir))
  const freedom=ease(125.4,127.54,t)
  const salute=ease(136.9,141.57,t)
  const x=w*(.5+(p?0:.154)*ease(104.88,106,t)*(1-freedom)+(p?.061:.153)*salute)
  // Beyond the standalone ending the skiff keeps climbing. Bring the
  // crown down into frame before we pass through its point of light.
  const craneUp=ease(144,149.6,t)
  const y=h*(.5+(p?.126:.046)*ease(104.88,106,t)*(1-freedom)+(p?-.061:.004)*salute+(p?.211:.164)*craneUp)
  const lens=track(t,[[104,1.13],[106.32,.998],[111,.991],[118,.874],[122,.96],[128,.745],[132,.754],[136,.886],[144,1.052,.013],[150,1.11,.018]])
  // Widen through the six landings so the outer two are still in shot
  // on a phone. Keep the prime plates and the later flight at full scale.
  const spread=ease(111.46,115.14,t)*(1-ease(122.45,126.74,t))
  const padding=p?.214:.074+.112*(1-ease(1.16,1.61,w/h))
  const f=lens*(p?Math.min(w*1.12,h*.996):Math.min(w*.827,h))*(1-padding*spread)
  const world=(point:Vec)=>{
    const offset=delta(point,camera)
    const z=dot(offset,dir)
    return {x:x+f*dot(offset,X)/z,y:y-f*dot(offset,Y)/z,z}
  }
  const pixel=(point:Vec):Point=>{const u=world(point);return [u.x,u.y]}
  return {x,y,f,camera,dir,X,Y,center,world,pixel,bank}
}
export type Flight=ReturnType<typeof flyby>
