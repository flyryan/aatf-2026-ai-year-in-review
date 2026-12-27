import {Matrix4,Quaternion,Vector3} from 'three'
import {smooth,TAU} from '../../stage/math.ts'
import {path,type Pt} from '../../astra/route.ts'
import {axle,finBase,finLength,finRest,spacing,spineLength} from '../../astra/body.ts'
import {leading,size as metre,Swim} from '../../astra/swim.ts'
import {course} from './place.ts'

// How Astra's whale swims in the hall. In its own film one watches it for a
// quarter of a minute from far away, and it hardly has to move. Here it is close
// by for four seconds. So on the same bones it has a full beat of the tail, its
// flippers row and steer, and its back follows the way that its head has taken.

// One of Astra's metres, here.
export const size=.125
const reach=metre*size,begins=course[0][0],ends=course[course.length-1][0]
const up=new Vector3(0,1,0),x=new Vector3(1,0,0),y=new Vector3(0,1,0),z=new Vector3(0,0,1)

// The way of the nose, by its length in metres. Behind the glass it goes on
// straight, so that the tail has come from somewhere too.
const step=.02,behind=6
class Way{
  private readonly spots:Vector3[]=[]
  private readonly far:number[]=[]
  private readonly lift:number
  constructor(lift:number){
    this.lift=lift
    const n=Math.round((ends-begins)*120),raw=Array.from({length:n+1},(_,i)=>this.at(begins+i/120))
    this.far.push(0);for(let i=1;i<=n;i++)this.far.push(this.far[i-1]+raw[i].distanceTo(raw[i-1]))
    const first=raw[1].clone().sub(raw[0]).normalize()
    for(let s=-behind;s<0;s+=step)this.spots.push(raw[0].clone().addScaledVector(first,s))
    for(let s=0,i=0;s<this.far[n];s+=step){
      while(this.far[i+1]<s)i++
      this.spots.push(raw[i].clone().lerp(raw[i+1],(s-this.far[i])/(this.far[i+1]-this.far[i])))
    }
  }
  // The picture has been lifted since the marks were set. It leaves that up there.
  at(t:number){const v=new Vector3(...path(course,t));v.y+=this.lift*(1-smooth(13.5,15.6,t));return v}
  come(t:number){const i=Math.max(0,Math.min(this.far.length-1.001,(t-begins)*120)),j=Math.floor(i);return this.far[j]+(i-j)*(this.far[j+1]-this.far[j])}
  spot(s:number){const i=Math.max(0,Math.min(this.spots.length-1.001,(s+behind)/step)),j=Math.floor(i);return this.spots[j].clone().lerp(this.spots[j+1],i-j)}
}

// It leans into the bend and comes level again before it goes down.
const leans=(t:number)=>.42*smooth(13.3,14.9,t)*(1-smooth(15.7,17.2,t))
// One beat of the tail. The stroke down is the strong one and takes a little less.
export const beat=2.2
const stroke=(t:number)=>{const p=TAU*(t-14.9)/beat;return p+.22*Math.sin(p)}

const about=(axis:Vector3,angle:number)=>new Quaternion().setFromAxisAngle(axis,angle)
// Looks along `d`, leaning by `lean`.
function along(d:Vector3,lean:number){
  const side=d.clone().cross(up).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(d,side.clone().cross(d),side)).multiply(about(x,-lean))
}
// No whale folds like a rope: it bends easily at first and then less and less.
const bent=(angle:number,most:number)=>most*Math.tanh(angle/most)

export class Swimming{
  // The bones in Astra's own room, where its paint is lit.
  readonly bones=Array.from({length:spineLength+2*finLength},()=>new Matrix4())
  // Leads from there into the hall.
  readonly into=new Matrix4()
  readonly nose=new Vector3()
  readonly heading=new Vector3(1,0,0)
  private readonly film=new Swim()
  private way?:Way
  private lift=NaN
  // `t` on the station's clock, `at` on Astra's.
  pose(t:number,at:number,lift:number){
    if(this.lift!==lift||!this.way){this.way=new Way(lift);this.lift=lift}
    const {way,bones,film}=this,s=way.come(t)
    film.pose(at)
    const root=new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(film.bones[0])),home=root.clone().invert()
    this.nose.copy(way.at(t));this.heading.copy(way.at(t+.12)).sub(way.at(t-.12)).normalize()
    const towards=(s:number,w:number)=>way.spot(s+w).sub(way.spot(s-w)).normalize()
    const head=along(towards(s-.25,.4),leans(t))
    this.into.compose(this.nose,head.clone().multiply(home),new Vector3(size,size,size))
      .multiply(new Matrix4().makeTranslation(-film.position.x,-film.position.y,-film.position.z))
    // At the glass it is still as the picture has it.
    const own=smooth(12.9,13.7,t),phase=stroke(t)
    const drawn=(j:number)=>home.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(film.bones[j])))
    const set=(j:number,here:Quaternion,from:number,p:Vector3)=>{
      const base=from<0?film.position.clone():p.clone().applyMatrix4(bones[from]),q=root.clone().multiply(own<1?drawn(j).slerp(here,own):here)
      bones[j].compose(base.sub(p.clone().multiplyScalar(metre).applyQuaternion(q)),q,new Vector3(metre,metre,metre))
    }
    // It swims stretched out and rounds its back for the dive.
    const ahead=head.clone().invert(),arch=.25+.75*smooth(15.3,16.5,t)
    // The head answers each beat with a small nod.
    const nod=.075*Math.sin(phase+.6)
    set(0,about(z,nod),-1,new Vector3(...leading))
    for(let j=1;j<spineLength;j++){
      const u=j/(spineLength-1),stem=axle-spacing*(j-.5),back=s-(leading[0]-stem)*reach
      // Each part of the back turns and leans where the head has done so before.
      const goes=towards(back,.7).applyQuaternion(ahead),k0=smooth(0,.35,u)
      const aside=k0*bent(Math.atan2(-goes.z,goes.x),.1+.3*smooth(15.8,16.7,t)),down=k0*arch*bent(Math.atan2(goes.y,Math.hypot(goes.x,goes.z)),.8)
      // The beat grows towards the tail. Its stem leads, and the flukes trail after it.
      const late=phase-TAU*.60*u,k=smooth(.02,.62,u)
      const pitch=down+nod*(1-k0)+k*.38*Math.sin(late)-.46*smooth(.68,.92,u)*Math.cos(late)
      set(j,about(y,aside).multiply(about(z,pitch)).multiply(about(x,leans(t)-leans(t-.45*u))),j-1,new Vector3(stem,0,0))
    }
    // The flippers row slowly, the tips after the shoulders. The one inside the bend
    // braces itself, down into it, and is late; the other one spreads. In the dive
    // both lie back.
    const steer=leans(t+.15)/.42,tuck=smooth(16.2,17.3,t)
    for(const side of [-1,1]){
      const begin=finBase(side)
      for(let i=0;i<finLength;i++){
        const f=i/(finLength-1),row=phase-3.95-.95*f-(side<0?.8:0)
        const down=(26+steer*(side<0?13:-3)-8*tuck+(side<0?22:27)*(1-.55*tuck)*Math.sin(row))*(.72+.34*f)
        const sweep=-9-17*tuck+(8-4*tuck)*Math.cos(row)
        const q=about(y,sweep*side*Math.PI/180).multiply(about(x,down*side*Math.PI/180)).multiply(about(z,.10*Math.cos(row)))
        set(begin+i,q,i?begin+i-1:0,new Vector3(...finRest(side,Math.max(0,(i-.5)/(finLength-1))) as Pt))
      }
    }
    return this
  }
}
