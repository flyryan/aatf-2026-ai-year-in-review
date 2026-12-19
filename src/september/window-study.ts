import * as T from 'three'
import {lights,type Block} from '../overture/vortex-city.ts'
import {optics} from '../overture/vortex-ink.ts'
import {paneFlight,spectrum} from '../overture/vortex-current.ts'
import type {WindowStudy} from '../overture/vortex.ts'
import {makeFlow,segments,diameter} from './flow-map.ts'

// The texture is a list of coordinates. No part of that texture is painted.
// Each address traces one path from its own start time. A short exposure of
// the brighter panes is our only other source of light.
const trajectory=optics+spectrum+`
uniform sampler2D coordinates;
uniform float lastRow;
vec3 follow(float u,vec4 seed,float now,out float radius,out float nearness){
  float outer=step(seed.x,.453);
  float power=mix(.63+.32*seed.w,1.07+1.2*seed.w,outer);
  float s=pow(clamp(u*.938,0.,1.),power)*${segments}.;
  int i=int(s),j=min(int(seed.x*(lastRow+1.)),int(lastRow));
  vec4 a=texelFetch(coordinates,ivec2(i,j),0);
  vec4 b=texelFetch(coordinates,ivec2(min(i+1,${segments}),j),0);
  vec4 p=mix(a,b,fract(s));
  float lift=smoothstep(26.52,31.42,now);
  float pitch=.369+.357*(1.-lift)+.055*sin((now-33.36)*.89);
  // Let the windows bank faster as the swirl forms. Pivot the change
  // at the wide shot so the silhouette and the exit beat stay in place.
  float dt=now-34.17;
  float azimuth=.293*(now-33.75)-.74*(1.-lift)+dt*(.14+.0055*dt);
  // A small spread in initial angle gives neighbouring windows distinct
  // paths through the same axisymmetric flow.
  float drift=(seed.y-.5)*(.71+1.94*seed.z);
  float angle=p.w+p.y+azimuth+drift;
  float size=1.034/${diameter};
  radius=p.x*size;
  float x=radius*cos(angle),y=radius*sin(angle),z=p.z*size;
  float up=z*cos(pitch)+y*sin(pitch);
  float dep=y*cos(pitch)-z*sin(pitch);
  nearness=clamp(.5-dep*1.23,.0,1.);
  float d=64.+dep*11.5;
  vec2 shift=vec2(curl.x,1.-curl.y)-.5;
  vec2 screen=shift+vec2(x,up)*curl.zw*64./d;
  return vec3(screen.x*d/lens,screen.y*d/aspect/lens,d);
}
vec3 orbit(float u,vec4 seed,out float r,out float n){
  return follow(u,seed,time,r,n);
}
`

const exposure=trajectory+`
attribute vec4 flight,variety;
attribute vec3 paths;
varying vec4 ink;
varying float edge;
float progress(float age){
  float u=max(0.,age-.52)*paths.x+paths.y*smoothstep(.38,1.45,age);
  u+=paths.z*smoothstep(.25,1.52,age)*(1.-smoothstep(1.86,5.61,age));
  return u*(1.+.53*(1.-smoothstep(.05,.95,u)));
}
void main(){
  float age=time-flight.y;
  float life=progress(age);
  if(age<1.62||life>1.058){gl_Position=vec4(-3.,0.,0.,1.);return;}
  float trail=position.x;
  float delay=trail*(.195+.65*variety.w+1.02*step(.966,variety.x));
  float u=progress(age-delay);
  vec4 seed=vec4(flight.w,variety.y,variety.z,flight.z);
  float r,n,rr,nn;
  vec3 q=follow(u,seed,time-delay,r,n);
  vec3 after=follow(progress(age-delay+.005),seed,time-delay+.005,rr,nn);
  vec2 dir=normalize(after.xy/after.z-q.xy/q.z+vec2(1.e-9));
  vec2 normal=vec2(-dir.y,dir.x);
  float hot=pow(variety.x,14.);
  float px=width*curl.z*(.00071+.00064*hot);
  float support=max(.84,px);
  q.xy+=normal*position.y*support*q.z/(lens*width);
  gl_Position=clip(q);
  edge=position.y;
  float show=smoothstep(1.62,2.13,age-delay)*(1.-smoothstep(.96,1.058,life));
  float intensity=(.26+.34*hot)*(.38+.74*n)*min(1.,px/.72)*show;
  ink=vec4(spectrum(r,seed.y),intensity*(1.-trail));
}`
const fade=`
varying vec4 ink;
varying float edge;
void main(){
  gl_FragColor=vec4(ink.rgb*ink.a*exp(-2.91*edge*edge),1.);
}`

export function shutter(city:Block){
  const g=new T.InstancedBufferGeometry()
  const xy:number[]=[],index:number[]=[],flight:number[]=[],paths:number[]=[],variety:number[]=[]
  const n=19
  for(let i=0;i<=n;i++){
    const k=i*2
    xy.push(i/n,-1,0,i/n,1,0)
    if(i<n)index.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(index)
  for(let i=0;i<lights;i++){
    if(city.variety[i*4]<.816&&city.flight[i*4]>=19)continue
    flight.push(...city.flight.slice(i*4,i*4+4))
    variety.push(...city.variety.slice(i*4,i*4+4))
    paths.push(...city.paths.slice(i*3,i*3+3))
  }
  g.setAttribute('flight',new T.InstancedBufferAttribute(new Float32Array(flight),4))
  g.setAttribute('variety',new T.InstancedBufferAttribute(new Float32Array(variety),4))
  g.setAttribute('paths',new T.InstancedBufferAttribute(new Float32Array(paths),3))
  g.instanceCount=flight.length/4
  return g
}

export function windowsOnly(city:Block):WindowStudy{
  const map=makeFlow()
  const coords=new T.DataTexture(map.data,segments+1,map.count,T.RGBAFormat,T.FloatType)
  coords.needsUpdate=true
  return {
    uniforms:{coordinates:{value:coords},lastRow:{value:map.count-1}},
    panes:trajectory+paneFlight,
    trails:{geometry:shutter(city),vertex:exposure,fragment:fade},
    dispose(){coords.dispose()}
  }
}
