import * as T from 'three'
import {core} from './streamlines.ts'
import {makeFlow,segments,diameter,type FlowPose} from './flow-map.ts'
import {rand} from '../stage/math.ts'

// A projected circular cross section with a pixel-wide antialiased edge.
// This avoids very skinny triangles when the flow recedes to a point.
// The shared depth is also used by each pane flying up from the city.
export class Filaments {
  readonly map=makeFlow()
  readonly geometry=new T.InstancedBufferGeometry()
  readonly uniform={
    traces:{value:new T.DataTexture(this.map.data,segments+1,this.map.count,T.RGBAFormat,T.FloatType)},
    shading:{value:null as T.DataTexture|null},
    orbitView:{value:new T.Vector4()},
    dimensions:{value:new T.Vector4()},
    phase:{value:new T.Vector4()}
  }
  constructor(){
    const {geometry:g,map,uniform:u}=this
    const shade=new Float32Array(map.pen.length*4)
    for(let k=0;k<map.pen.length;k++){
      shade[4*k]=map.pen[k]
      shade[4*k+1]=map.clocks[k]
    }
    const tex=new T.DataTexture(shade,segments+1,map.count,T.RGBAFormat,T.FloatType)
    u.shading.value=tex
    tex.needsUpdate=true;u.traces.value.needsUpdate=true
    const vertices:number[]=[],index:number[]=[],instance:number[]=[]
    for(let i=0;i<=segments;i++){
      const k=i*2
      vertices.push(i,-1,0,i,1,0)
      if(i<segments)index.push(k,k+1,k+2,k+1,k+3,k+2)
    }
    map.labels.forEach(({hue,family},i)=>instance.push(i,hue,family,rand(2234+17*i)))
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('row',new T.InstancedBufferAttribute(new Float32Array(instance),4))
    g.setIndex(index)
    g.instanceCount=map.count
  }
  set(pose:FlowPose){
    const {tilt,azimuth,perspective,tau,clock,reveal,power}=pose
    const s=core(tau),u=this.uniform
    u.orbitView.value.set(Math.cos(tilt),Math.sin(tilt),azimuth,perspective)
    u.dimensions.value.set(s.width/diameter,s.height/diameter,s.angle,this.map.count)
    u.phase.value.set(clock,reveal,power,s.width)
  }
  dispose(){
    this.uniform.traces.value.dispose()
    this.uniform.shading.value!.dispose()
    this.geometry.dispose()
  }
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

const viewport=`
uniform float width,aspect,lens;
uniform vec4 curl;
vec4 clip(vec3 p){
  return vec4(2.*lens*p.x,2.*lens*aspect*p.y,1.00015*p.z-.8,p.z);
}
`

export const tubeVertex=viewport+projection+`
uniform sampler2D shading;
attribute vec4 row;
varying vec4 surface;
varying vec4 trace;
varying vec4 light;
void main(){
  int i=int(position.x),n=int(row.x);
  vec4 p=worldPoint(polar(i,n));
  vec4 a=worldPoint(polar(i-1,n)),b=worldPoint(polar(i+1,n));
  vec3 center=sceneSpace(p);
  vec3 d=b.xyz-a.xyz;
  // Include perspective in the derivative, avoiding joins between sections.
  vec2 axis=normalize(d.xy-p.xy*d.z*orbitView.w*64./center.z+vec2(1.e-11));
  vec2 normal=vec2(-axis.y,axis.x);
  vec2 pen=texelFetch(shading,ivec2(i,n),0).xy;
  float s=position.x/float(last);
  float show=smoothstep(0.,.39,phase.y-.72*s-.35*row.w-.085*row.z);
  float scale=width*curl.z*64./center.z;
  float px=(pen.x*dimensions.x*scale)*show;
  #ifdef SCATTER
  float radius=max(1.2,.0079*scale*phase.w+2.*px);
  #else
  float radius=max(.6,px);
  #endif
  float off=(radius+1.12)*position.y;
  center.xy+=normal*off*center.z/(width*lens);
  gl_Position=clip(center);
  surface=vec4(off,radius,min(1.,px/.6),clamp(.5-p.z*1.22,0.,1.));
  trace=vec4(pen.y,row.y,row.z,row.w);
  light=vec4(normal,d.z/max(.000001,length(d)),s);
}`

export const tubeFragment=`
uniform vec4 phase;
varying vec4 surface;
varying vec4 trace;
varying vec4 light;
void main(){
  float edge=surface.y-abs(surface.x);
  float alpha=surface.z*smoothstep(-.72,.7,edge);
  if(alpha<.01)discard;
  float x=clamp(surface.x/surface.y,-1.,1.);
  float z=sqrt(max(0.,1.-x*x));
  vec2 n=light.xy;
  vec2 T=vec2(n.y,-n.x);
  vec3 N=normalize(vec3(x*n+z*light.z*T,z*sqrt(max(0.,1.-light.z*light.z))));
  vec3 L=normalize(vec3(-.5,.77,.58));
  float diff=dot(N,L)*.5+.5;
  float luster=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),16.);
  float back=pow(max(0.,dot(N,normalize(vec3(.47,-.85,.42)))),12.);
  float rim=pow(1.-z,1.55);
  float pulse=(trace.x-phase.x)*1.51+trace.w;
  float wave=.5+.5*cos(6.283185*pulse);
  float flash=pow(wave,20.);
  float heat=.16+.63*trace.y+.10*(2.-trace.z);
  vec3 gold=mix(vec3(.92,.385,.058),vec3(1.,.766,.356),heat);
  gold=mix(gold,vec3(1.,.879,.653),smoothstep(.76,.985,trace.y));
  float nearSide=surface.w;
  float shadow=.38+.66*nearSide;
  vec3 col=gold*(.23+.82*diff+.26*wave+.09*rim);
  col+=vec3(1.,.86,.56)*(luster*.86+.43*back+.20*rim);
  col+=vec3(1.,.64,.28)*(.69*flash+.035);
  col*=shadow*(.88+.29*wave);
  col+=vec3(.1,.032,.018)*(1.-nearSide);
  gl_FragColor=vec4(col,alpha*phase.z*(.72+.28*wave));
}`

export const washVertex='#define SCATTER\n'+tubeVertex
export const washFragment=`
uniform vec4 phase;
varying vec4 surface;
varying vec4 trace;
void main(){
  float g=surface.x/surface.y;
  float a=exp(-4.2*g*g)*surface.z;
  float p=.5+.5*cos(6.283185*((trace.x-phase.x)*1.51+trace.w));
  float glow=.023+.129*pow(p,12.);
  gl_FragColor=vec4(vec3(1.,.52,.194),glow*a*phase.z*surface.w);
}`
