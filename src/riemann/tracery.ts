import {type Vec,delta} from './origami.ts'
import {TAU,mix} from '../overture/paint.ts'
import {finish} from '../overture/steps.ts'

// Andrew Sutherland's count of the files in the original Lean submission.
// One sample for every file, distributed by length, never a random subset.
export const fileCount=175187
export const windowRadius=41.5
type Span={a:Vec,b:Vec,warm:number,length:number}
type Curve=(u:number)=>Vec
type Axis=(x:number,y:number,z?:number)=>Vec
const radial=(angle:number,z:number):Axis=>{
  const s=Math.sin(angle),c=Math.cos(angle)
  return (u,v,w=0)=>[u*c+v*s,v*c-u*s,z+w]
}

// The flying ribs, lanterns, gables and shafts are in world space.
// The only opaque surface is the rosette. The light can be read through
// several different depths, like stars seen through a piece of lace.
function architecture(){
  const spans:Span[]=[]
  function join(a:Vec,b:Vec,warm:number){
    const length=Math.hypot(...delta(a,b))
    if(length>1e-5)spans.push({a,b,warm,length})
  }
  function curve(f:Curve,n=20,heat=.16){
    let a=f(0)
    for(let i=1;i<=n;i++){
      const b=f(i/n)
      join(a,b,heat);a=b
    }
  }
  function wire(path:Vec[],heat=.19){
    for(let i=1;i<path.length;i++)join(path[i-1],path[i],heat)
  }
  function circle(O:Axis,x:number,y:number,r:number,warm=.86,z=0){
    curve(u=>O(x+r*Math.sin(TAU*u),y+r*Math.cos(TAU*u),z),36,warm)
  }
  function foil(O:Axis,x:number,y:number,r:number){
    circle(O,x,y,r)
    for(let i=0;i<4;i++){
      const a=TAU*i/4
      circle(O,x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.39,.37)
    }
  }
  function arch(O:Axis,x:number,bottom:number,y:number,r:number,h:number,warm=.3,z=0){
    for(const s of [-1,1]){
      if(y>bottom)join(O(x+s*r,bottom,z),O(x+s*r,y,z),warm)
      curve(u=>O(x+s*r*(1-u*u),y+h*(1.49*u-.49*u*u),z),18,warm)
    }
  }
  function lancets(O:Axis,x:number,low:number,y:number,w:number,h:number){
    arch(O,x,low,y,w,h,.32)
    arch(O,x,low,y,w*.9,h*.89,.94,-.38)
    const a=w*.38
    for(const s of [-1,1])arch(O,x+s*(w*.422),low,y-1.2*a,a,1.94*a,.31)
    foil(O,x,y+h*.427,w*.325)
  }
  function crown(O:Axis,x:number,y:number,r:number,h:number,z:number){
    for(const sign of [-1,1]){
      const d=r*sign
      wire([O(x+d,y,z),O(x+d*.66,y+h*.16,z),O(x+d*.56,y+h*.52,z),
        O(x+d*.41,y+h*.59,z),O(x,y+h,z)],.78)
    }
    join(O(x,y,z),O(x,y+1.12*h,z),.46)
  }
  function belt(x:number,z:number,r:number,y:number,heat:number){
    curve(u=>[x+r*Math.sin(TAU*u),y,z+r*Math.cos(TAU*u)],28,heat)
  }
  function needle(x:number,z:number,base:number,top:number,r:number,h:number,n:number){
    const y=top-h
    for(let i=0;i<n;i++){
      const a=TAU*i/n,dx=Math.sin(a)*r,dz=Math.cos(a)*r
      const q=(y:number,d:number):Vec=>[x+d*dx,y,z+d*dz]
      wire([q(base,1),q(y-r*4,1),q(y-r*3.6,.76),q(y-.27*r,.76),
        q(y,1.11),q(y+.3*r,.89),q(y+h*.95,.036)],i%2?.78:.26)
      if(i%2===0&&n>4)wire([q(y-r*3.6,1.08),q(y-.5*r,1.08),q(y+h*.27,1.1),q(y-.5*r,.84)],.51)
    }
    for(const [height,w] of [[y-3.89*r,1.16],[y,1.09],[y+h*.16,.76],[y+h*.93,.13]])belt(x,z,r*w,height,.88)
    join([x,y,z],[x,top+r,z],.84)
  }
  function link(s:number,x0:number,x1:number,y:number,lo:number,z:number){
    const O:Axis=(u,v,w=0)=>[s*u,v,w+z]
    for(const j of [0,3.4,7.1])curve(u=>O(mix(x0,x1,u),mix(y,lo,u)+j+14*u*(1-u)),16,j===0?.73:.21)
    curve(u=>O(mix(x0,x1,Math.sin(u*Math.PI*.5)),mix(y-3,lo-46,1-Math.cos(u*Math.PI*.5))),24,.44)
    for(let i=1;i<13;i++){
      const u=i/13,x=mix(x0,x1,u),v=mix(y,lo,u)+14*u*(1-u)
      join(O(x,v),O(x,v+6.94),.84)
    }
  }
  const O=radial(0,0)
  for(const [r,z] of [[41.5,0],[43,-1.6],[44.1,-1.32],[47,-2.1],[52,-2.4]])
    circle(O,0,0,r,.78,z)
  for(let i=0;i<36;i++){
    const a=radial(TAU*i/36,-2.28)
    arch(a,0,44.1,46.4,3.27,5.45,.47)
    if(!(i%3))circle(a,0,47.86,1.76)
  }
  for(let i=0;i<4;i++)arch(O,0,-54,3,54+i*3,83+5.4*i,.48+(i%2)*.34,-4-i*1.05)
  foil(O,0,66,10.6)
  needle(0,11,90,174,8.18,54,8)
  lancets(O,0,-199,-118,29.48,49)
  for(let i=0;i<3;i++)arch(O,0,-195,-119,34.58+i*3,53+5*i,.6,-4-i)
  for(const sign of [-1,1]){
    const S:Axis=(x,y,z=0)=>[x*sign,y,z]
    wire([S(66,26,-8),S(65,75,-8),S(0,124,-8)],.86)
    wire([S(63,24,-7),S(61,70,-7),S(0,116,-7)],.4)
    for(let i=1;i<17;i++){
      const x=i*3.85
      join(S(x,124-x*.754,-8),S(x,116-x*.754,-8),.8)
    }
    for(let i=0;i<7;i++)arch(S,i*9.23+4.6,-51,-49,4.32,7.85,.55,-6.44)
    for(const y of [-53,-58,-61,-164,-171,-192,-197])join(S(0,y,-7),S(75,y,-7),.78)
    for(const x of [47,57]){
      for(const y of [-176,-125])arch(S,x,y,y+32,4.32,11,.29,-5)
      crown(S,x,-101,5,29,-6)
    }
    needle(69*sign,-6,-242,156,8.32,68,8)
    needle(124*sign,9,-194,99,7.12,61,7)
    needle(186*sign,25,-263,52,7.03,52,7)
    needle(254*sign,61,-197,32,6.7,47,6)
    for(let row=0;row<3;row++){
      const x=[69,124,186,254][row],y=[64,20,-28][row],x2=[124,186,254][row],z=[0,15,42][row]
      link(sign,x,x2,y,y-46,z)
      link(sign,x,x2,y-52,y-92,z)
      const stage:Axis=(a,b,d=0)=>[a*sign,b,z+d+10]
      lancets(stage,(x+x2)/2,-201,y-134,(x2-x)*.34,36)
      for(const j of [0,6,20])join(stage(x,y-185-j),stage(x2,y-185-j),.7)
    }
    // Staggered buttresses flank the aisle. Each pair of ribs meets
    // directly overhead, far above the camera's trajectory.
    for(let i=0;i<7;i++){
      const x=78+i*4.8,z=-12-37*i,h=47-i*4.35
      const pier:Axis=(a,b,d=0)=>[sign*(x+d-.13*a),b,z+a]
      needle(x*sign,z,-155,h+34,4.27,38,4)
      for(const y of [h-19,h-63,h-107,h-151]){
        arch(pier,-18.5,y-51,y-29,18.5,28,.52)
        arch(pier,-18.5,y-42,y-29,15.8,25,.22)
        wire([pier(-37,y+1),pier(0,y+1),pier(0,y+5),pier(-37,y+5)],.74)
      }
      const e=101+i*1.66
      for(const d of [0,3.41])curve(u=>[sign*x*(1-u*u),mix(h-15,e,1.34*u-.34*u*u),z+d],27,.71)
      for(const d of [-1,0])wire([[x*sign,-79+d*6,z],[(x+4.8)*sign,-79+d*6,z-37]],.63)
      needle(sign*(x+51),z+11,-164,75-i*4,3.82,35,4)
      link(sign,x,x+51,h-22,12-i*4-16,z+4)
    }
  }
  return spans
}
export type Stars={xyz:Float32Array,seed:Float32Array,heat:Float32Array,order:Float32Array}
export const lattice=()=>finish(tracing())
// A few thousand lights a step, for a film that plays another scene meanwhile.
export function* tracing():Generator<void,Stars>{
  const spans=architecture()
  yield
  const length=spans.reduce((n,s)=>n+s.length,0)
  const n=fileCount
  const xyz=new Float32Array(n*3),seed=new Float32Array(n),heat=new Float32Array(n),order=new Float32Array(n)
  let first=0,index=0,state=18592026
  function next(){
    state=state^state<<13
    state^=state>>>17
    state^=state<<5
    return (state>>>0)/4294967296
  }
  for(let i=0;i<n;i++){
    if(i&&i%32768===0)yield
    const d=(i+.5)*length/n
    while(index<spans.length-1&&d>=first+spans[index].length){
      first+=spans[index].length;index++
    }
    const {a,b,warm,length:len}=spans[index],f=(d-first)/len
    const q=next(),scatter=q>.883?6*(q-.883)*2.2:q*q*.54
    const x=mix(a[0],b[0],f),y=mix(a[1],b[1],f),z=mix(a[2],b[2],f)
    xyz[i*3]=x+scatter*(next()-.5)
    xyz[i*3+1]=y+scatter*(next()-.5)
    xyz[i*3+2]=z+scatter*(next()-.5)
    heat[i]=warm;seed[i]=next()
    order[i]=Math.sqrt(x*x+y*y+z*z*.95*.95)
  }
  return {xyz,seed,heat,order}
}
