import * as T from 'three'
import {core} from './streamlines.ts'
import {openingFlow,segments,diameter,type FlowPose} from './flow-map.ts'
import {rand} from '../stage/math.ts'

// No surface mesh. A mote of light and its recent exposure are the only
// things we draw. Both have the same entry angle and run on the same clock.
export class LightField {
  readonly map=openingFlow()
  readonly uniform={
    traces:{value:new T.DataTexture(this.map.data,segments+1,this.map.count,T.RGBAFormat,T.FloatType)},
    orbitView:{value:new T.Vector4()},
    dimensions:{value:new T.Vector4()},
    phase:{value:new T.Vector4()}
  }
  constructor(){this.uniform.traces.value.needsUpdate=true}
  set(pose:FlowPose){
    const {tilt,azimuth,perspective,tau,clock,reveal,power}=pose
    const s=core(tau),u=this.uniform
    u.orbitView.value.set(Math.cos(tilt),Math.sin(tilt),azimuth,perspective)
    u.dimensions.value.set(s.width/diameter,s.height/diameter,s.angle,this.map.count)
    u.phase.value.set(clock,reveal,power,s.width)
  }
  dispose(){this.uniform.traces.value.dispose()}
}

export const count=10000
// Both kinds are made of the same motes. The scenes before scatter them, a few at a time.
const motes:ReturnType<typeof scatter>[]=[]
export function* scattering(){
  while(motes.length<count){
    motes.push(scatter(motes.length))
    if(motes.length%2000===0)yield
  }
}
export function mote(i:number){return motes[i]??scatter(i)}
function scatter(i:number){
  const map=openingFlow(),n=i%map.count
  const {speed,hue}=map.labels[n]
  const shift=(rand(i*93+41)-.5)*(.047+1.55*rand(i*17+923)**2.3)
  const heat=rand(i*99+234),start=rand(31*i+3),seed=rand(i*9+381)
  const exposure=heat>=.723?.043+.162*seed**1.3:0
  return {n,speed,hue,shift,start,heat,seed,exposure}
}

export function particles(history:boolean){
  const g=new T.InstancedBufferGeometry(),step=history?21:1
  const indices=[],xy=[],lights=[],lookup=[]
  for(let j=0;j<=step;j++){
    const b=j*2,u=history?j/step:j*2-1
    xy.push(u,-1,0,u,1,0)
    if(j)indices.push(b-2,b-1,b,b-1,b,b+1)
  }
  for(let i=0;i<count;i++){
    const p=mote(i)
    if(history&&!p.exposure)continue
    lights.push(p.n,p.start,p.speed,p.heat)
    lookup.push(p.shift,p.hue,p.seed,p.exposure)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3))
  g.setAttribute('light',new T.InstancedBufferAttribute(new Float32Array(lights),4))
  g.setAttribute('sampleData',new T.InstancedBufferAttribute(new Float32Array(lookup),4))
  g.setIndex(indices)
  g.instanceCount=lights.length/4
  return g
}

export const projection=`
uniform sampler2D traces;
uniform vec4 orbitView,dimensions,phase;
const int last=${segments};
vec4 polar(int i, int rowIndex) {
  return texelFetch(traces,ivec2(clamp(i,0,last),rowIndex),0);
}
// Screen x, up, depth, radius. Positive depth is farther from the eye.
vec4 worldPoint(vec4 p) {
  float a=p.w+p.y*dimensions.z+orbitView.z;
  float r=p.x*dimensions.x,z=p.z*dimensions.y;
  float x=r*cos(a),y=r*sin(a);
  return vec4(x, z*orbitView.x+y*orbitView.y, y*orbitView.x-z*orbitView.y,r);
}
vec4 along(float s,int addr,float entry){
  float k=clamp(s,0.,1.)*float(last);
  int i=int(k);
  vec4 p=mix(polar(i,addr),polar(i+1,addr),fract(k));
  p.w+=entry;
  return worldPoint(p);
}
vec3 sceneSpace(vec4 q) {
  float d=64.*(1.+q.z*orbitView.w);
  vec2 uv=vec2(curl.x-.5,.5-curl.y)*d+q.xy*curl.zw*64.;
  return vec3(uv.x/lens,uv.y/aspect/lens,d);
}
`


const vertex=`
uniform sampler2D moment;
uniform vec4 curl;
uniform float lens,width,aspect;
attribute vec4 light,sampleData;
varying vec4 arc;
varying vec3 tint;
`+projection+`
float inverseClock(float t,int n){
  float f=clamp(t,0.,1.)*256.;
  int i=min(255,int(f));
  return mix(texelFetch(moment,ivec2(i,n),0).x,
    texelFetch(moment,ivec2(i+1,n),0).x,f-float(i));
}
void main(){
  float life=fract(light.y+phase.x/light.z);
  float offset=0.;
  #ifdef SHUTTER
    offset=position.x*sampleData.w/light.z;
  #endif
  int n=int(light.x);
  float k=inverseClock(life-offset,n);
  float wake=smoothstep(0.,.319,phase.y-.79*k-.32*sampleData.z);
  float show=wake*smoothstep(0.,.039,k)*(1.-smoothstep(.914,1.,k));
  float brilliance=pow(light.w,19.);
  float flare=pow(light.w,60.);
  float flash=.38+.62*pow(.5+.5*cos(phase.x*39.+sampleData.z*731.),3.);
  vec4 p=along(k,n,sampleData.x);
  // The returning light rises from the pool before it enters the
  // reference flow. Reuse the particle's own age along its trail.
  float lift=smoothstep(.0,.451,phase.y-.73*k-.32*sampleData.z-.29*offset);
  p.y=mix(-.432,p.y,lift);
  p.xz*=sin(lift*1.570796);
  vec3 b=sceneSpace(p);
  float projected=curl.z*width*phase.w;
  float side=clamp(.5-p.z/phase.w*1.53,.093,1.);
  vec2 xy=position.xy;
  float exposure=phase.z*show*(.22+.83*side);
  #ifdef SHUTTER
    vec4 next=along(k+.001,n,sampleData.x);
    next.y=mix(-.432,next.y,lift);
    next.xz*=sin(lift*1.570796);
    vec2 d=next.xy-p.xy-p.xy*orbitView.w*(next.z-p.z)*64./b.z;
    vec2 tangent=normalize(d+vec2(1.e-12));
    float pen=(.00092+.00178*brilliance)*projected;
    float edge=max(.96,pen);
    b.xy+=vec2(-tangent.y,tangent.x)*xy.y*edge*b.z/(lens*width);
    exposure*=min(1.,pen)*(.427+.547*brilliance);
    // A new particle starts with no inherited history from the far tip.
    exposure*=smoothstep(.0,.016,life-offset)*(1.-xy.x);
  #else
    float size=(.0027+.0041*light.w+.0089*brilliance+.009*flare*flash)*projected;
    b.xy+=xy*max(size,2.)*b.z/(lens*width);
    exposure*=min(1.,size*.49)*(.36+.73*light.w);
  #endif
  gl_Position=vec4(2.*lens*b.x,2.*lens*aspect*b.y,1.00015*b.z-.8,b.z);
  float hue=smoothstep(.049,.398,p.w/phase.w+.11*(sampleData.y-.5));
  tint=mix(vec3(1.,.771,.366),vec3(1.,.467,.139),hue);
  tint=mix(tint,vec3(1.,.92,.717),flash*brilliance);
  arc=vec4(xy,flare*flash,exposure);
}`
export const sparksVertex=vertex
export const trailVertex='#define SHUTTER\n'+vertex
export const sparksFragment=`
varying vec4 arc;
varying vec3 tint;
void main(){
  float r=dot(arc.xy,arc.xy);
  float flare=exp(-4.4*r)*exp(-32.*min(abs(arc.x),abs(arc.y)));
  float energy=1.2*exp(-r*52.)+.32*exp(-r*12.)+.084*exp(-r*4.6)+arc.z*1.36*flare;
  gl_FragColor=vec4(tint*energy*arc.w,1.);
}`
export const trailFragment=`
varying vec4 arc;
varying vec3 tint;
void main(){
  gl_FragColor=vec4(tint*arc.w*exp(-4.4*arc.y*arc.y),1.);
}`
