import {Matrix3} from 'three'

// The room in metres, as art/ending/dawn/room.json has it: X to the right along the back
// wall, Y towards us is less than nothing, Z up from the desk. And the eye that sees it in
// the thousand units of the painting.
type P=readonly [x:number,y:number,z:number]
export const seen={f:1211,cx:483,horizon:44.6,eye:[0,-1.6375,.45] as P,right:[.8127,-.5827,0] as P,ahead:[.5827,.8127,0] as P,wall:1.6212,pane:1.6662,
  // Where the sun stands at the end, beyond the edge of the picture.
  sun:[1645,-439] as const}
// The window: from, to, lowest and highest glass. Its bars: upright (0) or across (1), where, how wide.
export const glass=[-1.21,-.13,.08,1.45] as const
export const bars:readonly (readonly [across:0|1,at:number,wide:number])[]=[[0,-.47,.022],[0,-.85,.022],[1,.37,.018],[1,.74,.018],[1,1.11,.018]]

// From a place on a level or upright plane, o+a*u+b*v, to where one sees it. Its third
// part is how far away that is.
export function plane(o:P,u:P,v:P){
  const {f,cx,horizon,eye,right,ahead}=seen,dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const at=(d:P)=>{const z=dot(d,ahead);return [cx*z+f*dot(d,right),horizon*z-f*d[2],z]},[A,B,C]=[u,v,[o[0]-eye[0],o[1]-eye[1],o[2]-eye[2]] as P].map(at)
  return new Matrix3().set(A[0],B[0],C[0],A[1],B[1],C[1],A[2],B[2],C[2])
}
export const desk=plane([0,0,0],[1,0,0],[0,1,0]),pane=plane([seen.pane,0,0],[0,1,0],[0,0,1])
// A flat sheet of w by h whose corners are seen at these four places, from the upper left
// one around: from a place on the sheet to where one sees it.
export function sheetAt(w:number,h:number,[a,b,c,d]:readonly (readonly [number,number])[]){
  const x1=b[0]-c[0],y1=b[1]-c[1],x2=d[0]-c[0],y2=d[1]-c[1],x3=a[0]-b[0]+c[0]-d[0],y3=a[1]-b[1]+c[1]-d[1],n=x1*y2-x2*y1
  const g=(x3*y2-x2*y3)/n,k=(x1*y3-x3*y1)/n
  return new Matrix3().set((b[0]-a[0]+g*b[0])/w,(d[0]-a[0]+k*d[0])/h,a[0],(b[1]-a[1]+g*b[1])/w,(d[1]-a[1]+k*d[1])/h,a[1],g/w,k/h,1)
}
export function through(m:Matrix3,x:number,y:number):[number,number]{
  const e=m.elements,z=e[2]*x+e[5]*y+e[8]
  return [(e[0]*x+e[3]*y+e[6])/z,(e[1]*x+e[4]*y+e[7])/z]
}
