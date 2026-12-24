import type {View} from '../station.ts'
import {centre} from './city.ts'
import {sat,smooth} from './time.ts'

// The one camera of `year` and `names`, in seconds of `year`.
type Key=readonly [t:number,x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number]
const wide:Key[]=[
  [-2,.3,1.8,7,0,2.5,-10,42],
  [0,.25,1.9,3.6,0,2.55,-10,42],
  [1.6,.05,2.1,1.9,0,2.7,-9,42],
  [2.6,-.1,2.5,1.5,0,2.9,-10,42],
  [3.6,1.4,9,4.5,0,2.4,-32,42],
  [4.8,6,19.5,17,2,3,-50,42],
  // One slow swing on the arc around the lake while the address is read. The
  // camera turns about the sign, so the type stands still in the picture.
  [6.4,9.5,25.5,24.5,3.7,7,centre,42],
  [11.8,-8.5,27.5,24.5,-3.3,7,centre,42],
  [13.4,-7.5,17,5,-2.5,4.6,centre,43],
  [16,-5.5,16,2.5,-1.5,4.6,centre,43],
  [18.4,-1,16.5,4,.5,5,centre,43],
  [20.8,3.5,20,15,0,6.2,centre,43],
  [22.6,2,24,21,0,6.5,centre,43],
  [23.9,0,46,-13,0,-2.5,centre,44],
  [25.2,0,42,-13,0,-1.5,centre,44],
  [26.9,0,22,2,0,4.2,centre,44],
  [28.2,0,5.5,-12,0,6.5,centre,45],
  [30.6,0,3.3,-20,0,6.7,-52,42],
  [90,0,3.3,-20,0,6.7,-52,42]
]
const tall:Key[]=[
  [-2,-.8,2.0,6.5,-3.2,2.9,-9,60],
  [0,-1.1,2.2,2.2,-3.7,2.9,-8,60],
  [1.6,-1.4,2.4,.1,-4.0,2.95,-7.45,60],
  [2.6,-1.3,2.9,-.3,-3.4,3.1,-8.6,60],
  [3.6,.6,11,6,-.5,2,-32,60],
  [4.8,4,30,20,1.4,4,-48,59],
  [6.4,7,45,25,2.6,10,centre,58],
  [11.8,-6.5,47.5,25,-2.4,10,centre,58],
  [13.4,-6,30,9,-3.5,6,centre,58],
  [16,-4.5,28,6,-2.5,6,centre,58],
  [18.4,-1,29,7,0,6.5,centre,58],
  [20.8,3,36,19,0,8,centre,58],
  [22.6,2,40,28,0,8,centre,58],
  [23.9,0,72,4,0,-2,centre,58],
  [25.2,0,64,4,0,-1,centre,58],
  [26.9,0,30,26,0,4,centre,58],
  [28.2,0,6.5,-4,0,10,centre,60],
  [30.6,0,3.9,-20,0,9.6,-52,58],
  [90,0,3.9,-20,0,9.6,-52,58]
]
// A smooth way through all keys: slopes as in a monotone spline, so that the
// camera never swings past a place where it should rest.
function track(keys:readonly Key[],k:number,t:number){
  let i=1;while(i<keys.length-1&&t>keys[i][0])i++
  const slope=(j:number)=>{
    if(j<=0||j>=keys.length-1)return 0
    const a=(keys[j][k]-keys[j-1][k])/(keys[j][0]-keys[j-1][0]),b=(keys[j+1][k]-keys[j][k])/(keys[j+1][0]-keys[j][0])
    if(a*b<=0)return 0
    const m=(a+b)/2;return Math.sign(m)*Math.min(Math.abs(m),2.2*Math.abs(a),2.2*Math.abs(b))
  }
  const [a,b]=[keys[i-1],keys[i]],long=b[0]-a[0],s=sat((t-a[0])/long),s2=s*s,s3=s2*s
  return a[k]*(2*s3-3*s2+1)+slope(i-1)*long*(s3-2*s2+s)+b[k]*(3*s2-2*s3)+slope(i)*long*(s3-s2)
}
export function look(t:number,ratio:number):View{
  // Between an upright phone and a wide screen the two ways mix.
  const k=sat((ratio-.7)/(1.45-.7)),keys=[tall,wide].map(list=>[1,2,3,4,5,6,7].map(i=>track(list,i,t)))
  const v=keys[0].map((a,i)=>a+(keys[1][i]-a)*k)
  const far=Math.hypot(v[0]-v[3],v[1]-v[4],v[2]-v[5])
  return {position:[v[0],v[1],v[2]],target:[v[3],v[4],v[5]],fov:v[6],focus:t<4?Math.min(far,(v[2]+7.4)/Math.max(.2,(v[2]-v[5])/far)*(1+smooth(3.1,4,t)*4)):far,blur:.3+.2*(1-smooth(3,3.8,t))+.18*smooth(27.2,28.8,t)}
}
// Where a sign has to stand so that it lies at this spot of the picture at `t`.
export function spot(t:number,ratio:number,[sx,sy]:readonly [number,number],depth:number,wide:number){
  const {position:p,target:q,fov}=look(t,ratio)
  const a=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=Math.hypot(...a as [number,number,number]),d=a.map(v=>v/n)
  const flat=Math.hypot(d[0],d[2]),r=[-d[2]/flat,0,d[0]/flat],u=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]]
  const g=Math.tan(fov*Math.PI/360),x=(sx*2-1)*g*ratio,y=(1-sy*2)*g
  const ray=[0,1,2].map(i=>d[i]+r[i]*x+u[i]*y)
  const k=depth/(ray[0]*d[0]/flat+ray[2]*d[2]/flat)
  // Its size there, so that it fills `wide` of the picture's width.
  const size=wide*2*g*ratio*k
  return {at:[p[0]+ray[0]*k,p[1]+ray[1]*k,p[2]+ray[2]*k] as [number,number,number],size,turn:Math.atan2(-d[0],-d[2])}
}
