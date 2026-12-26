import {Group} from 'three'
import {TAU,rand,smooth} from '../stage/math.ts'
import {Build,blue,champagne,copper,gold,iron,lamp,light,metal,snow,masonry,type Surface} from './build.ts'
import {rail,strings,type Pt} from './route.ts'
import {pitches} from './cues.ts'
import {Filament} from './tail.ts'
import {Sparks,aura,coreLight,star,dew,candle,milk} from './sparks.ts'
import type {Stage} from './night.ts'

const deep=metal(0x112638)
const spruce:Surface=[0x206656,12]
const stone=masonry(0x686987),teal=metal(0x195c66)
const first=-126.858,last=-231.21
const station=(s:number)=>s===0?first:last
const height=(z:number)=>rail+7.5+18*((z+179.2)/51.2)**2
const foot=rail+.754
const x=4.1

function ring(b:Build,pos:Pt,r:number,thick:number,finish:Surface){
  const line=Array.from({length:31},(_,i):Pt=>[pos[0],pos[1]+r*Math.sin(i/30*TAU),pos[2]+r*Math.cos(i/30*TAU)])
  b.wire(line,thick,finish)
}

function tower(b:Build,z:number,dir:number){
  const side=3.024*dir,h=height(z),a=dir*4.1
  // Each pylon sits on its own shoe below the waterline. Splayed feet
  // are buried in the masonry, clear of the first and final strings.
  b.taper(side,-.87,z,5.19,5.4,rail-2.24,3.21,3.65,stone,deep)
  b.box(side,rail-3.042,z,3.804,.8,4.273,deep,snow)
  b.box(side,.42,z,5.368,1.289,5.47,stone,snow)
  b.taper(side,rail-2.29,z,3.37,3.58,rail-.493,1.881,1.884,teal,gold)
  b.box(side,rail-.524,z,2.35,.591,2.021,copper,snow)
  b.taper(side,rail-.271,z,1.413,1.882,h+.394,1.083,1.564,spruce,iron)
  for(const s of [-1,1]){
    const B:Pt=[side+dir*.667,rail,z+s*.762]
    const T:Pt=[side+dir*.512,h+.303,z+s*.636]
    b.beam(B,T,.111,.137,gold)
    b.beam([side+dir*.689,rail,z+s*.471],[side+dir*.548,h,z+s*.41],.14,.261,deep)
    b.rod([side+dir*.72,rail+1.41,z+s*.44],[side+dir*.57,h-1.67,z+s*.411],.034,lamp,7)
  }
  for(const y of [rail+1.753,rail+5.421,h-6.163,h-2.591,h+.23]){
    b.box(side,y,z,1.641,.266,1.964,deep,snow)
    b.box(side,y-.164,z,1.683,.107,2.008,gold)
  }
  // Low pilasters, pierced wheels and the long tapering crown.
  b.taper(side,h+.312,z,1.529,2.016,h+2.211,.982,1.392,blue,gold)
  b.box(side,h+2.279,z,1.368,.34,1.68,gold,snow)
  b.rod([side,h+2.279,z],[side,h+2.997,z],.612,lamp,10,.521)
  b.rod([side,h+2.994,z],[side,h+5.731,z],.766,spruce,10,.061)
  b.bead(side,h+5.672,z,.148,.308,.148,gold,8,5)
  for(const y of [rail+3.64,h-4.39]){
    const edge=side+dir*.778
    b.rod([side,y,z],[edge,y,z],.804,deep,24,.746)
    ring(b,[edge,y,z],.714,.051,gold)
    ring(b,[edge,y,z],.575,.039,copper)
    for(let i=0;i<10;i++){
      const theta=i/10*TAU
      b.rod([edge,y,z],[edge,y+.603*Math.sin(theta),z+.603*Math.cos(theta)],.029,champagne,5)
    }
    b.bead(edge+.073*dir,y,z,.168,.221,.221,lamp,12,7)
  }
  const post:Pt=[side,h-1.163,z]
  b.beam(post,[a,h+.034,z],.438,.419,teal)
  b.box((side+a)/2,h+.254,z,1.878,.369,1.084,copper,snow)
  b.rod([a-.3,h,z],[a+.3,h,z],.57,deep,18)
  b.rod([a-.34,h,z],[a+.34,h,z],.43,gold,18)
  b.rod([a-.38,h,z],[a+.38,h,z],.192,blue,18)
}

function archway(b:Build,z:number){
  const y=rail+5.576
  for(const s of [-1,1]){
    const p=z+.651*s
    const yoke:Pt[]=[],rim:Pt[]=[]
    for(let i=0;i<=28;i++){
      const theta=Math.PI*i/28
      const x=2.996*Math.cos(theta)
      yoke.push([x,y+2.77*Math.sin(theta),p])
      rim.push([x,y-.124+2.77*Math.sin(theta),p+.201*s])
      if(i%2===1){
        const at=y+2.77*Math.sin(theta)
        b.box(x,(y+5.08+at)/2,p,.087,y+5.18-at,.116,teal)
        b.bead(x,at-.13,p,.074,.126,.085,lamp,6,4)
      }
    }
    b.wire(yoke,.277,blue,9);b.wire(rim,.087,gold,7)
  }
  b.box(0,y+5.231,z,6.671,.614,1.932,spruce,snow)
  b.box(0,y+4.988,z,6.446,.129,2.047,champagne)
  b.box(0,y+3.335,z,.473,2.849,1.727,deep)
  b.rod([0,y+3.52,z-.998],[0,y+3.52,z+.998],.942,iron,22)
  b.rod([0,y+3.52,z-1.07],[0,y+3.52,z+1.07],.788,gold,22)
  b.rod([0,y+3.52,z-1.145],[0,y+3.52,z+1.145],.629,deep,24)
  b.rod([0,y+3.52,z-1.194],[0,y+3.52,z+1.194],.374,lamp,24)
}

function deck(b:Build){
  const mid=(first+last)*.5,len=first-last
  b.box(0,rail-1.031,mid,8.482,.322,len,deep)
  for(const dir of [-1,1]){
    const x=4.1*dir
    b.box(x,rail-.474,mid,.751,1.465,len,spruce)
    b.box(x,rail+.217,mid,.918,.178,len,iron,snow)
    b.box(4.577*dir,rail+.122,mid,.086,.114,len,gold)
    b.box(x,rail-2.337,mid,.416,.355,len,teal)
    b.box(4.352*dir,rail-2.272,mid,.066,.076,len,copper)
    for(let j=0;j<26;j++){
      const z=first-len*j/26,z1=first-len*(j+1)/26
      const y=rail-1.154
      b.beam([x,y,z],[x,y-1.11,(z+z1)*.5],.146,.132,blue)
      b.beam([x,y-1.11,(z+z1)*.5],[x,y,z1],.146,.132,blue)
      const a=dir*(4.486+.002)
      b.box(a,rail-.561,(z+z1)/2,.079,.807,z-z1-.282,teal)
      b.box(a+.051*dir,rail-.486,(z+z1)/2,.086,.088,z-z1-.61,light(0xffc166,16-z/16))
      b.box(a+.038*dir,rail-.451,z,.141,1.11,.157,copper)
    }
    // The main cable is the neck of the harp. Every anchor is sampled
    // on the very same parabola as its hanger.
    for(const [dh,d,r,finish] of [[0,0,.24,teal],[.251,0,.069,snow],[-.209,.102,.061,gold],
      [.524,0,.056,copper],[.043,.23,.038,champagne]] as const){
      const beam=Array.from({length:96},(_,k):Pt=>{
        const z=first-k*len/95
        return [x+d*dir,height(z)+dh,z]
      })
      b.wire(beam,r,finish,7)
    }
    for(let i=0;i<=65;i++){
      const z=-127.64-i*1.58
      b.beam([x,height(z),z],[x,height(z)+.564,z],.067,.071,gold)
    }
  }
}

type StringSpec=typeof strings[number]
function tuner(b:Build,s:StringSpec,i:number){
  const {z,t}=s,top=height(z)
  b.box(x,rail+.461,z,.766,.542,.768,teal)
  b.box(x,rail+.714,z,.68,.086,.628,gold)
  b.rod([x,rail+.689,z],[x,rail+1.014,z],.258,copper,14,.126)
  b.rod([x,top-.615,z],[x,top,z],.148,gold,12,.247)
  b.rod([x-.43,top,z],[x+.43,top,z],.343,deep,19)
  b.rod([x+.37,top,z],[x+.48,top,z],.262,copper,14)
  b.bead(x+.484,top,z,.062,.136,.136,light(i%3===0?0x76f4ff:0xffdc7a,t+(top-s.contact[1])/39),10,7)
  b.rod([x,rail+.472,z],[x+.435,rail+.472,z],.182,deep,13)
  b.bead(x+.437,rail+.472,z,.071,.132,.132,light(0xffb646,t+(s.contact[1]-foot)/39),10,7)
  b.rod([-x,foot-.584,z],[-x,top,z],.047,iron,6,.047,false)
  b.box(-x,foot-.278,z,.282,.72,.313,copper)
}

export function wire(b:Build,{z,t,contact,height}:StringSpec,i:number){
  const nr=9,ny=Math.max(28,Math.ceil(height*2.58))
  const tint=[0xc5e7ed,0xd2afb4,0xe2ad60,0xffe9ad][pitches.harp[i]%4]
  const finish:Surface=[tint,15,t]
  const base=b.xyz.length/3
  const radius=.056+.029*(1-i/strings.length)
  for(let j=0;j<=ny;j++){
    const y=foot+(rail+height-.275-foot)*j/ny
    for(let k=0;k<nr;k++){
      const a=k/nr*TAU,c=Math.cos(a),s=Math.sin(a)
      b.vertex([x+c*radius,y,z+s*radius],[c,0,s],finish,contact[1],j/ny)
      if(j>0){
        const v=base+(j-1)*nr+k,w=base+(j-1)*nr+(k+1)%nr
        b.indices.push(v,v+nr,w,w,v+nr,w+nr)
      }
    }
  }
}

export class Harp{
  private rig=new Group()
  private spark:Sparks
  private cable:Filament
  constructor(stage:Stage){
    this.spark=new Sparks(stage,1400,true,23)
    this.cable=new Filament(stage,1320)
    stage.scene.add(this.rig)
  }
  *string(stage:Stage):Generator<void>{
    const girders=new Build()
    deck(girders)
    stage.part(girders,this.rig)
    for(let i=0;i<=1;i++){
      yield
      const b=new Build(),z=station(i)
      tower(b,z,1);tower(b,z,-1);archway(b,z)
      stage.part(b,this.rig)
    }
    for(let j=0;j<4;j++){
      yield
      const b=new Build()
      strings.slice(j*8,j*8+8).forEach((s,i)=>{
        tuner(b,s,i+j*8);wire(b,s,i+j*8)
      })
      stage.part(b,this.rig)
    }
  }
  draw(time:number,low=false){
    this.rig.visible=time<39.9
    if(this.rig.visible)for(const [i,s] of strings.entries()){
      const {t,contact:[x,y,z]}=s,d=time-t
      if(d<0||d>1.88)continue
      const fall=Math.exp(-d*3.8)
      const tint=i%3===1?dew:candle
      const top=rail+s.height
      for(const dir of [-1,1]){
        const end=dir===1?top:foot
        const z0=Math.abs(end-y)/39,a=d-z0
        if(a>=0){
          const dt=Math.exp(-a*5.9)
          this.spark.dot([x+.49,end-(dir===1?0:.282),z],2.496,tint,.784*dt,aura)
          this.spark.dot([x+.514,end-(dir===1?0:.282),z],1.916,milk,.99*dt,star,a)
        }
        if(low)continue
        for(let k=0;k<10;k++){
          const v=d-k*.0062
          if(v<0||v>z0)continue
          const p:Pt=[x+.128,y+dir*39*v,z]
          this.spark.dot(p,k===0?1.09:.565,tint,(1-k/10)*.614,coreLight)
        }
      }
      if(!low)for(let k=1;k<15;k++){
        const q=rand(i*97+k*5)
        const b=rand(i*67+k*72)
        this.spark.dot([x+.21+q*2*d,y+(2*b-1)*d*5-2.92*d*d,z+(rand(k*193)-.5)*d*5],
          .172+q*.13,tint,fall*(1.03+b),coreLight)
      }
    }
    if(this.rig.visible&&time>22.8){
      const approach=smooth(22.8,23.92,time)
      // The impulse travels up each string before reaching its lamp.
      // Neighbouring lamps then exchange a thin line of light.
      for(const [i,k] of strings.entries()){
        const next=strings[i+1]
        if(!next)continue
        const hit=k.t+(rail+k.height-k.contact[1])/39
        const t1=next.t+(rail+next.height-next.contact[1])/39
        const cableAt=(u:number,side:number):Pt=>{
          const z=k.z+(next.z-k.z)*u
          return [side>0?4.355:-3.89,height(z)+.086,z]
        }
        const path=(side:number)=>Array.from({length:14},(_,j)=>cableAt(j/13,side))
        const lit=(u:number)=>smooth(-.003,.079,time-hit-(t1-hit)*u)
        this.cable.line(path(1),0xffbd57,u=>approach*(.216+.821*lit(u)),.171)
        this.cable.line(path(-1),0xffc067,u=>approach*(.158+.414*lit(u)),.107)
        for(let j=0;j<4;j++){
          const p=cableAt(j/4,1),a=lit(j/4)
          this.spark.dot(p,j?1.485:2.184,candle,approach*(.272+.683*a),coreLight)
          if(!j)this.spark.dot(p,4.04,dew,approach*a*.439,aura)
        }
      }
    }
    this.cable.done()
    this.spark.done()
  }
}
