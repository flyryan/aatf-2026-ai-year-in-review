import {smooth} from '../stage/math.ts'
import type {Mesh} from 'three'
import {Build,blue,metal,champagne,copper,iron,gold,light,type Surface} from './build.ts'
import {keys,rail,type Pt} from './route.ts'
import {Sparks,star,aura,candle,dew} from './sparks.ts'
import type {Stage} from './night.ts'

const trough=metal(0x152037)
const verdigris=metal(0x26646b)
const striking=3.57
// First free bending mode of a bar. The two cords pass through its
// stationary points, a little over a fifth of the length from either end.
export const nodeOffset=.27584247729764
const halfWave=2.365020372431352
const cos=1/Math.cos(halfWave),cosh=1/Math.cosh(halfWave)
export function mode(x:number,w:number){
  const k=2*halfWave/w,a=x*k
  return {
    y:(Math.cosh(a)*cosh+Math.cos(a)*cos)/(cosh+cos),
    slope:k*(Math.sinh(a)*cosh-Math.sin(a)*cos)/(cosh+cos)
  }
}
type Key=typeof keys[number]

export function rack(b:Build,start:number,end:number){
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
      const x=striking+size*nodeOffset*dir
      b.box(x,rail+.642,i,.246,.341,.513,verdigris)
      b.box(x,rail+.757,i,.368,.098,.558,trough)
      b.box((x+striking+.713*dir)*.5,rail+.47,i,.313,.068,.736,iron)
      // The fixed pegs and felt washers stay with the frame. Short,
      // damped plates between notes have their own smaller fasteners.
      const y=rail+(key?1.03:.906),r=key?.087:.066
      b.box(x,y-.052,i,key?.061:.042,.115,key?1.846:.932,key?copper:iron)
      b.rod([x,y-.008,i],[x,y+.036,i],r,iron,11,r*.894)
      b.bead(x,y+.037,i,r*.655,.027,r*.655,key?gold:copper,8,5)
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
    b.rod([x,bottom,i],[x,rail+.704,i],.427,verdigris,18,.459)
    b.rod([x,bottom,i],[x,bottom+.12,i],.456,copper,18,.461)
    b.rod([x,bottom+.153,i],[x,bottom+.213,i],.451,light(0xffbd54,key.t),16)
    b.rod([x,rail+.53,i],[x,rail+.642,i],.483,gold,16)
  }
}

export function keyCap({size:w,t}:Key){
  const b=new Build()
  const d=1.813
  const plate:Surface=[0x23646d,14,t]
  // Sweep the chamfered profile in sections. Put a section directly
  // under each pin so that interpolation cannot move the two bearings.
  const half=[0,.085,.155,.225,nodeOffset,.339,.398,.456,.5]
  const knots=[...half.slice(1).reverse().map(x=>-x),...half]
  const tip=(u:number)=>Math.abs(u)===.5?u:0
  const section=(u:number):Pt[]=>[
    [u*w-tip(u)*.076,-.238,d/2-.0425],[u*w,-.168,d/2],
    [u*w,-.036,d/2],[u*w-tip(u)*.089,0,d/2-.042],
    [u*w-tip(u)*.089,0,.042-d/2],[u*w,-.036,-d/2],
    [u*w,-.168,-d/2],[u*w-tip(u)*.076,-.238,.0425-d/2]
  ]
  const around=[trough,plate,champagne,plate,champagne,plate,trough,trough]
  let left=section(knots[0])
  for(const u of knots.slice(1)){
    const right=section(u)
    for(let j=0;j<8;j++){
      const next=(j+1)%8
      b.face(left[j],right[j],right[next],left[next],around[j])
    }
    left=right
  }
  for(const dir of [-1,1]){
    const x=dir*w*.5
    const rim=section(dir*.5)
    for(let j=0;j<3;j++)b.face(rim[j],rim[j+1],rim[6-j],rim[7-j],around[j])
    const accent:Surface=light(0xffd781,t)
    b.box(x,-.111,0,.027,.072,d-.19,accent)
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
  return -.083*Math.sin(age*41.7)*Math.exp(-age*11.2)
}

// Sample the mode once, then deform only the few sounding bars. Use the
// derivative for the change in surface normal. Evaluating from rest keeps
// a backwards seek or a dropped frame identical to continuous playback.
export function flex(m:Mesh,w:number){
  const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal')
  const profile=Array.from({length:p.count},(_,i)=>{
    const bend=mode(p.getX(i),w)
    return {y:p.getY(i),x:n.getX(i),rise:bend.y,tilt:-n.getY(i)*bend.slope}
  })
  let last=0
  return (amount:number)=>{
    if(amount===last)return
    for(let i=0;i<profile.length;i++){
      const a=profile[i]
      p.setY(i,amount?a.y+a.rise*amount:a.y)
      n.setX(i,amount?a.x+a.tilt*amount:a.x)
    }
    p.needsUpdate=n.needsUpdate=true
    last=amount
  }
}

export class Keyboard{
  private accents:Sparks
  private bars:{m:Mesh,bend:ReturnType<typeof flex>}[]=[]
  private supports:Mesh[]=[]
  constructor(stage:Stage){
    this.accents=new Sparks(stage,128,true,29)
  }
  *lay(stage:Stage):Generator<void>{
    for(let i=0;i<4;i++){
      const b=new Build()
      rack(b,1.6-i*32,1.6-(i+1)*32)
      this.supports.push(stage.part(b))
    }
    for(const [i,k] of keys.entries()){
      if(i%6===0)yield
      const m=stage.part(keyCap(k))
      m.position.set(...k.contact)
      if(m.geometry.boundingSphere)m.geometry.boundingSphere.radius+=.1
      this.bars.push({m,bend:flex(m,k.size)})
    }
  }
  draw(t:number,low=false){
    for(const m of this.supports)m.visible=t<32.5
    for(const [i,{m,bend}] of this.bars.entries()){
      const {t:beat,contact,size}=keys[i]
      const age=t-beat
      const dip=deflection(age)*(low?.31:1)
      bend(dip)
      m.visible=t<32.5
      if(age<0||age>1.4)continue
      const strength=Math.exp(-age*4.6)
      // The drop supplies the initial flash. Bring up the two glints
      // only as they separate and travel out to the ends of the bar.
      const split=strength*smooth(.027,.112,age)
      this.accents.dot([striking+.2,rail+.117,contact[2]],3.278,0xff862e,strength*.451,aura)
      for(const dir of [-1,1]){
        const x=striking+dir*size*.484*Math.min(1,age*9.72)
        const p:Pt=[x,m.position.y+.018+dip*mode(x-striking,size).y,contact[2]]
        this.accents.dot(p,1.67,i%4<2?candle:dew,split*.574,star,dir*age*3.7)
        this.accents.dot(p,2.48,dew,split*.181,aura)
      }
    }
    this.accents.done()
  }
}
