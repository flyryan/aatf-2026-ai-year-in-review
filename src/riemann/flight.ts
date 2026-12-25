import {type C,type Point,ease,mix,pulse,windowed,TAU} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {dissolve,halo,sparkle,line,track} from './light.ts'
import {type Flight,road,travel,bend,level} from './causeway.ts'
import {source} from './conduct.ts'
import {type Paper,type Vec,type Pose,delta,dot,unit,mul,plus,cross,fold,bird} from './origami.ts'

// This pass is in metres north of the window. Camera speed reaches
// 52 m/s. Bank and wingbeats don't turn the beak away from the flight.
const rail=124.02
export function skimming(id:Paper,t:number):Vec{
  if(t<rail)return source
  const side=id===0?-1:1
  const turn=(t-126.47)*1.356+.361*Math.sin((t-127.1)*2.4)
  const chase=ease(124.21,126.82,t)
  const separation=mix(7.8,3.08,chase)
  const sweep=separation*Math.cos(turn)*side+.35*Math.sin(t*2.8)
  const soar=ease(132.87,136.23,t)
  const hover=1-ease(124,126.14,t)
  const ahead=track(t,[
    [124,16],[126.35,19.44,-1.8],[127.81,14.3],[129.38,18.76],[130.27,17.98,-1.83],
    [131.71,14.39],[133.51,17.61],[134.56,14.51],[136.63,19,4.3],
    [137.75,32,16.2],[139.55,68,27],[144,226,40],[145,267,42]
  ])
  const span=travel(t)+ahead+side*2.287*Math.sin(turn+.568)
  const h=5.47+2.081*Math.sin(turn)*side+1.422*Math.sin(.96*t)+hover*12
  const low=road(span,sweep,h)
  const altitude=track(t,[
    [132,26,8],[133.17,40,11.3],[134.23,51,9.6],[135.25,63,10.4],
    [136.34,80,18.5],[137.46,102,18.4],[138.63,128,20.9],
    [140.33,154,13],[141.92,183,22.25],[144.57,228,14.3]
  ])
  const highX=track(t,[[132,-1,22],[133.56,24,5],[134.74,21,-4],[136.19,13],[137.65,18,5.2],
    [140,33,3.5],[143.11,37],[144.22,39,3]])
  const radius=track(t,[[132,3],[135.06,3.47],[136.54,4.92,1],[137.92,6.66,1.62],[139.63,12,4],
    [141,18,7.18],[144.42,39,4.42]])
  const a=track(t,[[132,7.413,1.26],[134.05,10.44,.98],[135.32,11.81,1.744],[137.24,15.44,1],
    [138.98,16.87,.66],[141.43,18.71,.72],[144,19.76,.57],[145,20.4,.68]])
  const upper:Vec=[highX+radius*side*Math.cos(a),altitude+radius*.625*side*Math.sin(a),-span]
  const blend=plus(mul(low,1-soar),mul(upper,soar))
  const launch=ease(rail,125.79,t)
  // The burst throws the two birds apart before they gain speed.
  const displacement:Vec=[side*10.75,8.4,-3.872]
  return plus(plus(mul(source,1-launch),mul(blend,launch)),mul(displacement,4*launch*(1-launch)))
}
function vector(g:Flight,q:Vec):Vec{return [dot(q,g.X),-dot(q,g.Y),dot(q,g.dir)]}
export function posture(id:Paper,t:number,g:Flight):Pose{
  const a=skimming(id,t),p=skimming(id,t-.063),b=skimming(id,t+.063)
  const heading=unit(vector(g,delta(b,p)))
  const side=unit(cross(vector(g,[0,1,0]),heading))
  const at=vector(g,delta(a,g.camera))
  const heading1=unit(delta(b,a)),heading0=unit(delta(a,p))
  const ang=dot(vector(g,delta(heading1,heading0)),side)
  const roll=-Math.atan(ang*6.73)+.139*Math.sin(2.63*t+id*3.61)+.19*Math.cos(6.3*t)
  return {at,side,heading,roll,size:2.916*ease(rail,124.58,t)}
}

export const cycle=(id:Paper,t:number)=>TAU*((t-124)*(id?1.78:1.65)+.079*Math.sin(t*3.016)+id*.162)
const flap=(id:Paper,t:number)=>.26+.58*Math.cos((t-126.73)*.79+id*.548)**2+.24*pulse(t,135.8,1.306)
const point=(g:Flight,x:Vec):Point=>[g.x+g.f*x[0]/x[2],g.y+g.f*x[1]/x[2]]

// The gliding shadow is cast onto the *inclined* deck in the direction
// of the morning sun. The balcony edge clips it as a bird banks out.
// It thins before the road passes under the lens, and whatever lies
// nearer than `close` is cut away: a point beside or behind the camera
// would land in the sky.
const close=1.1
export function clipped(points:readonly Vec[]):Vec[]{
  return points.flatMap((b,i)=>{
    const a=points[(i+points.length-1)%points.length],crossing=(a[2]<close)!==(b[2]<close)
    const k=(close-a[2])/(b[2]-a[2])
    return [...crossing?[[mix(a[0],b[0],k),mix(a[1],b[1],k),close] as Vec]:[],...b[2]<close?[]:[b]]
  })
}
function shadow(c:C,g:Flight,pose:Pose,phase:number,beat:number){
  const body=bird(pose,phase,beat)
  const north=-g.camera[2]+g.dir[2]*-pose.at[2]
  const linear=(v:Vec)=>plus(g.camera,plus(plus(mul(g.X,v[0]),mul(g.Y,-v[1])),mul(g.dir,v[2])))
  const [x,y,z]=linear(pose.at)
  const k=(y-level(-z))/.649
  if(Math.abs(x-.337*k-bend(-z-.82*k))>6.71)return
  const seen=(v:Vec)=>vector(g,delta(v,g.camera))
  const project=(v:Vec)=>{
    const [x,y,z]=linear(v)
    let m=k
    for(let i=0;i<2;i++)m=(y-level(-z-.82*m))/.649
    return seen([x-m*.337,y-.649*m+.069,z+m*.82])
  }
  const center=-z-.82*k
  const ny=level(center)
  const toEdge=Math.min(1,...[248,355,447].map(q=>ease(2.8,6.2,Math.abs(q-center-(level(q)+24-ny)*.82/.649))))
  const under=ease(4.41,6,g.world([x-.337*k,ny,-center]).z)
  if(toEdge<=0||north<195||under<=0)return
  c.save()
  c.beginPath()
  const strip=[-1,1].flatMap(side=>Array.from({length:9},(_,j)=>seen(road(center-side*(j-4),side*4.31,.052))))
  for(const q of clipped(strip))c.lineTo(...point(g,q))
  c.closePath();c.clip()
  const path=new Path2D()
  for(const {a,b,d} of body.facets){
    const facet=clipped([project(a),project(b),project(d)]).map(q=>point(g,q))
    if(facet.length<3)continue
    // One direction for all facets, so that overlaps don't cancel out.
    const [[x,y],[u,v],[q,h]]=facet
    if((u-x)*(h-y)<(v-y)*(q-x))facet.reverse()
    facet.forEach((q,i)=>i?path.lineTo(...q):path.moveTo(...q))
    path.closePath()
  }
  c.globalAlpha*=toEdge*under
  c.fillStyle='#26243469'
  c.fill(path)
  c.restore()
}

function wake(c:C,g:Flight,id:Paper,t:number){
  const wing:[Vec[],Vec[]]=[[],[]]
  const step=24
  const lifetime=track(t,[[124,.94],[126.4,.57],[128.03,.25],[133.93,.205],[136.2,.263],[138.35,.47],[143,.98]])
  for(let i=0;i<=step;i++){
    const a=t-lifetime*i/step
    if(a<=rail)break
    const pose=posture(id,a,g)
    if(pose.at[2]<4.92)break
    const k=bird(pose,cycle(id,a),flap(id,a))
    for(const n of [0,1])wing[n].push(k.wingtips[n])
  }
  c.save()
  // Let a trace of warm pigment show through in the bright sky too.
  c.globalCompositeOperation='source-over'
  const hue=id?'rose':'gold'
  const tip=id?'#ff864b':'#ffdf6f'
  const fall=c.globalAlpha*windowed(t,rail,124.78,141,144.72)
  for(const tips of wing){
    for(let i=1;i<tips.length;i++){
      const d=tips[i],weight=1-i/step
      const opacity=fall*weight**1.57*ease(4.97,9,d[2])
      const p=point(g,tips[i-1]),q=point(g,d)
      const beam=Math.min(9,g.f*.071/d[2])
      c.globalCompositeOperation='source-over'
      c.globalAlpha=opacity*.723
      line(c,p,q,beam+.79,tip)
      c.globalCompositeOperation='screen'
      c.globalAlpha=opacity*.85
      line(c,p,q,beam*.412+.55,'#ffffd9')
      c.globalAlpha*=.6
      halo(c,p[0],p[1],beam*4,beam*4,hue)
      if(i%2===0){
        const hot=rand(i*649+id*14)
        const r=beam*(.379+hot*.763)
        const u=q[0]+beam*(1-weight)*Math.sin(8.1*t+hot*79)*9
        const v=q[1]+beam*(1-weight)*Math.cos(6.28*t+hot*34)*6
        halo(c,u,v,r*4.7,r*4.7,hue)
        sparkle(c,u,v,r*2.24,.16*t)
      }
    }
  }
  c.restore()
}

export function riders(c:C,g:Flight,t:number){
  if(t<=rail)return
  const guides=([0,1] as Paper[]).map(id=>({id,pose:posture(id,t,g),flap:flap(id,t),phase:cycle(id,t)}))
  guides.sort((a,b)=>b.pose.at[2]-a.pose.at[2])
  c.save()
  c.lineJoin='round';c.lineCap='round'
  if(t>=125.8&&t<135.62)dissolve(c,windowed(t,125.8,126.57,134.17,135.62),()=>{
    for(const k of guides)shadow(c,g,k.pose,k.phase,k.flap)
  })
  for(const {id} of guides)wake(c,g,id,t)
  c.translate(g.x,g.y)
  for(const k of guides){
    fold(c,k.pose,k.phase,k.flap,k.id,g.f*.25,.31+1.23*pulse(t,124.29,.24))
  }
  c.restore()
}
