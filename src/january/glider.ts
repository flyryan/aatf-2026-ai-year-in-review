import {Matrix4,Quaternion,Vector3} from 'three'
import {type C,type Point,ease,paint,tint,spot} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

// Camera faces down -Z. Distances are relative to the notebook. The wing
// roots, tail, tips and keel all have their own depth and projected scale.
const focal=814,ox=508,oy=247
const lens=(p:Vector3):Point=>[ox-p.x*focal/p.z,oy+p.y*focal/p.z]
export type Knot=[seconds:number,x:number,y:number,distance:number]
export function lift(x:number,y:number,d:number){
  return new Vector3((x-ox)*d/focal,(oy-y)*d/focal,-d)
}
const up=new Vector3(0,1,0)
const localForward=new Vector3(1,0,0)
const worldY=new Vector3(0,1,0)

function spline(nodes:Knot[],time:number){
  let i=1
  while(i+1<nodes.length&&time>nodes[i][0])i++
  const a=nodes[Math.max(0,i-2)],b=nodes[i-1],d=nodes[i],e=nodes[Math.min(nodes.length-1,i+1)]
  const dt=d[0]-b[0],u=sat((time-b[0])/dt),u2=u*u,u3=u2*u
  const val=(j:number)=>(2*u3-3*u2+1)*b[j]+(u3-2*u2+u)*dt*(d[j]-a[j])/(d[0]-a[0])
    +(-2*u3+3*u2)*d[j]+(u3-u2)*dt*(e[j]-b[j])/(e[0]-b[0])
  return lift(val(1),val(2),val(3))
}

const step=1/54
const axis=new Matrix4()
export type Pose={position:Vector3,orientation:Quaternion,span:number,red:boolean,alpha:number,id:number}
export class Glider {
  private frames:{p:Vector3,q:Quaternion}[]=[]
  readonly start:number
  readonly end:number
  readonly id:number
  private span:number
  private land:boolean
  constructor(id:number,keys:Knot[],span:number,land=false){
    this.id=id
    this.span=span
    this.land=land
    this.start=keys[0][0];this.end=keys.at(-1)![0]
    const n=Math.ceil((this.end-this.start)/step)
    const at=(t:number)=>spline(keys,t)
    let bank=0,prior:Vector3|undefined
    const right=new Vector3(),arc=new Quaternion()
    const raw:Quaternion[]=[]
    const temp=new Quaternion()
    const trim=new Quaternion()
    // Follow the velocity through space. Bank into horizontal acceleration,
    // with a finite roll response, so the keel never flips over a corner.
    for(let i=0;i<=n;i++){
      const t=this.start+i*step
      const p=at(t),a=at(t-.155),b=at(t+.155)
      const forward=b.clone().sub(a).normalize()
      const level=new Vector3().crossVectors(forward,up)
      const horizontal=level.length()
      level.normalize()
      // Parallel-transport the old wing line through steep climbs. A fresh
      // forward × up basis would turn 180 degrees on a near-vertical path.
      if(prior){
        right.applyQuaternion(arc.setFromUnitVectors(prior,forward))
        const roll=Math.atan2(forward.dot(new Vector3().crossVectors(right,level)),right.dot(level))
        right.applyAxisAngle(forward,Math.max(-.046,Math.min(.046,roll*.115*horizontal)))
      }else right.copy(level)
      prior=forward
      const normal=new Vector3().crossVectors(right,forward).normalize()
      const acceleration=b.sub(p).add(a.sub(p)).multiplyScalar(1/(.155*.155))
      const ground=land?ease(this.end-.36,this.end,t):0
      const turn=(1-ground)*Math.atan2(acceleration.dot(right),1410)
      const wake=.052*Math.sin(t*4.2+id*.28)*(1-ground)
      bank+=Math.max(-.076,Math.min(.076,(turn+wake-bank)*.169))
      axis.makeBasis(forward,normal,right)
      const q=new Quaternion().setFromRotationMatrix(axis)
      q.multiply(temp.setFromAxisAngle(localForward,-bank*(1-ground)))
      // A gliding wing meets the air at a small positive incidence.
      q.multiply(trim.setFromAxisAngle(new Vector3(0,0,1),.068+.098*ground))
      if(land&&ground>0){
        const r=at(this.end).sub(at(this.end-.15));r.y=0;r.normalize()
        axis.makeBasis(r,worldY,new Vector3().crossVectors(r,worldY))
        q.slerp(temp.setFromRotationMatrix(axis),ground)
      }
      if(i>0&&raw[i-1].dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w)
      raw.push(q)
      this.frames.push({p,q})
    }
    // Smooth the continuous quaternion track, staying on one hemisphere
    // between samples. A forward-only filter would make seeking lag behind.
    for(let i=0;i<=n;i++){
      let x=0,y=0,z=0,w=0
      for(let j=-14;j<=14;j++){
        const q=raw[Math.max(0,Math.min(n,i+j))]
        const k=Math.exp(-j*j/(this.id===0?58:43))
        x+=q.x*k;y+=q.y*k;z+=q.z*k;w+=q.w*k
      }
      this.frames[i].q=new Quaternion(x,y,z,w).normalize()
    }
  }
  pose(t:number):Pose|undefined{
    if(t<this.start||t>this.end+(this.land?.23:0))return
    const r=(Math.min(this.end,t)-this.start)/step
    const i=Math.min(this.frames.length-2,Math.floor(r)),a=this.frames[i],b=this.frames[i+1]
    // The final sample is clamped to the actual touchdown time. Its
    // interval can be shorter than one tick, so normalize it separately.
    const remaining=(this.end-this.start)/step-i
    const u=sat((r-i)/Math.min(1,remaining))
    const position=a.p.clone().lerp(b.p,u)
    const orientation=new Quaternion().slerpQuaternions(a.q,b.q,u)
    const launch=this.land?1:ease(0,.28,t-this.start)
    const span=this.span*(.21+.79*launch)
    const alpha=ease(0,.085,t-this.start)*(this.land?1:1-ease(this.end-.14,this.end,t))
    return {position,orientation,alpha,span,red:this.id===0,id:this.id}
  }
}

// A dart folded from one sheet. Work from the center keel to the tip on
// either side. A doubled leading edge and two narrow folded lapels catch
// different light on the climb, glide and bank back toward the camera.
const vertices=[
  [.664,0,0],[-.454,-.196,0],
  [-.478,-.012,-.038],[-.516,.039,-.256],[-.536,.105,-.438],
  [-.478,-.012,.038],[-.516,.039,.256],[-.536,.105,.438],
  [-.46,-.156,-.014],[-.46,-.156,.014],
  [-.501,.016,-.184],[-.501,.016,.184],
].map(p=>new Vector3(...p))
const light=new Vector3(-.55,.75,.372).normalize()
const paper=['#87705a','#a98362','#c79f72','#dfbe88','#edd199','#f8dfa8','#ffe9bb','#fff6d7','#fffcea']
const vermilion=['#591c22','#772222','#982622','#b62e23','#cd3827','#e74927','#ff5e38','#ff8051','#ffad77']
const faces=[
  [1,8,.05],[8,2,.11],[2,10,.6],[10,3,.4],[3,4,.92],
  [9,1,.05],[5,9,.11],[11,5,.6],[6,11,.4],[7,6,.92],
]
const simple=[[1,2,.13],[2,4,.86],[5,1,.13],[7,5,.86]]
const steps=vertices.map(()=>new Vector3())
const n1=new Vector3(),n2=new Vector3()
export function origin(p:Pose){
  const [x,y]=lens(p.position)
  return {x,y,len:p.span*focal/-p.position.z}
}
export function drawGlider(c:C,pose:Pose,lightLevel=1){
  const {orientation,span,position,red,alpha}=pose
  const {x,y,len}=origin(pose)
  if(len<.61||alpha<=0)return
  const big=red||len>46
  const project=(index:number)=>{
    const u=steps[index].copy(vertices[index]).multiplyScalar(span).applyQuaternion(orientation).add(position)
    return lens(u)
  }
  const a=project(0)
  const points:Point[]=Array(steps.length)
  points[0]=a
  for(let i=1;i<(big?vertices.length:8);i++){
    if(!big&&(i===3||i===6))continue
    points[i]=project(i)
  }
  // Every face meets the nose, so depth on a transverse section orders
  // the surfaces exactly, including the keel when seen from below.
  const list=(big?faces:simple).slice()
  list.sort(([i,j],[m,n])=>(steps[i].z+steps[j].z)-(steps[m].z+steps[n].z))
  const material=red?vermilion:paper,ink=red?'#661f1b':'#634534'
  const edge=Math.min(1.33,Math.max(.39,len*.0096))
  c.save();c.globalAlpha*=alpha
  if(red)spot(c,x,y,len*.96,len*.79,'#ff602146','#e9411d00')
  for(const [i,j,lit] of list){
    const b=points[i],d=points[j]
    const norm=n1.copy(steps[i]).sub(steps[0]).cross(n2.copy(steps[j]).sub(steps[0])).normalize()
    const underside=norm.dot(position)>0
    const sun=norm.dot(light)*(underside?-1:1)
    const brightness=sat(.228+lit*.452+.303*sun-(underside?.13:0)+Math.min(1,y/550)*.135)
    const tone=brightness*7.78*lightLevel
    const shade=material[Math.round(tone)]
    const facet=new Path2D()
    facet.moveTo(...a);facet.lineTo(...b);facet.lineTo(...d);facet.closePath()
    let fill:string|CanvasGradient=shade
    if(big){
      const g=tint(c,...a,(b[0]+d[0])/2,(b[1]+d[1])/2,material[Math.min(8,Math.round(tone+1.22))],shade,material[Math.max(0,Math.round(tone-.84))])
      fill=g
    }
    paint(c,facet,fill,edge,lit===.4&&big?(red?'#9b2921':'#a98765'):ink)
    if(big&&lit>.8){
      const lead=new Path2D()
      const tip=i===7?b:d
      lead.moveTo(...a);lead.lineTo(...tip)
      paint(c,lead,null,.71*edge,red?'#ffa077':'#fffbe6')
    }
  }
  c.restore()
}
