import {BufferGeometry,Vector3,Float32BufferAttribute,Points,ShaderMaterial,OneFactor,ZeroFactor,CustomBlending} from 'three'
import {rand} from '../stage/math.ts'
import {Swim} from './swim.ts'
import {hits} from './cues.ts'
import type {Pt} from './route.ts'
import type {Stage} from './night.ts'

const start=hits.breach[0],fps=30

// Sample only once on construction. An emission date belongs to the
// moving patch of skin that lifted it. A detached bead inherits some
// momentum, then falls under gravity independent of the animal's pose.
export function release(sky:BufferGeometry){
  const poses=Array.from({length:4*fps+1},(_,i)=>new Swim().pose(start+i/fps))
  const {position,normal,guide,seed}=sky.attributes
  const sources:number[]=[],launches:number[]=[],kinds:number[]=[]
  const a=new Vector3(),b=new Vector3(),n=new Vector3()
  const loc=new Vector3(),velocity=new Vector3(),prev=new Vector3()
  for(let i=0;i<position.count;i++){
    const part=guide.getX(i),joint=guide.getW(i)
    const p:Pt=[position.getX(i),position.getY(i),position.getZ(i)]
    const x=seed.getX(i),y=seed.getY(i),z=seed.getZ(i),w=seed.getW(i)
    const delayed=x>.662
    if(!delayed&&part>0&&p[0]<-.76)continue
    if(delayed&&part===0&&Math.hypot(p[0]-3.84,p[1]-.41)<.59)continue
    let j=0,l=poses.length-1
    while(l>j+1){
      const mid=(j+l)>>1
      if(poses[mid].send(a,p,joint).y<0)j=mid
      else l=mid
    }
    poses[j].send(a,p,joint)
    poses[l].send(b,p,joint)
    if(b.y<0||a.y>0)continue
    const cross=j-a.y/(b.y-a.y)
    const delay=delayed?.11+1.22*z**1.61:0
    const frame=Math.min(poses.length-1.001,cross+delay*fps)
    const at=Math.floor(frame)
    poses[at].send(a,p,joint)
    poses[at+1].send(b,p,joint)
    loc.copy(a).lerp(b,frame-at)
    velocity.subVectors(b,a).multiplyScalar(fps)
    n.fromBufferAttribute(normal,i).transformDirection(poses[at].bones[Math.round(joint)])
    if(delayed){
      velocity.multiplyScalar(.339+.45*y)
      velocity.addScaledVector(n,1.44+.93*rand(29+i))
      velocity.y-=.64+2.19*rand(i+507)
      loc.addScaledVector(n,.021)
    }else{
      const broad=Math.sin(p[2]*7.87+Math.sin(p[0]*2.49))+Math.cos(p[0]*7.6+guide.getZ(i))
      const lift=3.63+Math.max(0,velocity.y)*.246+.893*broad+5.66*z*z
      n.y=0
      n.normalize()
      velocity.multiplyScalar(.181)
      velocity.addScaledVector(n,2.5+4.17*y+1.4*broad)
      velocity.y=lift*(w<.1?1.202:1)
      loc.y=0
    }
    prev.copy(velocity).multiplyScalar(.11).add(loc)
    if(prev.y<0)continue
    // Spray at the waterline, fine suspended mist, and long, thin
    // strands dripping off the shoulders and flukes.
    const kind=delayed?2:w>.922?0:1
    const d=kind===0?.47+1.29*y:kind===1?.028+.146*w**3:.031+.133*w**3
    const lifetime=kind===0?.38+.671*z:delayed?.461+1.96*w:1.621+.58*x
    sources.push(loc.x,loc.y,loc.z)
    launches.push(velocity.x,velocity.y,velocity.z,start+frame/fps)
    kinds.push(d,kind,lifetime,rand(i*81.79+24))
  }
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute(sources,3))
  shape.setAttribute('movement',new Float32BufferAttribute(launches,4))
  shape.setAttribute('style',new Float32BufferAttribute(kinds,4))
  return shape
}

const vertexShader=/* glsl */`
uniform float time;
uniform float low;
uniform vec2 screen;
uniform float reflected;
attribute vec4 movement;
attribute vec4 style;
varying vec3 col;
varying vec4 smear;
varying float mist;
void main(){
  float age=time-movement.w;
  float t=age/style.z;
  float k=style.w;
  float spray=step(.5,style.y);
  mist=1.-spray;
  if(age<0.||t>=1.||(low>.5&&k>.21)){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;
  }
  float drag=.147+.119*k;
  float f=age*(1.-.5*drag*age);
  vec3 speed=movement.xyz;
  vec3 centre=position+speed*f;
  centre.y-=4.905*age*age;
  speed=movement.xyz*(1.-drag*age);
  speed.y-=9.81*age;
  vec4 p=viewMatrix*vec4(centre,1.);
  if(centre.y<0.||p.z>-.16){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;
  }
  float fade=smoothstep(0.,.092,age)*(1.-smoothstep(.41,1.,t))*smoothstep(.16,2.54,-p.z);
  float blink=sin(14.67*age+33.165*k);
  float amplitude=.136+.288*k+.235*pow(max(0.,blink),3.);
  vec3 cool=mix(vec3(.211,.481,.791),vec3(.704,.921,.962),k);
  vec3 tint=mix(cool,vec3(1.,.783,.489),smoothstep(.943,.988,k));
  vec3 vel=mat3(viewMatrix)*speed;
  vec2 proj=vel.xy-p.xy*(vel.z/p.z);
  vec2 axis=normalize(proj+vec2(.0001));
  float d=style.x*(1.+age*mist*1.854);
  float pix=screen.y*.5*projectionMatrix[1][1]/(-p.z)*mix(1.,.5,reflected);
  float streak=length(proj)*spray*(style.y>1.5?.029:.014)*(.67+.63*k);
  float size=clamp((d+streak)*pix,1.6,234.);
  float coverage=min(1.,d*pix*.653);
  smear=vec4(axis,size/max(1.45,d*pix),k);
  col=tint*fade*coverage*mix(.048,amplitude,spray);
  if(style.y>1.5)col*=.819;
  gl_PointSize=size;
  gl_Position=projectionMatrix*p;
}`
const fragmentShader=/* glsl */`
varying vec3 col;
varying vec4 smear;
varying float mist;
void main(){
  vec2 v=gl_PointCoord*vec2(2.,-2.)-vec2(1.,-1.);
  if(dot(v,v)>1.)discard;
  float a=dot(v,smear.xy);
  float b=dot(v,vec2(-smear.y,smear.x))*smear.z;
  float r=a*a+b*b;
  float opacity=exp(-5.*r);
  if(mist<.5){
    opacity*=.681;
    opacity+=.836*exp(-14.*r);
  }
  gl_FragColor=vec4(col*opacity,0.);
}`

export class Spray{
  readonly effect:Points
  constructor(stage:Stage,sky:BufferGeometry){
    this.effect=new Points(release(sky),new ShaderMaterial({vertexShader,fragmentShader,uniforms:stage.uniforms,
      depthTest:true,depthWrite:false,transparent:true,blending:CustomBlending,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor}))
    this.effect.frustumCulled=false
    this.effect.renderOrder=23
    stage.scene.add(this.effect)
  }
  draw(t:number){this.effect.visible=t>=start&&t<start+6.5}
}
