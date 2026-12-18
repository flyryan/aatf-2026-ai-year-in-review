import {type Point,keys,mix,pulse,windowed} from '../overture/paint.ts'
import {strikes,enter} from './timing.ts'

export type Hand='left'|'right'
export type Finger='outside'|'middle'|'index'|'thumb'
export type Key={at:number,hand:Hand,finger:Finger,x:number,y:number,width:number}

// Measured on the oblique keyboard in the locked 1000 × 562.5 drawing.
// Key travel, audio and the CRT cursor all use the same contact times.
const key=(i:number,hand:Hand,finger:Finger,x:number,y:number,width=16.6):Key=>
  ({at:strikes[i]??enter,hand,finger,x,y,width})
export const keyboard=[
  key(0,'right','index',540,451),     // M
  key(1,'left','outside',418,471),    // A
  key(2,'right','middle',533,441),    // K
  key(3,'left','middle',435,454),     // E
  key(4,'left','thumb',511,470,115),
  key(5,'right','middle',515,434),    // I
  key(6,'left','index',468,445),      // T
  key(7,'right','thumb',575,452,115),
  key(8,'left','outside',437,466),    // S
  key(9,'right','index',524,455),     // N
  key(10,'right','middle',530,430),   // O
  key(11,'left','middle',418,459),    // W
  key(12,'right','outside',570,442),  // .
  key(13,'right','outside',592,420,25)
]
const shift:Key={at:strikes[0]-.045,hand:'left',finger:'outside',x:418,y:485,width:40}
export const keysInUse=[shift,...keyboard]
export const weight=(t:number,k:Key)=>k===shift?windowed(t,1.388,1.519,1.594,1.662):
  windowed(t,k.at-.064,k.at-.002,k.at+.019,k.at+.098)

type V=[number,number,number]
const minus=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const add=(a:V,b:V,f:number):V=>[a[0]+f*b[0],a[1]+f*b[1],a[2]+f*b[2]]
const unit=(v:V):V=>add([0,0,0],v,1/Math.hypot(...v))

// Work back from the wrist along two rigid links in three dimensions.
// The reference elbow gives the bend plane. As a paw reaches along a
// row, its depth changes as well as its location in the drawing.
function rig(shoulder:V,rest:V,home:V,tips:Record<Finger,Point>){
  const pole=minus(rest,shoulder)
  const upper=Math.hypot(...pole),lower=Math.hypot(...minus(home,rest))
  function solve(dx:number,dy:number){
    const wrist=add(home,[dx,dy,1.03*dx-.6*dy],1)
    const line=minus(wrist,shoulder)
    const r=Math.hypot(...line),axis=unit(line)
    const normal=unit(add(pole,axis,-dot(pole,axis)))
    const along=(upper*upper-lower*lower+r*r)/(2*r)
    const elbow=add(add(shoulder,axis,along),normal,Math.sqrt(Math.max(0,upper*upper-along*along)))
    return {shoulder,elbow,wrist}
  }
  return {upper,lower,tips,rest,home,solve}
}
export const arms={
  left:rig([741,411,0],[660,502,96],[555,475,197],
    {outside:[478,469],middle:[482,451],index:[505,440],thumb:[541,469]}),
  right:rig([814,395,117],[739,446,207],[652,424,312],
    {outside:[607,408],middle:[587,407],index:[574,419],thumb:[598,442]})
}
export type Performance={
  contacts:Key[]
  path:(t:number,left:boolean)=>{dx:number,dy:number,playing:number}
}

function commandPath(t:number,left:boolean){
  const playing=windowed(t,.66,1.54,left?3.43:4.21,5.02)
  const dx=left?
    keys(t,[[0,0],[.88,0],[1.52,-55],[1.76,-53],[2.03,-42],[2.31,-28],[2.61,-25],
      [2.96,-37],[3.37,-50],[3.81,-10],[4.48,-6],[4.75,0]]):
    keys(t,[[0,0],[1.04,0],[1.57,-31],[1.94,-44],[2.41,-53],[2.75,-29],[3.12,-43],
      [3.27,-47],[3.67,-29],[4.12,-7],[4.26,-6],[4.99,0]])
  const dy=left?
    keys(t,[[0,0],[.94,0],[1.27,-21],[1.55,-4],[1.93,-10],[2.15,-12],[2.59,-13],[2.91,-11],
      [3.42,-10],[3.82,-19],[4.34,-17],[4.64,1],[4.9,0]]):
    keys(t,[[0,0],[.93,0],[1.29,-21],[1.6,4],[1.92,-5],[2.37,-10],[2.72,-7],[3.12,7],
      [3.26,-6],[3.68,6],[3.99,-21],[4.16,-1],[4.48,-13],[4.95,0]])
  return {dx,dy,playing}
}
export const commandMotion:Performance={contacts:keysInUse,path:commandPath}
export function position(t:number,hand:Hand,action=commandMotion){
  const left=hand==='left',arm=arms[hand]
  const own=action.contacts.filter(k=>k.hand===hand)
  const press=Math.max(...own.map(k=>weight(t,k)))
  const {dx,dy,playing}=action.path(t,left)
  const x=dx+Math.sin(3.17*t)*.61
  const y=dy+press*2.24+Math.sin(t*2.84+(left?0:1.3))*.69
  function finger(name:Finger){
    const base=arm.tips[name]
    let px=base[0]+x,py=base[1]+y,h=0,f=0
    for(const k of own){
      if(k.finger!==name)continue
      const travel=k===shift?windowed(t,.991,1.465,1.59,1.701):
        windowed(t,k.at-.176,k.at-.033,k.at+.034,k.at+.198)
      if(!travel)continue
      px=mix(px,k.x,travel);py=mix(py,k.y,travel)
      f=Math.max(f,weight(t,k))
      h+=6.1*pulse(t,k.at-.098,.051)+4.2*pulse(t,k.at+.113,.05)
    }
    const rise=(1-f)*(playing*(name==='thumb'?1.8:3.3)+h)
    return {x:px,y:py-rise+1.65*f,press:f}
  }
  const fingers={outside:finger('outside'),middle:finger('middle'),index:finger('index'),thumb:finger('thumb')}
  // From the side the middle fingertip passes directly behind the
  // nearest one. Curl that neighbour up during the reach, as in the
  // typing study, so the tapping finger reads as a separate movement.
  const front=left?fingers.outside:fingers.index
  const turn=Math.max(...own.filter(k=>k.finger==='middle')
    .map(k=>windowed(t,k.at-.145,k.at-.047,k.at+.055,k.at+.206)))
  const curl=turn*(1-front.press)
  front.x+=curl*(left?10:-9)
  front.y-=curl*7
  const joints=arm.solve(x,y)
  const elbow:Point=[joints.elbow[0]-arm.rest[0],joints.elbow[1]-arm.rest[1]]
  return {hand,x,y,elbow,joints,fingers,press}
}
export type Pose=ReturnType<typeof position>
