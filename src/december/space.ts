// World axes are right, down, and towards the camera. Points on the
// far side of a hinge are carried by their parent frame before projection.
import {type C,type Point,type Ink,pen,tint,line} from './stage.ts'
export type V=[number,number,number]
export type Map3=(x:number,y:number,z:number)=>V
export type Project=(x:number,y:number,z:number)=>Point
export const cameraDistance=1720
export function transform(turn:number,pitch:number,roll=0,x=0,y=0,z=0):Map3{
  const a=Math.cos(turn),b=Math.sin(turn),d=Math.cos(pitch),e=Math.sin(pitch)
  const f=Math.cos(roll),g=Math.sin(roll)
  return (u,v,w)=>{
    const h=a*u+b*w,k=a*w-b*u,j=d*v-e*k
    return [f*h-g*j+x,g*h+f*j+y,d*k+e*v+z]
  }
}
export function lens(frame:Map3):Project{
  return (u,v,w)=>{
    const [x,y,z]=frame(u,v,w)
    const s=cameraDistance/(cameraDistance-z)
    return [x*s,y*s]
  }
}
export function plane(p:Project,x:number,y:number,z:number,w:number,h:number):Point[]{
  return [p(x,y,z),p(x+w,y,z),p(x+w,y+h,z),p(x,y+h,z)]
}
export function faces([a,b,d]:Point[]){
  return (b[0]-a[0])*(d[1]-a[1])>(b[1]-a[1])*(d[0]-a[0])
}
export function shade(c:C,points:Point[],...colors:string[]){
  return tint(c,...points[0],...points[2],...colors)
}
export function box(c:C,p:Project,x:number,y:number,z:number,w:number,h:number,d:number,
  front:Ink|string[],top:Ink='#f8db95',side:Ink='#81422d',lw=2,ink='#201d29'){
  const f=plane(p,x,y,z,w,h),b=plane(p,x,y,z-d,w,h)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const points=[b[i],b[j],f[j],f[i]]
    if(faces(points))pen(c,points,i===0?top:side,lw,ink)
  }
  const face=faces(f)?f:b
  pen(c,face,Array.isArray(front)?shade(c,face,...front):front,lw,ink)
  if(lw)line(c,face[0],face[1],lw*.54,'#fff6b777')
  return face
}
export function seamless(c:C,a:Point,b:Point,d:Point,w:number,h:number){
  c.transform((b[0]-a[0])/w,(b[1]-a[1])/w,(d[0]-a[0])/h,(d[1]-a[1])/h,...a)
}
