import {Mesh,PlaneGeometry,ShaderMaterial,DoubleSide,InstancedBufferAttribute,
  InstancedBufferGeometry,SphereGeometry} from 'three'
import {rand,TAU,smooth} from '../stage/math.ts'
import {common} from './palette.ts'
import {landing,type Pt} from './route.ts'
import {hits} from './cues.ts'
import {Sparks,coreLight,aura,star,candle,dew,milk} from './sparks.ts'
import type {Stage} from './night.ts'

// A rising sheet with an irregular crown, a falling counterjet and
// ballistic droplets. The surface, its reflected copy, and the wakes
// all share the same origin on the harbour.
const water=/* glsl */`
uniform vec3 impact;
uniform float when;
uniform float low;
uniform float time;
varying vec3 point;
varying vec3 nrm;
varying float edge;
varying float strength;
varying float gold;
const float tau=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
float air(float t,float speed){return max(0.,t*(speed-4.905*t));}
vec3 drift(float t){return vec3(.44,0.,-.36)*max(0.,t);}
`
const crown=/* glsl */`
${water}
vec3 lift(vec2 data,float t){
  float a=data.x*tau;
  float v=data.y;
  float dt=max(0.,t);
  vec2 r=vec2(cos(a),sin(a));
  float w=.56+.195*cos(13.*a)+.083*cos(19.*a+.22)+.091*sin(6.*a-.67);
  float lobe=pow(max(.0,w),4.);
  float variation=.084*sin(7.*a)+.107*sin(3.*a)+.092*sin(16.*a);
  float base=.094+sqrt(.053+dt)*1.44+.054*sin(4.*a);
  float flare=(.59+lobe)*sqrt(dt+.003);
  float radius=base+flare*(v*v-.19*v+pow(max(0.,1.-v),8.)*.48)
    +(.037*sin(v*5.-dt*4.+a*23.)+variation)*(v+.2);
  float vel=3.51+lobe*2.96+variation*1.34;
  float y=air(dt,vel)*v-.025;
  return impact+vec3(r.x*radius,y,r.y*radius)+drift(dt)*v;
}
void main(){
  float t=time-when;
  point=lift(uv,t);
  vec3 U=lift(uv+vec2(.0007,0.),t)-lift(uv-vec2(.0007,0.),t);
  vec3 V=lift(uv+vec2(0.,.004),t)-lift(uv-vec2(0.,.004),t);
  nrm=normalize(cross(U,V)+vec3(.00001));
  strength=smoothstep(0.,.082,t)*(1.-smoothstep(.27,1.13,t))*(1.-.48*low);
  edge=smoothstep(.895,.982,uv.y);
  gold=.54+.28*cos(t*13.+uv.y*6.+uv.x*tau*9.);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const jet=/* glsl */`
${water}
vec3 shape(vec2 q,float t){
  float a=q.x*tau;
  float v=q.y;
  float dt=max(0.,t);
  float y=v*air(dt,5.861)-.02;
  float r=.028+.083*exp(-pow(abs((v-.777)*6.),2.))
    +.382*pow(max(0.,1.-v),2.47)+.326*exp(-v*18.);
  r*=(.78+.106*sin(8.*a+v*4.)+.133*cos(5.*a-v*6.));
  return impact+vec3(r*cos(a),y,r*sin(a))+drift(dt)*v*.8;
}
void main(){
  float t=time-when-.107;
  point=shape(uv,t);
  vec3 U=shape(uv+vec2(.002,0.),t)-shape(uv-vec2(.002,0.),t);
  vec3 V=shape(uv+vec2(0.,.002),t)-shape(uv-vec2(0.,.002),t);
  nrm=normalize(cross(U,V)+vec3(.00001));
  strength=smoothstep(0.,.19,t)*(1.-smoothstep(.76,1.21,t))*(1.-.36*low);
  edge=.79*smoothstep(.54,1.,uv.y);
  gold=.65+.24*sin(uv.x*tau*5.+t*8.+uv.y*4.);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const spray=/* glsl */`
${water}
attribute vec4 launch;
attribute vec4 origin;
void main(){
  float dt=time-when-origin.w;
  vec3 speed=launch.xyz;
  vec3 axis=normalize(speed-vec3(0.,9.81*dt,0.));
  vec3 d=axis*dot(position,axis);
  vec3 local=(position-d)*.786+d*(1.+.11*abs(speed.y-9.81*dt));
  point=impact+origin.xyz+speed*dt-vec3(0.,4.905*dt*dt,0.)+launch.w*local;
  nrm=normalize((position-d)/.786+d/(1.+.11*abs(speed.y-9.81*dt)));
  strength=smoothstep(-.014,.013,dt)*(1.-smoothstep(1.14,1.49,dt))*(1.-.85*low);
  edge=launch.w*8.72;
  gold=sin(launch.z*3.)*.35+.45;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`

const glass=/* glsl */`
${common}
uniform vec3 impact;
uniform float when;
varying vec3 nrm;
varying vec3 point;
varying float strength;
varying float edge;
varying float gold;
void main(){
  if(point.y<.001||strength<.001)discard;
  // On a sheet seen on edge the middle of a pixel can lie far outside it. Only the wild values go.
  float lip=clamp(edge,-6.,7.),warm=clamp(gold,-6.,7.);
  float dt=time-when;
  vec3 normal=normalize(nrm);
  vec3 view=normalize(cameraPosition-point);
  vec3 bounce=reflect(-view,normal);
  float fresnel=pow(max(0.,1.-abs(dot(view,normal))),1.55);
  float trace=pow(max(0.,dot(bounce,normalize(vec3(-.57,.73,.32)))),18.);
  float gleam=pow(max(0.,dot(bounce,normalize(vec3(.561,.372,-.73)))),14.);
  float crest=mix(.47,1.,.5+.5*sin(point.x*19.+point.z*19.+time*22.));
  float emulsion=.27+fresnel+.31*lip+.51*trace;
  float rim=lip*crest;
  vec3 ice=mix(vec3(.043,.219,.358),vec3(.54,.94,1.1),.5*bounce.y+.5);
  vec3 glow=vec3(1.57,.779,.306);
  float k=.95*warm*exp(-dt*1.815);
  vec3 col=mix(ice,glow,k)*(.642+.833*fresnel);
  col+=rim*mix(vec3(.46,.94,1.34),vec3(1.37,1.11,.71),warm);
  col+=trace*vec3(1.59,1.71,1.82)+gleam*vec3(.99,.711,.416);
  float caustic=smoothstep(0.,.09,point.y);
  float a=strength*mix(.086,1.,caustic)*min(1.,emulsion);
  gl_FragColor=vec4(col*.84,a);
}`

function spindrift(){
  const n=411
  const seed=new SphereGeometry(1,7,5)
  const geo=new InstancedBufferGeometry()
  geo.index=seed.index
  geo.setAttribute('position',seed.attributes.position)
  const origin=[],launch=[]
  for(let k=1;k<=n;k++){
    const a=rand(k*73.3)*TAU
    const dir=Math.cos(a),side=Math.sin(a)
    const p=rand(k*97)
    const radius=.34+.439*p
    const delay=rand(k*69)**1.67*.232
    const v=.69+rand(k*2.18)*5.81
    const up=(1.745+4.78*rand(k*831))*(1.029-.36*p)
    origin.push(radius*dir,delay*2.34,radius*side,delay)
    launch.push(.71+dir*v,up,side*v-.35,.0087+.047*rand(k*15.4)**4)
  }
  // The lowest point on the counterjet releases one last bead.
  origin.push(.135,1.127,-.124,.39)
  launch.push(.234,4.1,-.26,.103)
  geo.setAttribute('launch',new InstancedBufferAttribute(new Float32Array(launch),4))
  geo.setAttribute('origin',new InstancedBufferAttribute(new Float32Array(origin),4))
  geo.instanceCount=n+1
  return geo
}

export class Splash{
  private parts:Mesh[]=[]
  private dots:Sparks
  constructor(stage:Stage){
    const uniforms={...stage.uniforms,impact:{value:[landing[0],0,landing[2]]},when:{value:hits.plunge[0]}}
    for(const [g,v] of [[new PlaneGeometry(1,1,288,22),crown],[new PlaneGeometry(1,1,48,46),jet],
      [spindrift(),spray]] as const){
      const m=new Mesh(g,new ShaderMaterial({vertexShader:v,fragmentShader:glass,
        uniforms,side:DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}))
      m.frustumCulled=false
      m.renderOrder=16+this.parts.length
      stage.scene.add(m)
      this.parts.push(m)
    }
    this.dots=new Sparks(stage,1320,true,15)
  }
  draw(t:number,low:boolean){
    const d=t-hits.plunge[0]
    for(const m of this.parts)m.visible=d>=0&&d<1.79
    if(d>=0&&d<1.79){
      const p:Pt=[landing[0],.137,landing[2]]
      // The little flare is gone by the time the jets have risen.
      // Put it behind the leading rim of the water crown.
      this.dots.dot(p,5.27,candle,.26*Math.exp(-d*9.72),aura)
      this.dots.dot(p,3.72,milk,.806*Math.exp(-d*15.73),star,.269)
      // Flying pearls catch the same light as the crest.
      for(let j=1;j<(low?39:620);j++){
        const u=d-.119*rand(j*817)
        if(u<0)continue
        const r=rand(j*316),a=rand(j*63.15)*TAU
        const v=.512+(.617+4.61*rand(j*29))*u
        const h=u*(.661+rand(j*174)*5.71-4.905*u)
        if(h<0)continue
        const pt:Pt=[p[0]+Math.cos(a)*v+.661*u,h,p[2]+Math.sin(a)*v-.281*u]
        const intensity=(.338+.48*r)*smooth(0,.25,h)*(.325+.675*smooth(.06,.39,u))*(.41+.56*Math.sin(j+9*u)**2)
        const s=.03+.171*r**4
        this.dots.dot(pt,s,j%4===1?candle:dew,intensity,j%7===0?star:coreLight,a)
      }
    }
    this.dots.done()
  }
}
