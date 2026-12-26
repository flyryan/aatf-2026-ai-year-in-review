import {Group} from 'three'
import {TAU,rand} from '../stage/math.ts'
import {bells,rail,type Pt} from './route.ts'
import {Build,blue,champagne,copper,gold,iron,lamp,light,metal,slate,snow,type Surface} from './build.ts'
import {Sparks,star,candle,aura} from './sparks.ts'
import type {Stage} from './night.ts'
import {turn} from './turn.ts'

const teal=metal(0x147075),ink=metal(0x282233)
const joint=2.034,upper=.52
const level=(z:number)=>13.61+.101*z
const seat=(z:number)=>level(z)+3.46
type Bell=typeof bells[number]

export function casting(at:number){
  const b=new Build()
  const hull:Surface=[0xc77b34,10,at],inside:Surface=[0x6b3322,11,at]
  // The outer lip reaches exactly one radius at the striking point.
  turn(b,[
    [.966,.007,gold],[.989,.024],[.999,.051],[1,.072,ink,true],
    [1,.096,gold,true],[1,.15,champagne],[.983,.169],[.932,.202],
    [.878,.251,ink],[.87,.267,gold],[.853,.294],[.809,.349,ink],
    [.796,.364,teal],[.746,.447,ink],[.739,.463,gold],[.721,.497],
    [.669,.615],[.621,.773],[.57,1.002],[.549,1.141],
    [.545,1.176,gold,true],[.552,1.191],[.549,1.214,ink],
    [.541,1.229,teal],[.535,1.325,ink],[.537,1.348,gold],[.551,1.362],
    [.546,1.411],[.526,1.434],[.487,1.506],[.434,1.546],
    [.309,1.585],[.216,1.593,ink,true],[.21,1.62,gold,true],
    [.194,1.673],[.058,1.699,inside,true],[.058,1.478,inside,true],
    [.333,1.461,inside],[.427,1.399,inside],[.459,1.263,inside],
    [.481,.979,inside],[.532,.737,inside],[.618,.459,inside],
    [.733,.224,inside],[.806,.109,inside],[.84,.018,gold],[.898,-.002,gold],
    [.966,.007]
  ],hull,72)
  for(let i=0;i<22;i++){
    const a=i*TAU/22
    b.bead(.777*Math.cos(a),.406,.777*Math.sin(a),.017,.016,.017,champagne,5,3)
    if(i%2===0)b.bead(.536*Math.sin(a),1.274,.536*Math.cos(a),.024,.034,.024,gold,6,4)
  }
  // The tuning crown and blackened axle move with the bell.
  for(const dir of [-1,1]){
    const x=dir*.108
    b.rod([x,1.611,0],[x,joint,0],.073,copper,12)
  }
  b.rod([0,1.655,0],[0,1.793,0],.184,gold,24,.18)
  b.rod([0,joint,-.404],[0,joint,.404],.182,teal,22)
  b.rod([0,joint,-.564],[0,joint,.564],.094,gold,20)
  return b
}

function tongue(){
  const b=new Build()
  b.rod([0,.148,0],[0,-1.31,0],.042,iron,10,.064)
  b.bead(0,-1.334,0,.16,.193,.16,copper,14,9)
  b.rod([0,-1.751,0],[0,-1.46,0],.038,ink)
  b.bead(0,-1.79,0,.131,.142,.131,gold,14,8)
  b.rod([0,-1.941,0],[0,-1.832,0],.057,iron,10)
  return b
}

function bearing(b:Build,{x,z,radius:r,t}:Bell){
  const hinge=level(z)+joint*r,top=seat(z)+upper
  for(const dir of [-1,1]){
    const edge=z+.475*r*dir
    b.beam([x,hinge,edge],[x,top,edge],.131*r,.166*r,blue)
    b.rod([x,hinge,edge-.111*r],[x,hinge,edge+.111*r],.161*r,gold,16)
    const far=edge+dir*.562*r
    b.beam([x,hinge+.302*r,edge],[x,seat(far)+.665,far],.081,.121,copper)
    b.bead(x+.087,hinge+.326*r,edge,.052,.052,.052,gold,8,5)
    b.box(x,top-.228,edge,.341,.193,.275,iron)
  }
  b.box(x,top-.062,z,.428,.351,1.34*r,teal)
  b.box(x+.222,top-.122,z,.057,.101,.946*r,light(0xffda75,t))
  b.rod([x,hinge-.11,z],[x,hinge+.072,z],.061,copper)
}

function support(){
  const b=new Build()
  const rear=-3.2
  const span=(x:number,h:number,w:number,d:number,s:Surface)=>{
    b.beam([x,seat(7)+h,7],[x,seat(62)+h,62],w,d,s)
  }
  span(-.64,.824,.486,.537,blue)
  span(-.37,.674,.041,.086,gold)
  span(-.64,1.13,.62,.14,snow)
  span(rear,.46,.46,.41,iron)
  span(rear,.742,.56,.18,snow)
  b.box(rear,rail+2.987,34.5,.224,.249,55.4,teal,snow)
  b.box(rear+.109,rail+2.933,34.5,.083,.046,55.46,gold)
  const z0=bells.map(({z})=>z)
  const anchors=[62,...[1,3,5,7,9].map(i=>(z0[i]+z0[i+1])/2),7]
  for(const z of anchors){
    const top=seat(z)+.472
    b.box(rear,(rail+top)/2,z,.317,top-rail+1.02,.389,iron)
    b.box(rear,rail+.142,z,.687,1.303,.85,blue,snow)
    b.box(rear,top-2.04,z,.523,.31,.636,copper)
    b.box(rear,top,z,.604,.853,.657,blue,snow)
    b.box(-1.742,top,z,3.423,.292,.479,teal,snow)
    b.box(-.13,top,z,.32,.553,.557,copper,snow)
    const brace:Pt[]=[],stripe:Pt[]=[]
    for(let i=0;i<=11;i++){
      const a=(i/11)*Math.PI/2
      const x=rear+.04+2.2*(1-Math.cos(a)),y=top-2.34+2.27*Math.sin(a)
      brace.push([x,y,z]);stripe.push([x+.093,y-.063,z+.054])
    }
    b.wire(brace,.125,blue,8);b.wire(stripe,.036,gold,6)
    b.bead(rear+.163,top-2.036,z,.18,.132,.138,gold,8,6)
    b.bead(-.11,top-.357,z,.142,.203,.142,lamp)
    b.box(-.117,top-.185,z,.414,.143,.61,teal)
    for(const sign of [-1,1]){
      if(z===62&&sign===1||z===7&&sign===-1)continue
      const end=z+sign*2.31
      b.beam([rear,top-2,z],[rear,seat(end)+.41,end],.169,.241,blue)
      b.beam([rear,rail+.52,z],[rear,rail+2.97,end],.166,.209,iron)
      b.box(rear,rail+2.951,end,.255,.31,.334,copper)
    }
  }
  for(const bell of bells)bearing(b,bell)
  return b
}

export function swing(bell:Bell,t:number){
  const dt=Math.max(0,t-bell.t)
  const period=3.12*Math.sqrt(1.08/bell.radius)
  const housing=-.262*Math.sin(dt*period)*Math.exp(-dt*.83)
  const clapper=.413*Math.sin(dt*period*1.96)*Math.exp(-dt*1.49)
  return {housing,clapper}
}

export class Carillon{
  readonly assembly=new Group()
  private glow:Sparks
  private bells:{bell:Bell,yoke:Group,tongue:Group}[]=[]
  constructor(stage:Stage){
    this.glow=new Sparks(stage,1100,true)
    stage.scene.add(this.assembly)
    stage.part(support(),this.assembly)
  }
  *cast(stage:Stage):Generator<void>{
    for(const bell of bells){
      const {x,level,z,radius:r,t}=bell
      const yoke=new Group(),clapper=new Group()
      yoke.position.set(x,level+joint*r,z)
      yoke.scale.setScalar(r)
      this.assembly.add(yoke)
      stage.part(casting(t),yoke).position.y=-joint
      clapper.position.y=1.4-joint
      yoke.add(clapper)
      stage.part(tongue(),clapper)
      this.bells.push({bell,yoke,tongue:clapper})
      yield
    }
  }
  draw(t:number,low=false){
    this.assembly.visible=t<25
    if(this.assembly.visible)for(const {bell,yoke,tongue} of this.bells){
      const {housing,clapper}=swing(bell,t)
      const scale=low?.26:1
      yoke.rotation.z=housing*scale
      tongue.rotation.z=clapper*scale
      const dt=t-bell.t
      if(dt<0||dt>2.42)continue
      const r=bell.radius
      const fade=Math.exp(-dt*1.83)
      yoke.updateWorldMatrix(true,false)
      const at=(a:number,y:number):Pt=>{
        const A=yoke.matrixWorld.elements
        return [A[12]+A[0]*Math.cos(a)+A[4]*(y-joint),A[13]+A[1]*Math.cos(a)+A[5]*(y-joint),bell.z+r*Math.sin(a)]
      }
      for(const dir of [-1,1]){
        const a=dir*Math.min(Math.PI,dt*6.48)
        if(dt<.5)this.glow.dot(at(a,.135),1.76*r,0xffca53,fade*.81,star,a*.414)
        for(let j=0;j<28;j++){
          const d=dt-j*.018
          if(d<=0||d>.577)continue
          const theta=dir*(d*6.48+.01)
          this.glow.dot(at(theta,.103),(.128+.098*rand(j))*r,0xffb836,fade*.784*(1-j/28),aura)
        }
      }
      this.glow.dot(at(.018,.065),3.571*r,candle,fade*.27,aura)
    }
    this.glow.done()
  }
}
