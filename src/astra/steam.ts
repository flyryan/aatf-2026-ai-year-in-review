import {BufferGeometry,BufferAttribute,Points,ShaderMaterial,DynamicDrawUsage,CustomBlending,
  OneFactor,SrcAlphaFactor,OneMinusSrcAlphaFactor,ZeroFactor} from 'three'
import {TAU,smooth,rand} from '../stage/math.ts'
import {trackZ,rail,speed,type Pt} from './route.ts'
import {wheelRadius} from './streamliner.ts'
import type {Stage} from './night.ts'

export const turn=TAU*wheelRadius(2)/speed
export const valve=15.87
const life=1.91,count=338,samples=count/life
const vent:Pt=[0,4.312,5.205]

// An exhaust pulse for each turn of the driving wheels, starting at the
// whistle. The parcel initially inherits the train's full velocity. It
// slows in the air, so the tail of the plume hangs over the coaches.
export function steam(start:number,age:number,k:number){
  const phase=TAU*(start-16)/turn
  const puff=(.5+.5*Math.cos(phase))**3
  const whistle=smooth(valve,valve+.066,start)*(1-smooth(valve+.14,valve+.56,start))
  const a=rand(7*k),b=rand(139*k),c=rand(5*k)
  const w=.113+.75*age
  const lift=1-Math.exp(-age*4)
  const height=1.45*age+(.581+.341*puff+.701*whistle)*lift
  const drag=.136*(1-Math.exp(-age/.136))
  const x=vent[0]+w*(.62*Math.sin(12.7*start+age)+1.31*(a-.5))-.32*age
  const y=rail+vent[1]+height+(b-.5)*w*1.27*lift-.047*(1-lift)
  const z=trackZ(start)+vent[2]-speed*drag+.348*(c-.5)*lift
  const diameter=.529+.212*a+(2.13+1.97*c)*age+.641*whistle*lift
  const strength=(.052+.063*puff+.107*whistle)*(.54+.61*b)
  const coverage=smooth(.0,.026,age)*(1-smooth(.09,life,age))*(.832+2.81*Math.exp(-8.2*age))
  const pressure=(.53+.47*smooth(15.81,16.08,start))*(1-smooth(35.6,36.92,start))
  return {x,y,z,diameter,density:coverage*strength*pressure}
}

const vertexShader=/* glsl */`
uniform vec2 screen;
attribute vec4 layer;
varying vec4 cloud;
varying float distanceToEye;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  distanceToEye=max(.1,-p.z);
  gl_PointSize=max(1.,layer.x*.5*screen.y*projectionMatrix[1][1]/distanceToEye);
  cloud=layer;
}`
const fragmentShader=/* glsl */`
uniform sampler2D paper;
uniform float reflected;
varying vec4 cloud;
varying float distanceToEye;
float grit(vec2 d){
  return texture2D(paper,d/256.).r-.5;
}
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  p.y*=1.-reflected*2.;
  float d=dot(p,p);
  if(d>=1.)discard;
  float spin=cloud.w;
  float s=sin(spin),c=cos(spin);
  vec2 q=mat2(c,-s,s,c)*p;
  float grain=grit(q*2.94+cloud.z)+.396*grit(q*7.16+cloud.z)+.134*grit(q*24.91+cloud.z);
  float f=(1.-d)*(1.-d)*clamp(.627+grain,.0,1.);
  vec3 day=mix(vec3(.348,.464,.633),vec3(1.187,1.121,1.159),.442-.481*p.y+.51*grain);
  float a=cloud.y*f*(1.-smoothstep(23.,105.,distanceToEye)*.784);
  gl_FragColor=vec4(day,a);
}`

export class Plume{
  private points:Points
  private pos:BufferAttribute
  private cloud:BufferAttribute
  constructor(stage:Stage){
    const g=new BufferGeometry()
    this.pos=new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage)
    this.cloud=new BufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage)
    g.setAttribute('position',this.pos)
    g.setAttribute('layer',this.cloud)
    const m=new ShaderMaterial({vertexShader,fragmentShader,uniforms:stage.uniforms,
      depthWrite:false,transparent:true,blending:CustomBlending,
      blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
    this.points=new Points(g,m)
    this.points.frustumCulled=false;this.points.renderOrder=18
    stage.scene.add(this.points)
  }
  draw(t:number,low:boolean){
    this.points.visible=!low&&t>10.3&&t<38.88
    if(!this.points.visible)return
    const last=Math.floor(t*samples)
    for(let i=0;i<count;i++){
      const k=last+1-count+i
      const start=k/samples,age=t-start
      const {x,y,z,diameter,density}=steam(start,age,k)
      this.pos.setXYZ(i,x,y,z)
      this.cloud.setXYZW(i,diameter,density,rand(k*137)*211,rand(47*k)*TAU+age*.786)
    }
    this.pos.needsUpdate=this.cloud.needsUpdate=true
  }
}
