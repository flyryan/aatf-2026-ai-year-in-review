import {CustomBlending,DoubleSide,Mesh,CylinderGeometry,ShaderMaterial,OneFactor,ZeroFactor} from 'three'
import type {Light} from './night.ts'
import {front} from './streamliner.ts'

const vertexShader=/* glsl */`
varying vec3 surface;
varying vec3 n;
void main(){
  surface=(modelMatrix*vec4(position,1.)).xyz;
  n=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
}`
const fragmentShader=/* glsl */`
uniform vec3 engine;
uniform float time;
uniform float reflected;
varying vec3 surface;
varying vec3 n;
void main(){
  vec3 v=normalize(cameraPosition-surface);
  float radial=dot(v,normalize(n));
  float l=max(engine.z-surface.z,0.);
  float edge=pow(abs(radial),2.68);
  float on=smoothstep(15.80,15.93,time);
  float age=step(15.8,time)*exp(-max(0.,time-15.8)*3.63);
  float end=1.-smoothstep(3.9,13.,l);
  float dust=(.213*on+.168*age)*edge*end*exp(-.255*l);
  gl_FragColor=vec4(vec3(1.,.781,.403)*dust*(1.-.63*reflected),0.);
}`

// A shallow downward pitch places the light on the ties ahead of
// the pilot. Rotation is about the lamp, rather than the cone centre.
export function cone(uniforms:Light){
  const g=new CylinderGeometry(.214,2.726,13,38,1,true)
  g.translate(0,-6.5,0)
  g.rotateX(Math.PI/2-.197)
  g.translate(0,2.72,front)
  return new Mesh(g,new ShaderMaterial({uniforms,vertexShader,fragmentShader,
    side:DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor}))
}
