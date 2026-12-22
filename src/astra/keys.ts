import type {Mesh} from 'three'
import {Build,blue,metal,champagne,copper,iron,gold,light,type Surface} from './build.ts'
import {keys,rail,type Pt} from './route.ts'
import {Sparks,star,aura,candle,dew} from './sparks.ts'
import type {Stage} from './night.ts'

const trough=metal(0x152037)
const verdigris=metal(0x26646b)
const striking=3.57
type Key=typeof keys[number]

function rack(b:Build,start:number,end:number){
  const z=(start+end)/2,len=start-end
  // Two rails for the cord. The bars are supported at their vibration
  // nodes. Bronze resonators of different lengths hang underneath.
  for(const dir of [-1,1]){
    const x=striking+.713*dir
    b.box(x,rail+.336,z,.155,.237,len,iron)
    b.box(x,rail+.469,z,.213,.074,len,copper)
    b.rod([x,rail+.56,start],[x,rail+.56,end],.046,champagne,9)
  }
  for(let i=start-1.6;i>=end;i-=3.2){
    const j=Math.round(-i/3.2)
    const key=keys.find(k=>Math.abs(k.z-i)<.001)
    const size=key?.size||2.31
    if(!(j%2)||j===39){
      b.box(3.465,rail+.09,i,2.118,.253,.297,blue)
      b.beam([3.253,rail-.793,i],[4.442,rail+.052,i],.216,.177,iron)
      b.box(2.736,rail-.104,i,.468,.392,.421,copper)
      b.rod([4.555,rail+.094,i],[4.633,rail+.094,i],.087,gold,10)
    }
    for(const dir of [-1,1]){
      const x=striking+size*.278*dir
      b.box(x,rail+.642,i,.246,.341,.513,verdigris)
      b.box(x,rail+.757,i,.368,.098,.558,trough)
      b.box((x+striking+.713*dir)*.5,rail+.47,i,.313,.068,.736,iron)
    }
    if(!key){
      // Muted short notes between the long strokes. Their lower height
      // leaves plenty of clearance on a two- or three-beat jump.
      b.taper(striking,rail+.748,i,size,.924,rail+.906,size-.055,.824,blue,metal(0x456882))
      b.box(striking,rail+.801,i,size+.058,.041,.91,gold)
      continue
    }
    const bottom=rail+.68-size*.539
    const x=striking+.233
    b.rod([x,bottom,i],[x,rail+.78,i],.427,verdigris,18,.459)
    b.rod([x,bottom,i],[x,bottom+.12,i],.456,copper,18,.461)
    b.rod([x,bottom+.153,i],[x,bottom+.213,i],.451,light(0xffbd54,key.t),16)
    b.rod([x,rail+.53,i],[x,rail+.642,i],.483,gold,16)
  }
}

export function keyCap({size:w,t}:Key){
  const b=new Build()
  const d=1.813
  const plate:Surface=[0x23646d,14,t]
  b.taper(0,-.238,0,w-.076,d-.085,-.168,w,d,trough,copper)
  b.taper(0,-.168,0,w,d,-.036,w,d,plate)
  b.taper(0,-.036,0,w,d,.0,w-.089,d-.084,champagne,plate)
  for(const dir of [-1,1]){
    const x=dir*w*.5
    const accent:Surface=light(0xffd781,t)
    b.box(x,-.111,0,.027,.072,d-.19,accent)
    const inner=dir*w*.278
    b.box(inner,-.052,0,.061,.115,d+.033,copper)
    b.rod([inner,.002,0],[inner,.036,0],.087,iron,11,.078)
    b.bead(inner,.037,0,.057,.027,.057,gold,8,5)
    b.box(x*.866,-.001,0,.044,.009,d-.09,gold)
    b.box(x*.819,-.001,0,.021,.009,d-.09,copper)
    for(const sign of [-1,1]){
      const at:Pt=[sign*(w/2-.154),.001,dir*(d/2-.151)]
      b.bead(...at,.032,.016,.032,trough,6,4)
    }
  }
  return b
}

export function deflection(age:number){
  if(age<=0||age>.71)return 0
  return -.129*Math.sin(age*41.7)*Math.exp(-age*11.2)
}

export class Keyboard{
  private accents:Sparks
  private bars:Mesh[]=[]
  private supports:Mesh[]=[]
  constructor(stage:Stage){
    this.accents=new Sparks(stage,128,true,29)
    for(let i=0;i<4;i++){
      const b=new Build()
      rack(b,1.6-i*32,1.6-(i+1)*32)
      this.supports.push(stage.part(b))
    }
    for(const k of keys){
      const m=stage.part(keyCap(k))
      m.position.set(...k.contact)
      this.bars.push(m)
    }
  }
  draw(t:number,low=false){
    for(const m of this.supports)m.visible=t<32.5
    for(const [i,m] of this.bars.entries()){
      const {t:beat,contact,size}=keys[i]
      const age=t-beat
      m.position.y=contact[1]+deflection(age)*(low?.31:1)
      m.visible=t<32.5
      if(age<0||age>1.4)continue
      const strength=Math.exp(-age*4.6)
      this.accents.dot([striking+.2,rail+.117,contact[2]],3.278,0xff862e,strength*.451,aura)
      for(const dir of [-1,1]){
        const x=striking+dir*size*.484*Math.min(1,age*9.72)
        const p:Pt=[x,m.position.y+.018,contact[2]]
        this.accents.dot(p,1.67,i%4<2?candle:dew,strength*.683,star,dir*age*3.7)
        this.accents.dot(p,2.97,dew,strength*.237,aura)
      }
    }
    this.accents.done()
  }
}
