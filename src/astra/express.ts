import {Group,Mesh} from 'three'
import {rand,smooth} from '../stage/math.ts'
import {Build,black,champagne,copper,gold,iron,metal,type Surface} from './build.ts'
import {headlamp,trackZ,rail,speed,type Pt} from './route.ts'
import {locomotive,wheel,wheelBase,wheelRadius,runningLight} from './streamliner.ts'
import {Sparks,aura,star,streak,dew,candle} from './sparks.ts'
import type {Stage} from './night.ts'
import {Plume} from './steam.ts'
import {cone} from './beam.ts'

const sep=13.677,frame=metal(0x27313c)
const paint:Surface=[0x1e5963,12],buff:Surface=[0x9b5638,12]

function carriage(id:number){
  const b=new Build()
  const p=id%4===2?buff:paint
  b.box(0,1.04,0,2.443,.551,12.739,frame)
  b.box(0,2.498,0,2.803,2.749,12.72,p)
  for(const y of [1.322,2.119,3.633,3.77]){
    b.box(0,y,0,2.877,y===2.119?.081:.036,12.772,y===3.77?champagne:gold)
  }
  for(const dir of [-1,1]){
    b.box(0,2.14,dir*6.532,1.927,2.713,.47,black)
    b.box(0,1.065,dir*6.768,.53,.43,.566,iron)
    for(let k=0;k<9;k++){
      const z=k*1.424-5.696
      const x=dir*1.419,w=k===0||k===8?.726:1.084
      if(w<1){
        b.box(x,2.502,z,.043,2.377,1.026,copper)
        b.box(x+.011*dir,2.465,z,.051,2.361,.966,p)
        b.box(x+.033*dir,1.126,z,.184,.184,1.084,iron)
      }
      const q=rand(95*id+14*k)
      const offset=dir*1.477
      b.box(dir*1.443,2.901,z,.047,1.061,w+.084,copper)
      b.box(dir*1.461,2.901,z,.039,.962,w,black)
      b.box(offset,2.901,z,.03,.856,w-.124,[q<.387?0xe2a769:0xffca78,13,id*.13+k*.21])
      b.box(dir*1.505,3.208,z,.018,.048,w,iron)
      const curtain=dir*1.502
      for(const j of [-1,1])b.box(curtain,2.879,z+j*(w/2-.136),.023,.847,.153,metal(0x944538))
      if(w>1&&q>.36){
        const tint=q>.74?0x754037:0x513934
        b.bead(curtain,2.579,z+.041,.029,.19,.235,tint,9,6)
        b.bead(curtain,2.737,z+.063,.029,.171,.145,tint,9,6)
      }
    }
    for(const z of [-4.812,4.812]){
      b.box(dir*1.104,.686,z,.386,.246,2.523,black)
      for(const lead of [-1,1]){
        const at=z+lead*.68
        b.rod([dir*.807,.418,at],[dir*1.16,.418,at],.418,frame,16)
        b.rod([dir*1.14,.418,at],[dir*1.218,.418,at],.314,copper,16)
        b.rod([dir*1.18,.418,at],[dir*1.3,.418,at],.26,iron,16)
      }
      b.box(dir*1.31,.572,z,.121,.154,1.644,frame)
    }
  }
  const edge=(i:number,z:number):Pt=>[1.472*Math.cos(i/16*Math.PI),3.828+.368*Math.sin(i/16*Math.PI),z]
  for(let i=0;i<16;i++){
    const a=edge(i,-6.47),d=edge(i,6.47),c=edge(i+1,6.47),e=edge(i+1,-6.47)
    b.face(e,c,d,a,iron)
    b.tri([0,3.81,-6.47],e,a,p)
    b.tri([0,3.81,6.47],d,c,p)
    for(const z of [-6.316,-3.123,0,3.123,6.316]){
      b.rod(edge(i,z),edge(i+1,z),.04,frame,5,.04,false)
    }
  }
  return b
}

function link(dir:number){
  const b=new Build()
  const x=dir*1.441,base=wheelBase[2]
  const length=wheelBase[4]-base
  b.box(x,0,length/2,.135,.152,length,champagne)
  b.box(x+dir*.066,0,length/2,.046,.054,length,copper)
  for(const z of [0,length/2,length]){
    b.rod([x-dir*.073,0,z],[x+dir*.124,0,z],.184,frame,16)
    b.rod([x+dir*.124,0,z],[x+dir*.17,0,z],.117,gold,16)
  }
  return b
}

export function angle(t:number,i:number,side:number){
  return trackZ(t)/wheelRadius(i)+(side<0?Math.PI/2:0)
}

export function rodPosition(t:number,side:number):Pt{
  const turn=angle(t,2,side)
  return [0,wheelRadius(2)+.33*Math.sin(turn),wheelBase[2]-.33*Math.cos(turn)]
}

const length=2.071
function mechanism(){
  const arm=new Build()
  arm.box(0,0,length/2,.126,.164,length,iron)
  for(const dir of [-1,1])arm.box(dir*.059,0,length*.5,.033,.089,length-.125,champagne)
  for(const z of [0,length]){
    arm.rod([-.124,0,z],[.124,0,z],.136,copper,12)
    arm.rod([-.137,0,z],[.137,0,z],.097,gold,12)
  }
  const shaft=new Build()
  shaft.rod([0,0,-1.043],[0,0,0],.064,champagne,10)
  shaft.box(0,0,-.047,.28,.21,.269,iron)
  return [arm,shaft]
}

export function coupling(t:number,side:number){
  const [,pinY,pinZ]=rodPosition(t,side)
  const angle=-Math.asin((pinY-.961)/length)
  const z=pinZ+wheelBase[3]-wheelBase[2]-length*Math.cos(angle)
  return {angle,z,length}
}

export class Express{
  private steam:Plume
  private train=new Group()
  private rods:Mesh[]=[]
  private links:Mesh[][]=[]
  private wheels:Mesh[][]=[]
  private sparks:Sparks
  constructor(stage:Stage){
    this.steam=new Plume(stage)
    this.sparks=new Sparks(stage,1200,true,27)
    stage.scene.add(this.train)
    stage.part(locomotive(),this.train)
    this.train.add(cone(stage.uniforms))
  }
  *couple(stage:Stage):Generator<void>{
    for(const dir of [-1,1]){
      yield
      const set:Mesh[]=[]
      wheelBase.forEach((z,i)=>{
        const r=wheelRadius(i),part=stage.part(wheel(r,dir),this.train)
        part.position.set(dir*.892,r,z)
        set.push(part)
      })
      this.wheels.push(set)
      this.rods.push(stage.part(link(dir),this.train))
      this.links.push(mechanism().map(part=>stage.part(part,this.train)))
    }
    for(let i=0;i<5;i++){yield;stage.part(carriage(i),this.train).position.z=20.476+i*sep}
  }
  draw(t:number,low=false){
    const z=trackZ(t)
    this.steam.draw(t,low)
    this.train.visible=t<43.3
    if(this.train.visible){
      this.train.position.set(0,rail,z)
      for(let i=0;i<2;i++){
        const dir=i*2-1
        this.wheels[i].forEach((wheel,j)=>wheel.rotation.x=angle(t,j,dir))
        this.rods[i].position.set(...rodPosition(t,dir))
        const {angle:incline,z:slide}=coupling(t,dir)
        const [arm,shaft]=this.links[i]
        arm.position.set(dir*1.581,.961,slide)
        arm.rotation.x=incline
        shaft.position.set(dir*1.481,.961,slide)
      }
      const p=headlamp(t)
      const on=smooth(15.8,15.86,t),hot=Math.exp(-Math.abs(t-15.88)*6.37)*on
      const central:Pt=[p[0],p[1],p[2]-.084]
      this.sparks.dot(central,5.21,candle,.102+on*.284+hot*.324,aura)
      this.sparks.dot(central,2.56,0xffef9f,.166+on*.279+hot*.366)
      this.sparks.dot(central,5.27+3.14*hot,0xffda8e,on*.268+hot*.501,streak,.023)
      this.sparks.dot(central,2.527+1.08*hot,0xffffe4,on*.313+hot*.66,star,.28)
      for(const side of [-1,1]){
        const [x,y,d]=runningLight(side)
        this.sparks.dot([x,rail+y,z+d],1.358,0xffd180,.47*on)
        for(let i=0;i<5;i++){
          for(let k=0;k<9;k++){
            const a=20.476+sep*i+1.424*k-5.696
            const energy=(.092+.536*Math.exp(-Math.max(0,t-15.8-a/speed)*3.84)*smooth(0,.12,t-15.8-a/speed))
            this.sparks.dot([side*1.534,rail+2.934,z+a],2.726,candle,energy,aura)
          }
        }
      }
      if(t>13.25&&t<30.92&&!low){
        // The drivers lift fine ice from the edge of the line. Each
        // particle falls behind its own wheel, never in front of it.
        for(let j=0;j<124;j++){
          const a=rand(j*13.1),b=rand(j*22.69)
          const s=(a+2.14*t)%1
          const age=.319*s
          const pos=wheelBase[2+j%3]
          const dx=1.24+.311*s+.342*b*s
          const y=rail+.056+.965*Math.sin(Math.PI*s)*rand(j*3.5)
          const v=trackZ(t-age)+pos+age*(.45+b)
          this.sparks.dot([dx,y,v],.099+.28*rand(j*56.8)**2,j%6?dew:0xfeb561,(1-s)*.73,aura)
        }
      }
    }
    this.sparks.done()
  }
}
