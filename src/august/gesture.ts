// Coordinates follow the signer. Her right hand is on the viewer's left.
// +z points at the camera. The actor's wrists travel in a 384 x 512 frame.
import {keys,windowed} from '../overture/paint.ts'
import {words} from './timing.ts'
export type Vec=[number,number,number]
type Key=[number,number,number,number,number,number,number,number,number]
export type Side=1|-1
const rad=Math.PI/180

// Seconds, wrist (x,y,z), bearing, elevation towards lens, roll,
// curl of the three short fingers and curl of the index.
// NICE is a single brush on the upturned left palm. On MEET the two
// index fingers stay vertical. Only the right hand extends for YOU.
const right:Key[]=[
  [0,110,533,0,136,21,95,.53,.41],
  [.36,124,458,4,94,18,92,.26,.22],
  [.83,127,316,14,65,10,115,0,0],
  [1.17,145,333,13,84,6,104,0,0],
  [1.36,126,335,13,84,6,104,0,0],
  [1.68,77,340,13,84,6,104,0,0],
  [1.82,71,335,18,51,26,83,.05,0],
  [2.15,104,360,29,-12,39,88,.98,0],
  [2.36,132,361,29,-4,41,99,1,0],
  [2.65,158,354,33,10,45,108,1,0],
  [2.95,158,356,33,10,45,108,1,0],
  [3.17,148,354,52,10,51,113,1,0],
  [3.51,141,348,92,63,72,154,1,0],
  [4.23,143,351,91,63,73,155,1,0],
  [4.49,137,458,64,65,84,151,.93,.06],
  [4.72,132,518,45,73,78,112,.8,.71],
  [4.98,117,535,5,145,32,78,.58,.47]
]
const left:Key[]=[
  [0,280,540,0,-142,19,19,.48,.37],
  [.4,271,484,5,-118,19,34,.29,.21],
  [1,243,344,16,-96,5,73,0,0],
  [1.24,243,340,15,-96,5,73,0,0],
  [1.68,243,340,15,-96,5,73,0,0],
  [1.86,270,348,15,-51,20,5,.15,0],
  [2.15,279,366,29,11,39,-88,.95,0],
  [2.36,254,365,28,3,41,-99,1,0],
  [2.65,226,358,25,-10,45,-108,1,0],
  [2.96,226,359,25,-10,45,-108,1,0],
  [3.16,250,423,13,-4,59,-97,.85,.8],
  [3.52,277,559,4,-60,63,-80,.66,.63]
]

// Interpolating tangents are zero only at reversals and held poses.
function pose(t:number,track:Key[]){
  const k=track.findIndex(v=>v[0]>=t)
  if(k<0)return track[track.length-1]
  if(!k)return track[0]
  const a=track[Math.max(0,k-2)],b=track[k-1],d=track[k],e=track[Math.min(k+1,track.length-1)]
  const span=d[0]-b[0],u=(t-b[0])/span,v=1-u
  function tangent(prev:Key,mid:Key,next:Key,i:number){
    if((next[i]-mid[i])*(mid[i]-prev[i])<=0)return 0
    const m=(mid[i]-prev[i])/(mid[0]-prev[0]),n=(next[i]-mid[i])/(next[0]-mid[0])
    return 2*m*n/(m+n)
  }
  return b.map((x,i)=>x+(d[i]-x)*u*u*(3-2*u)+span*u*v*(v*tangent(a,b,d,i)-u*tangent(b,d,e,i)))
}

function step(start:Vec,axis:Vec,length:number):Vec{
  return [start[0]+axis[0]*length,start[1]+axis[1]*length,start[2]+axis[2]*length]
}
const lengths=[[24,14.5,10],[25.5,16,11],[24,14.8,10.3],[18.4,11,8.7]]
export function hand(time:number,side:Side){
  const [,x,y,z,bearing,elevation,roll,curl,point]=pose(time,side===1?right:left)
  const w:Vec=[x,y,z]
  const a=bearing*rad,b=elevation*rad,r=roll*rad
  const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),sr=Math.sin(r),cr=Math.cos(r)
  const forward:Vec=[sa*cb,-ca*cb,sb]
  const thumb:Vec=[side*(ca*cr+sa*sb*sr),side*(sa*cr-ca*sb*sr),-side*cb*sr]
  const palm:Vec=[ca*sr-sa*sb*cr,sa*sr+ca*sb*cr,cb*cr]
  const local=(f:number,t:number,n:number)=>step(step(step(w,forward,f),thumb,t),palm,n)
  const fingers=lengths.map((bones,i)=>{
    const k=i===0?point:curl
    const at=local([45,47,45,40][i],16.2-i*10.8,(i===3?2:0)+k)
    const splay=i?0:Math.min(40*rad,b)*curl*(1-point)*Math.max(0,Math.min(1,(72-elevation)/24))
    const axis=step(step([0,0,0],forward,Math.cos(splay)),thumb,Math.sin(splay))
    const joints=[at]
    for(let j=0;j<3;j++){
      const v=k*[1.42,2.94,4.37][j]
      const next=step(step(joints[j],axis,bones[j]*Math.cos(v)),palm,bones[j]*Math.sin(v))
      joints.push(next)
    }
    return joints
  })
  const thumbJoints=[
    local(9,8,2),local(22-6*curl,15,5+12*curl),
    local(35+3*curl,20-8*curl,4+19*curl),local(49-3*curl,20-20*curl,4+19*curl)
  ]
  const delay=side===1?0:.065
  const dt=time-delay
  const extent=keys(dt,[[0,114],[.38,133],[.91,163],[1.24,174],[1.66,190],[2.12,131],[2.67,114],[3.31,123],[4.3,124],[4.94,114]])
  const ey=keys(dt,[[0,414],[.46,408],[.85,385],[1.24,376],[1.66,362],[2.16,421],[2.7,418],[3.3,412],[4.4,418],[5.14,414]])
  const elbow:Vec=[192-side*extent,ey,0]
  const d=Math.max(1,Math.hypot(x-elbow[0],y-elbow[1]))
  const cuff:Vec=[x-12*(x-elbow[0])/d,y-12*(y-elbow[1])/d,z-12]
  return {side,w,elbow,cuff,forward,palm,thumb,local,fingers,thumbJoints,curl}
}
export type Hand=ReturnType<typeof hand>

// Rest with the elbow down. Only answer after the signer points to
// Skunky. Settle the wrist a few frames later than the elbow.
export function response(t:number){
  const q=t-words[2]
  const reply=q-.36
  return {
    nod:keys(q,[[-3,.127],[-1.88,.081],[-1.16,.047],[-.51,.061],[-.05,-.059],[.166,-.074],[.53,.134],[.89,.077],[1.31,.145],[2,.112],[2.85,.115]]),
    glance:keys(q,[[-3,.8],[-1.78,.27],[-.99,-.5],[-.64,.067],[-.3,-1.35],[.175,-1.45],[.48,.81],[1.76,.76],[2.8,.64]]),
    lid:Math.max(windowed(q,-2.09,-2.015,-1.99,-1.89),windowed(q,.19,.255,.284,.365),windowed(q,2.51,2.59,2.63,2.752)),
    lift:keys(reply,[[-3,-1.206],[-.84,-1.166],[.005,-1.19],[.61,-.077],[.91,-.136],[1.24,-.034],[1.60,-.112],[1.95,-.059],[2.96,-1.133],[3.61,-1.181]]),
    wave:keys(reply,[[-3,-.14],[.32,-.061],[.704,.17],[1.034,-.259],[1.38,.194],[1.714,-.27],[2.091,.122],[2.89,-.047],[3.47,-.129]])
  }
}
