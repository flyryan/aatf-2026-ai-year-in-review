import {Vector3} from 'three'
import {rand,smooth,sat,TAU} from '../stage/math.ts'
import {Sparks,star,milk,dew,aura,coreLight} from './sparks.ts'
import {Filament} from './tail.ts'
import {spring} from './turrets.ts'
import {hits} from './cues.ts'
import {Swim} from './swim.ts'
import {jointAt} from './body.ts'
import type {Pt} from './route.ts'
import type {Stage} from './night.ts'

const origin=36,limit=53,fps=36,life=1.77
export const startFall=hits.crown[0]+.036
const drag=.341,gravity=9.81
const b=new Vector3(),e=new Vector3(),p=new Vector3(),v=new Vector3(),n=new Vector3()

// The spout, the two edges of the flukes and the two wingtips move
// with the joints. Bake their short tracks at load, then interpolate at
// emission time. A seek to any frame preserves the stream in mid-air.
export class WakePaths{
  fall:Vector3[]=[]
  lip:Vector3[]=[]
  jet:Vector3[]=[]
  fins=[[] as Vector3[],[] as Vector3[]]
  tail=[[] as Vector3[],[] as Vector3[]]
  constructor(){
    const swim=new Swim()
    const [x,y,z]=spring,j=jointAt(x)
    for(let i=0;i<=(limit-origin)*fps;i++){
      swim.pose(origin+i/fps)
      const a=swim.send(new Vector3(),spring)
      this.fall.push(a)
      this.lip.push(swim.send(new Vector3(),[x+.146,y,z],j).sub(a))
      this.jet.push(swim.send(new Vector3(),[x,y-.046,z+.972],j).sub(a))
      for(let k=0;k<2;k++){
        const dir=2*k-1
        this.fins[k].push(new Vector3(...swim.tip(dir)))
        this.tail[k].push(swim.send(new Vector3(),[-8.56,.267,3.338*dir]))
      }
    }
  }
  read(p:Vector3,source:Vector3[],t:number){
    const q=sat((t-origin)/(limit-origin))*(source.length-1)
    const i=Math.min(source.length-2,Math.floor(q))
    return p.copy(source[i]).lerp(source[i+1],q-i)
  }
  water(t:number,age:number,side:number):Pt{
    const left=t-age
    this.read(p,this.fall,left)
    this.read(b,this.fall,left-1/60)
    this.read(e,this.fall,left+1/60)
    v.subVectors(e,b).multiplyScalar(30)
    v.add(this.read(n,this.jet,left))
    // Drag slows the forward component and leaves a curved wake of
    // individual drops. Gravity alone controls the initial vertical arc.
    const carry=(1-Math.exp(-drag*age))/drag
    p.addScaledVector(v,carry)
    p.y-=gravity*(age-carry)/drag
    const ripple=.078*Math.sin(left*13+3.27*side)+.049*Math.cos(left*18+side)
    p.addScaledVector(this.read(b,this.lip,left),side*(1.+.45*age)+ripple*Math.min(1,age*7))
    return p.toArray()
  }
}

export class Falls{
  readonly paths=new WakePaths()
  private stream:Filament
  private drops:Sparks
  constructor(stage:Stage){
    this.stream=new Filament(stage,1800)
    this.drops=new Sparks(stage,1400,true)
  }
  draw(t:number,low:boolean){
    const {stream,drops,paths}=this
    stream.mesh.visible=drops.mesh.visible=t>startFall
    if(t<=startFall)return
    const scale=low?.45:1
    const source=paths.water(t,0,0)
    const begun=smooth(startFall,startFall+.088,t)
    drops.dot(source,2.39,dew,.25*begun,aura)
    drops.dot(source,.643,milk,.274*begun,coreLight)
    const elapsed=Math.min(t-startFall,life)
    // Constant flux at the lip turns to threads, then separate beads.
    for(let i=0;i<17;i++){
      const u=i/16
      const track:Pt[]=[]
      const limit=Math.min(elapsed,life*(.693+.271*rand(4.73*i+8)))
      for(let j=0;j<66;j++)track.push(paths.water(t,limit*j/65,u*2-1))
      const warmth=rand(i*37+21)>.819
      stream.line(track,warmth?0xfee3b0:0x83d5fa,k=>{
        const age=k*limit
        const pause=.625+.413*Math.sin(17.14*(t-age)+i*4.69)+.109*Math.cos(29.8*(t-age)+i*17.31)
        return scale*.298*pause*(.544+.5*smooth(0,.67,age))*(1-smooth(.43,life*.937,age))*(1-smooth(.88,1,k))*begun
      },k=>(.142+.035*Math.cos(k*13+i))*(1.-k*.466))
    }
    for(let i=1;i<=1260;i++){
      const k=(rand(7.13*i)+(t-origin)/life)%1
      const age=k*life
      if(age>elapsed)continue
      const base=rand(21*i+6.3)
      const scaleSize=rand(i*4.06)
      const s=paths.water(t,age,base*2-1)
      const f=age**1.627
      s[0]+=f*(rand(i*7.94)-.5)*1.131
      s[1]+=age*(.37-1.15*scaleSize)
      s[2]+=age*(rand(15.895*i)-.534)*1.49
      const angle=rand(5.81*i)*TAU
      const glint=Math.max(0,Math.cos(14.827*age+angle))**6
      const gold=rand(i*15.371)>.828
      const alpha=smooth(.07,.54,k)*(1-smooth(.42,1,k))*(.359+.971*glint)
      drops.dot(s,.055+.194*scaleSize**2,gold?0xffb841:dew,
        alpha*scale*(.259+.612*scaleSize),gold?star:coreLight,angle)
    }
    drops.done()
    stream.done()
  }
}
