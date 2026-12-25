import {ease,mix} from '../../overture/paint.ts'
import {size} from './page.ts'

// The room in metres, as in art/ending/dawn/room.json: X along the back wall to the
// right, Y into the room's back wall (wall at 0, we are at Y<0), Z up from the desk.
// One camera sees all of it, from the first picture of the desk to the last of the
// page. The paintings are what it sees from its first place.
export type Spot=readonly [number,number,number]
export type M3=readonly number[] // row by row
// `at`: where it stands. heading: from the back wall's normal to the right; pitch: how
// far it looks down. f, x, y: focal length and the middle of the lens, in the frame.
export type Camera={at:Spot,heading:number,pitch:number,f:number,x:number,y:number}
const rad=Math.PI/180
export const first={at:[0,-1.637,.45],heading:35.64*rad,f:1211,x:483,y:44.6} as const
export const desk={front:-.79,side:1.62} as const

export function mul(a:M3,b:M3):M3{
  return [0,1,2].flatMap(i=>[0,1,2].map(j=>a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]))
}
export function invert([a,b,c,d,e,f,g,h,i]:M3):M3{
  const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,k=1/(a*A+b*B+c*C)
  return [A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(v=>v*k)
}
export const to=(m:M3,x:number,y:number):readonly [number,number]=>{const z=m[6]*x+m[7]*y+m[8];return [(m[0]*x+m[1]*y+m[2])/z,(m[3]*x+m[4]*y+m[5])/z]}
// As WebGL wants it: column by column.
export const columns=(m:M3)=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]
export const flat=(m:DOMMatrix):M3=>[m.a,m.c,m.e,m.b,m.d,m.f,0,0,1]

// Right, down and ahead, as the camera has them.
export function axes({heading:a,pitch:b}:Camera):readonly [Spot,Spot,Spot]{
  const s=Math.sin(a),k=Math.cos(a),S=Math.sin(b),K=Math.cos(b)
  return [[k,-s,0],[-s*S,-k*S,-K],[s*K,k*K,-S]]
}
const dot=(a:Spot,b:Spot)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function see(camera:Camera,p:Spot):readonly [number,number,number]{
  const d:Spot=[p[0]-camera.at[0],p[1]-camera.at[1],p[2]-camera.at[2]],[r,n,f]=axes(camera),z=dot(f,d)
  return [camera.x+camera.f*dot(r,d)/z,camera.y+camera.f*dot(n,d)/z,z]
}
// A plane with its own two axes, as the camera sees it: from the plane to the frame.
export function plane(camera:Camera,o:Spot,u:Spot,v:Spot):M3{
  const d:Spot=[o[0]-camera.at[0],o[1]-camera.at[1],o[2]-camera.at[2]],[r,n,f]=axes(camera)
  const row=(a:Spot,k:number)=>[u,v,d].map(q=>camera.f*dot(a,q)+k*dot(f,q))
  return [...row(r,camera.x),...row(n,camera.y),dot(f,u),dot(f,v),dot(f,d)]
}
// The pad: a true rectangle, turned towards his stool. Its middle, its width and how far.
export const pad=(phone:boolean)=>phone?{x:.385,y:-.555,w:.17,turned:24*rad}:{x:.385,y:-.555,w:.25,turned:24*rad}
// From the page's own units to metres on the desk.
export function onDesk(phone:boolean):M3{
  const {x,y,w,turned}=pad(phone),[W,H]=size(phone),s=w/W,k=s*Math.cos(turned),n=s*Math.sin(turned)
  return [k,n,x-k*W/2-n*H/2,n,-k,y-n*W/2+k*H/2,0,0,1]
}
const level=(c:Camera)=>plane(c,[0,0,0],[1,0,0],[0,1,0])
export const board=(c:Camera,phone:boolean)=>mul(level(c),onDesk(phone))

// Its first place, and what of its picture is in the frame: `eye` of room.ts.
export function standing(eye:{k:number,x:number,y:number},w:number,h:number):Camera{
  return {at:first.at,heading:first.heading,pitch:0,f:first.f*eye.k,x:w/2+(first.x-eye.x)*eye.k,y:h/2+(first.y-eye.y)*eye.k}
}
// Straight above the pad. `paper` says where the page lies in the frame.
const high=1.1
export function hanging(paper:DOMMatrix,phone:boolean):Camera{
  const {x:X,y:Y,w:wide,turned}=pad(phone),[W,H]=size(phone),scale=Math.hypot(paper.a,paper.b)*W/wide
  const middle=paper.transformPoint({x:W/2,y:H/2})
  return {at:[X,Y,high],heading:-Math.atan2(paper.b,paper.a)-turned,pitch:Math.PI/2,f:scale*high,x:middle.x,y:middle.y}
}
// How far the camera is on its way: first the pad only grows, and he leaves the frame at
// its side; then the view tips over it. Back up it does the same the other way round.
export type Way={size:number,swing:number}
export function way(t:number,from:number,until:number,up=false):Way{
  const part=(a:number,b:number)=>ease(mix(from,until,a),mix(from,until,b),t)
  return up?{size:1-part(.16,1),swing:1-part(0,.52)}:{size:part(0,.84),swing:part(.48,1)}
}
// From one place to the other. The pad leads: its middle and its size go evenly from
// the one picture to the other, whatever the lens has to do for it.
export function flight(a:Camera,b:Camera,{size:z,swing:v}:Way,phone:boolean,w:number,h:number):Camera{
  if(z<=0&&v<=0)return a
  if(z>=1&&v>=1)return b
  const {x:X,y:Y}=pad(phone),spot:Spot=[X,Y,0],over=.55
  const at=[0,1,2].map(i=>(1-v)**2*a.at[i]+2*v*(1-v)*(mix(a.at[i],b.at[i],over)+(i===2?.10:0))+v*v*b.at[i]) as unknown as Spot
  const c:Camera={at,heading:mix(a.heading,b.heading,ease(.1,1,v)),pitch:mix(a.pitch,b.pitch,v),f:1,x:0,y:0}
  const large=(q:Camera)=>{const d=.001,m=see(q,spot),n=see(q,[X+d,Y,0]),o=see(q,[X,Y+d,0]);return Math.sqrt(Math.abs((n[0]-m[0])*(o[1]-m[1])-(n[1]-m[1])*(o[0]-m[0])))/d}
  const from=large(a),until=large(b),now=from*(until/from)**z,far=Math.abs(until/from-1)>1e-9?(1/now-1/from)/(1/until-1/from):z
  const f=now/large(c),here=see({...c,f},spot),p=see(a,spot),q=see(b,spot),place=(i:0|1,m:number)=>m+mix((p[i]-m)/from,(q[i]-m)/until,far)*now-here[i]
  return {...c,f,x:place(0,w/2),y:place(1,h/2)}
}
