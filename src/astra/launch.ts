import {Group,Vector3} from 'three'
import {Build,black,blue,iron,slate,copper,snow,champagne,light,metal,type Surface} from './build.ts'
import {moorings,terrace,quay} from './quayside.ts'
import {Sparks,aura,candle} from './sparks.ts'
import type {Stage} from './night.ts'
import type {Pt} from './route.ts'

// Two excursion boats give the singer a human scale. +x points forward.
// The two ropes at each berth have one end on the pontoon and one end
// moving with the boat. Put the cleats and the lanterns in boat space.
const directions=[-1,1]
const deck=metal(0x7f4933),paint=metal(0x224955),cream=0xd4b281
const hullLine=(u:number)=>.932+.13*u+.165*u*u+.294*u**4
const cabin=light(0xffcd66)
const cleat=(s:number):Pt=>[s*5.58,hullLine(.744*s)+.155,0]
const lamp=(tender:boolean):Pt=>tender?[2.61,3.98,0]:[4.05,5.563,0]

export function launch(tender:boolean){
  const b=new Build(),wash=tender?metal(0x83432f):paint
  const point=(i:number,s:number,level:number):Pt=>{
    const u=i/10-1
    const width=1.824*(1-.246*u*u-(u>0?.745:.572)*u**4)
    return [7.5*u*(1+.063*Math.min(0,level)),hullLine(u)+level,width*s*(1+.124*Math.min(0,level))]
  }
  for(let i=0;i<20;i++){
    b.face(point(i,1,0),point(i+1,1,0),point(i+1,-1,0),point(i,-1,0),deck)
    for(const s of directions){
      const a=s>0?i:i+1,c=s>0?i+1:i
      b.face(point(a,s,-2.26),point(c,s,-2.26),point(c,s,0),point(a,s,0),wash)
      b.rod(point(i,s,0),point(i+1,s,0),.072,copper,5,.072,false)
      b.rod(point(i,s,-.191),point(i+1,s,-.191),.045,cream,5,.045,false)
      if(i<6||i>=15){
        b.rod(point(i,s,.652),point(i+1,s,.652),.045,cream,5,.045,false)
        b.rod(point(i,s,0),point(i,s,.652),.038,iron,4,.038,false)
      }
    }
  }
  for(const s of directions){
    const i=s<0?0:20
    b.face(point(i,s,-2.26),point(i,-s,-2.26),point(i,-s,0),point(i,s,0),wash)
    const [a,h]=cleat(s)
    b.box(a,h-.1,0,.198,.378,.271,black)
    b.box(a,h+.043,0,.348,.129,.32,champagne)
  }
  // Mahogany saloon with divided panes. Taller wheelhouse and a raked
  // funnel on the big steamer. The little tender has a canvas canopy.
  const H=tender?2.424:2.974,W=tender?6.605:8.157
  b.box(-.103,H*.5+.393,0,W,H-.75,2.94,tender?deck:cream)
  b.box(-.103,H-.785,0,W+.061,1.226,2.987,iron)
  for(let i=0;i<=6;i++){
    const x=-.103+W*(i-3)/7
    const shade=i%4===1?light(0x874c28):light(tender?0xed8f36:0xffbf51)
    b.box(x,H-.784,0,W/7-.19,.91,3.011,shade)
    if(i===3||i===5)b.box(x,H-.986,0,.344,.489,3.071,slate)
  }
  b.box(-.103,H-1.229,0,W+.115,.074,3.071,copper)
  b.box(-.103,H,0,W+.778,.239,3.398,wash,snow)
  if(!tender){
    b.box(1.964,H+.764,0,2.5,1.62,2.417,deck)
    for(const x of [1.423,2.467])b.box(x,H+.89,0,.827,1.045,2.446,cabin)
    b.box(1.964,H+1.592,0,2.913,.234,2.69,blue,snow)
    b.rod([-1.6,H,0],[-2.189,H+3.559,0],.635,0x392d35,12,.532)
    b.rod([-1.9,H+1.78,0],[-2.1,H+2.873,0],.612,0xa65a3e,12,.583)
    b.rod([-2.144,H+3.265,0],[-2.189,H+3.559,0],.613,iron,12)
    b.rod([-2.114,H+3.068,0],[-2.122,H+3.151,0],.561,champagne,12)
  }
  const [a,h]=lamp(tender)
  b.rod([a,1.03,0],[a,h,0],.082,blue,6,.051)
  b.box(a,h,0,.221,.315,.221,cabin)
  b.tri([a,h-.192,0],[a-(tender?.83:1.323),h-.43,0],[a,h-.796,0],0xe95230)
  return b
}

export function floatAt(g:Group,x:number,t:number){
  const tender=x===moorings[0]
  const phase=t+x*.092
  const bob=.071*Math.sin(1.7*phase)+.033*Math.sin(2.873*phase+.29)
  g.rotation.order='YXZ'
  g.rotation.set(.031*Math.cos(phase*1.91),.015*Math.sin(phase)+(tender?0:Math.PI),.016*Math.sin(phase*1.17))
  g.scale.setScalar(tender?.817:1)
  g.position.set(x+.121*Math.sin(phase*.49),bob,terrace(quay.span)+7.673+.123*Math.cos(phase*.614))
  g.updateMatrix()
}

function berth(stage:Stage,x:number){
  const tender=x===moorings[0]
  const g=new Group()
  stage.scene.add(g)
  stage.part(launch(tender),g)
  const cord=new Build()
  cord.rod([0,0,0],[0,1,0],.038,0xc39361,5)
  const stays=directions.map(s=>({
    bollard:new Vector3(x+quay.pitch*2*s,quay.y,terrace(quay.span)+quay.z),
    bow:new Vector3(...cleat(tender?s:-s)),line:stage.part(cord)
  }))
  const lampPos=new Vector3(...lamp(tender))
  const v=new Vector3(),up=new Vector3(0,1,0)
  return (t:number,glow:Sparks)=>{
    floatAt(g,x,t)
    for(const {bollard,bow,line} of stays){
      v.copy(bow).applyMatrix4(g.matrix).sub(bollard)
      line.position.copy(bollard);line.scale.y=v.length()
      line.quaternion.setFromUnitVectors(up,v.normalize())
    }
    const p=v.copy(lampPos).applyMatrix4(g.matrix)
    p.z+=.164
    glow.dot(p.toArray(),3.16,candle,.328,aura)
    glow.dot(p.toArray(),1.417,0xffdd97,.571)
    for(const offset of [-2.096,1.07,3.162]){
      v.set(offset,(tender?2.424:2.974)-.706,tender?1.566:-1.566).applyMatrix4(g.matrix)
      glow.dot(v.toArray(),4.728,candle,tender?.152:.217,aura)
    }
  }
}

export function harbour(stage:Stage){
  const glow=new Sparks(stage,12,true)
  const launches=moorings.map(x=>berth(stage,x))
  return (t:number)=>{
    for(const float of launches)float(t,glow)
    glow.done()
  }
}
