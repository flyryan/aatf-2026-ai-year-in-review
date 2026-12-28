import {Mesh,Scene,ShaderMaterial} from 'three'
import type {Singer} from './singer.ts'
import {skin} from './swim.ts'
import {common} from './palette.ts'
import {hits} from './cues.ts'
import {smooth} from '../stage/math.ts'

// For the few seconds when the singer is just beneath the surface,
// resolve the rays through air and water separately. A grazing view sees
// a much shallower, shorter animal than a view directly from overhead.
export const waterIndex=4/3
export function under(t:number){
  const age=t-hits.breach[0]
  return smooth(-1.14,-.57,age)*(1-smooth(2.61,3.46,age))
}
const vertexShader=/* glsl */`
${skin}
attribute vec4 guide;
varying vec3 world;
varying vec3 normalAt;
varying vec3 place;
varying float around;
void main(){
  around=guide.z;
  mat4 pose=follow(guide.w);
  place=position;
  world=(pose*vec4(position,1.)).xyz;
  normalAt=normalize(mat3(pose)*normal);
  vec3 image=world;
  if(world.y<0.){
    // The refracted ray travels s in air and L-s in water. Solve
    // s + D tan(theta_water) = L using Snell's law and Newton's method.
    const float n=${waterIndex.toFixed(9)};
    float D=-world.y,H=max(.01,cameraPosition.y);
    float L=length(cameraPosition.xz-world.xz),K=n*n*H*H,B=n*n-1.;
    float s=L*H/(H+D/n);
    for(int j=0;j<4;j++){
      float inv=inversesqrt(K+B*s*s);
      s-=(s*(1.+D*inv)-L)/(1.+D*K*inv*inv*inv);
    }
    image.y=-D*H*inversesqrt(K+B*s*s);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(image,1.);
}`

const fragmentShader=/* glsl */`
${common}
varying vec3 world;
varying vec3 normalAt;
varying vec3 place;
varying float around;
void main(){
  if(world.y>.001)discard;
  float d=-world.y;
  vec3 n=normalize(normalAt);
  vec3 sky=normalize(cameraPosition-world);
  vec3 ray=normalize(vec3(sky.x*.51,.72,sky.z*.51));
  float edge=pow(1.-clamp(dot(n,ray),0.,1.),2.25);
  float grain=grit(place.xz*vec2(1.48,5.21));
  float pooling=.58+.38*grit(world.xz*vec2(1.,2.9)+vec2(.7,-1.78)*time);
  float silk=.5+.5*sin(place.x*2.4+place.z*5.96+grain);
  float line=smoothstep(.695,.995,silk);
  float pale=smoothstep(-.42,.28,-place.y);
  float folds=.5+.5*cos(32.*around+.059*sin(.862*place.x)-.741);
  vec3 blue=vec3(.031,.692,1.)*(.249+.622*edge+.16*line+.152*grain+.25*max(0.,n.y));
  vec3 amber=vec3(.632,.421,.092)*pale*exp(-.284*d);
  vec3 colour=(blue+amber)*pooling;
  colour+=.54*pale*pow(folds,3.)*vec3(.974,.765,.452);
  colour*=1.-.37*pale*pow(max(0.,1.-folds),2.);
  // As the five streaks gather, the submerged animal picks up their
  // light. Let the foam take over once its nose has broken the surface.
  float call=1.-smoothstep(35.13,35.52,time);
  float star=smoothstep(.16,.431,grit(place.xz*vec2(18.4,24.2)+place.y))*edge;
  colour+=(.26*line+.96*star)*vec3(.21,.706,.823)*call;
  colour*=exp(-mix(vec3(.53,.32,.224),vec3(.331,.191,.132),call)*max(d,0.));
  colour*=.68+1.25*call;
  gl_FragColor=vec4(colour,1.);
}`

export class Submerged{
  readonly scene=new Scene()
  private material:ShaderMaterial
  constructor(whale:Singer){
    this.material=new ShaderMaterial({uniforms:whale.uniforms,vertexShader,fragmentShader})
    // Share both the mesh and its posed skeleton with the visible half.
    const hull=new Mesh(whale.mesh.geometry,this.material)
    hull.frustumCulled=false
    this.scene.add(hull)
  }
  dispose(){this.material.dispose()}
}
