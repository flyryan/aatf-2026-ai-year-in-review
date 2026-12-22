import {BufferAttribute,BufferGeometry,CustomBlending,DynamicDrawUsage,OneFactor,Points,
  ShaderMaterial,ZeroFactor} from 'three'
import {rand} from '../stage/math.ts'
import type {Pt} from './route.ts'
import type {Stage} from './night.ts'
import {piers,lanterns as waterside} from './quayside.ts'
import {lanterns} from './station.ts'

const core=/* glsl */`
uniform vec2 screen;
uniform float reflected;
uniform float time;
uniform float low;
attribute vec4 glow;
attribute vec3 setting;
varying vec3 hue;
varying float style;
varying mat2 orient;
float hash(float x){
  return fract(52.982*fract(x*.06711056));
}
void main(){
  vec3 p=position;
  vec3 color=glow.rgb*glow.a;
  float spin=setting.z;
  float diameter=setting.x;
  style=setting.y;
  if(style>4.5){
    // Falling snow inhabits a box in world coordinates. A wrap takes
    // place behind the camera or outside its sphere of visibility.
    float a=glow.a;
    float fall=(.65+1.12*hash(a*9.574))*time;
    p.y-=fall;
    p.x+=sin(fall*.73+a)*.56+time*.38;
    p.z+=cos(fall*.57+a*3.)*.37;
    vec3 centre=cameraPosition;
    centre.y=abs(centre.y);
    p=centre+mod(p-centre+24.,48.)-24.;
    float d=length(centre-p);
    float alpha=smoothstep(.12,1.55,p.y)*smoothstep(1.3,6.,d)*(1.-smoothstep(16.,24.,d));
    color=glow.rgb*alpha*(.65+.22*sin(1.9*fall+a))*(1.-low);
    if(reflected>.5)color=vec3(0.);
  }
  // The filming lens meters for the headlamp and moving drop on the rail.
  if(p.x<-18.)color*=1.-.6*smoothstep(14.6,16.7,time)*(1.-smoothstep(26.,30.,time));
  vec4 v=modelViewMatrix*vec4(p,1.);
  float d=-v.z;
  if(d<.04||length(color)<.0001||(reflected>.5&&p.y<0.)){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;
    return;
  }
  float s=diameter*.5*screen.y*projectionMatrix[1][1]/d;
  s*=mix(1.,.5,reflected);
  float coverage=min(1.,s*s*.255);
  hue=color*coverage;
  orient=mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
  gl_PointSize=clamp(s,2.,503.);
  gl_Position=projectionMatrix*v;
}`
const radiance=/* glsl */`
varying vec3 hue;
varying float style;
varying mat2 orient;
void main(){
  vec2 p=orient*(gl_PointCoord*2.-1.);
  float l=length(p);
  if(l>1.)discard;
  float r=dot(p,p);
  float a;
  if(style<.5){
    a=exp(-5.8*r)*.61+exp(-46.*r)*.39;
  }else if(style<1.5){
    a=exp(-4.*r)*.32+exp(-24.*r)*.44+exp(-209.*r);
    a+=1.5*(1.-smoothstep(.031,.149,l));
  }else if(style<2.5){
    float line=1.-smoothstep(.0,.077*(1.-l),min(abs(p.x),abs(p.y)));
    a=.42*exp(-8.*r)+1.42*line*pow(1.-l,2.);
    a+=2.*(1.-smoothstep(.018,.103,l));
  }else if(style<3.5){
    a=exp(-8.*p.x*p.x-665.*p.y*p.y);
  }else if(style<4.5){
    a=1.-smoothstep(.34,1.,l);
  }else{
    a=.55*exp(-4.*r)+.45*(1.-smoothstep(.0,.53,l));
  }
  gl_FragColor=vec4(hue*a,0.);
}`

export const candle=0xffad52,milk=0xfffad8,dew=0x96ebff
export const aura=0,coreLight=1,star=2,streak=3,goldDust=4
export class Sparks{
  private vertex:BufferAttribute
  private color:BufferAttribute
  private setting:BufferAttribute
  readonly geometry=new BufferGeometry()
  readonly mesh:Points
  private count=0
  constructor(stage:Stage,n:number,live:boolean,order=30){
    const attr=(name:string,size:number)=>{
      const field=new BufferAttribute(new Float32Array(n*size),size)
      if(live)field.setUsage(DynamicDrawUsage)
      this.geometry.setAttribute(name,field)
      return field
    }
    this.vertex=attr('position',3);this.color=attr('glow',4);this.setting=attr('setting',3)
    this.mesh=new Points(this.geometry,new ShaderMaterial({vertexShader:core,fragmentShader:radiance,uniforms:stage.uniforms,
      depthTest:true,depthWrite:false,transparent:true,blending:CustomBlending,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor}))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=order
    stage.scene.add(this.mesh)
  }
  dot(p:Pt,diameter:number,rgb:number,intensity:number,style=coreLight,rotation=0){
    if(intensity<=.0005||this.count>=this.vertex.count)return
    const i=this.count++
    this.vertex.setXYZ(i,p[0],p[1],p[2])
    this.color.setXYZW(i,((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255,intensity)
    this.setting.setXYZ(i,diameter,style,rotation)
  }
  done(){
    this.geometry.setDrawRange(0,this.count)
    for(const a of [this.vertex,this.color,this.setting]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,a.itemSize*this.count)
      a.needsUpdate=true
    }
    this.count=0
  }
}

export function snowdrift(stage:Stage){
  const n=9600,b=new Sparks(stage,n,false,40)
  for(let i=1;i<=n;i++){
    const p:Pt=[48*rand(46*i),48*rand(57*i),48*rand(83*i)]
    b.dot(p,.022+.086*rand(7*i)**1.83,0xc5e8ff,rand(33*i)*614+1,5)
  }
  b.done()
}

export function lamplight(stage:Stage){
  const b=new Sparks(stage,1200,false)
  for(const span of piers)for(const [x,y,z] of waterside(span)){
    const p:Pt=[x,y,z+.437]
    b.dot(p,5.266,candle,.315,aura)
    b.dot(p,2.148,0xffc16b,.53)
    b.dot(p,1.266,0xffeda3,.29,star,.09)
  }
  for(const [i,p] of lanterns().entries()){
    b.dot(p,i?4.31:8.62,candle,i?.314:.257,aura)
    b.dot(p,i?1.07:2.56,0xffd583,i?.66:.54)
  }
  for(const dir of [-1,1]){
    const bank=dir<0?-24:62,z0=dir<0?-437:-185
    for(let z=z0;z<132;z+=8){
      const p:Pt=[bank+.48*dir,6.11,z]
      b.dot(p,4.33,candle,.365,aura)
      b.dot(p,2.56,0xffc86b,.674)
      b.dot(p,1.82,milk,.31,star,.07)
      b.dot([bank-.09*dir,1.93,z],.73,0xffce66,.4)
    }
  }
  b.done()
}
