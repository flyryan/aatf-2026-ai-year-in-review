import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {smooth,TAU} from '../stage/math.ts'
import {path,type Pt} from './route.ts'
import {axle,finAt,finBase,finLength,finRest,jointAt,jointCount,spacing,spineLength} from './body.ts'
import {breach} from './current.ts'

const degrees=Math.PI/180
export const size=2.19
// The top of the median knob reaches the water first. The moving pivot
// is here rather than at the middle of the torso so the downbeat lands
// at the exact point where the five lights came together.
export const leading:Pt=[7.38470125,.317245,.00843]
const swim:[number,...Pt][]=[
  [33.6,31.24,-15.65,-276],[35.2,...breach],
  [36,44.71,7.92,-282.3],[36.8,50.3,15.96,-285.12],
  [37.6,56.66,23.12,-287.7],[38.4,63.33,28.43,-290.27],
  [39.2,70.46,32.61,-293.41],[40,77.21,35.43,-296.82],
  [40.8,83.4,36.76,-300.41],[41.6,89.26,37.29,-304.17],
  [42.8,98.68,36.29,-308.92],[44,108.11,35.28,-312.97],
  [44.8,114.77,35.12,-315.23],[46,125.53,36.06,-317.41],
  [47.2,135.3,39.31,-318.58],[48.8,148.31,44.16,-317.38],
  [50.4,160.48,51,-315.76],[52.6,175.32,62.26,-310.34]
]

const tilt:[number,...Pt][]=[
  [33.6,53,23,8],[35.2,53,25,6.3],[36,53,25.13,.6],
  [36.8,48.56,25.44,-7.91],[37.6,42.1,22.7,-14.3],
  [38.4,32,22,-24.16],[39.2,23,23.8,-19.83],[40,13.1,26.7,-7.78],
  [40.8,5.2,30.85,5.85],[41.6,.68,30.9,15.32],
  [42.8,-7.51,25.5,18.61],[43.65,-5.46,21.12,16.75],
  [44.8,1.1,14.86,12.45],[46,8.66,9.46,10.3],
  [47.2,14.3,2.27,8.2],[48.8,21.7,-6.72,13.34],[52.6,31.11,-17.43,21.92]
]
const stroke:[number,...Pt][]=[
  // Near fin, far fin, sweep back. The first power stroke is staggered.
  [34.3,35,43,-3],[35.45,50,51,-5],[36.8,45,31,-9],
  [37.6,22,21,-8],[38.58,11,44,-7],[39.58,48,61,-10],
  [40.1,57,49,-16],[41.6,6,18,-9],[42.4,9,27,-6],
  [43.75,46,59,-13],[44.8,29,39,-9],[45.73,7,23,-3],
  [47.51,48,58,-14],[48.8,31,27,-7],[50.3,12,31,-2],[52.4,58,48,-14]
]

const scale=new Vector3(size,size,size)
const v=new Vector3(),base=new Vector3(),p0=new Vector3(),v0=new Vector3()
const q=new Quaternion(),euler=new Euler(0,0,0,'YZX')

function plant(m:Matrix4,rotation:Quaternion,here:Vector3,local:Vector3){
  // Map the same root into the same place in the two adjacent bones.
  v.copy(local).multiplyScalar(size).applyQuaternion(rotation).negate().add(here)
  m.compose(v,rotation,scale)
}

export class Swim{
  readonly bones=Array.from({length:jointCount},()=>new Matrix4())
  readonly position=new Vector3()
  private root=new Quaternion()
  pose(t:number){
    const [pitch,yaw,roll]=path(tilt,t)
    const root=this.root.setFromEuler(euler.set(roll*degrees,yaw*degrees,pitch*degrees,'YZX'))
    this.position.set(...path(swim,t))
    plant(this.bones[0],root,this.position,p0.set(...leading))

    // A wave travels toward the tip, with a shorter reversal at the
    // flukes. Integrating along the spine keeps successive joints one
    // segment apart, even in the tightest part of the breach.
    for(let j=1;j<spineLength;j++){
      const u=j/(spineLength-1),stem=axle-spacing*(j-.5)
      const bend=smooth(.035,.69,u)
      const late=smooth(37.35,40.15,t)
      const phase=TAU*((t-36.35)/3.42-.696*u)+late*.687
      const beat=.305+.267*(1-smooth(37.15,41.2,t))
      const pitch=bend*(beat*Math.sin(phase)-.337*smooth(.68,.89,u)*Math.cos(phase))
      const twist=bend*.179*Math.sin(phase-.83)
      const swing=bend*.086*Math.sin(phase*.8)
      q.setFromEuler(euler.set(twist,swing,pitch,'YZX')).premultiply(root)
      p0.set(stem,0,0)
      base.copy(p0).applyMatrix4(this.bones[j-1])
      plant(this.bones[j],q,base,p0)
    }
    for(const side of [-1,1]){
      const begin=finBase(side)
      for(let i=0;i<finLength;i++){
        const s=i/(finLength-1),x=Math.max(0,(i-.5)/(finLength-1))
        const angles=path(stroke,t-.452*s)
        const down=side>0?angles[0]:angles[1]
        const sweep=angles[2]
        const angle=(down*(.78+.19*s)+8*Math.sin(1.93*t-s*2))*degrees*side
        q.setFromEuler(euler.set(angle,sweep*degrees*side,.049*Math.cos(1.93*t-s*2),'YXZ')).premultiply(root)
        p0.set(...finRest(side,x))
        base.copy(p0).applyMatrix4(this.bones[i===0?0:begin+i-1])
        plant(this.bones[begin+i],q,base,p0)
      }
    }
    return this
  }
  send(output:Vector3,p:Pt,at=jointAt(p[0])){
    const i=Math.floor(at)
    output.set(...p).applyMatrix4(this.bones[i])
    if(at>i)output.lerp(v0.set(...p).applyMatrix4(this.bones[i+1]),at-i)
    return output
  }
  at(p:Pt,joint?:number):Pt{return this.send(new Vector3(),p,joint).toArray() as Pt}
  tip(side:number):Pt{return this.at(finRest(side,1),finAt(side,1))}
}

export const skin=/* glsl */`
uniform mat4 joints[${jointCount}];
mat4 follow(float address){
  int a=int(address);
  int b=min(a+1,${jointCount-1});
  return joints[a]+fract(address)*(joints[b]-joints[a]);
}`
