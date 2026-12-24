import {AddEquation,CustomBlending,DoubleSide,Mesh,OneFactor,ShaderMaterial,ZeroFactor,type BufferGeometry,type IUniform} from 'three'
import type {Line} from '../world/line.ts'
import {cue,smooth} from './time.ts'

// The red line does not rest while the address is read. Four lights run along
// it through the streets. Together they pass every place once in `cue.runs`
// seconds, and there the windows turn over to another cover.
export const runners=4
export class Runner{
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  private readonly own={at:{value:0},show:{value:0}}
  constructor(line:Line,shared:Record<string,IUniform>){
    this.mesh=new Mesh((line.root.children[0] as Mesh<BufferGeometry>).geometry,new ShaderMaterial({
      uniforms:{...shared,...this.own,part:{value:line.length/runners}},transparent:true,depthWrite:false,side:DoubleSide,
      blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor,
      vertexShader:/* glsl */`attribute vec3 along;attribute vec3 info;uniform float reach;uniform vec2 size;varying vec2 k;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);vec3 eye=cameraPosition-p.xyz;float d=length(eye);
  vec3 a=cross(normalize(mat3(modelMatrix)*along),eye/d);float l=length(a);a=l>.001?a/l:vec3(1.,0.,0.);
  p.xyz+=a*info.y*max(1.5,2.4*d*reach/size.y*2.);p.y+=.06;
  k=vec2(info.x,info.y);gl_Position=projectionMatrix*viewMatrix*p;
}`,
      fragmentShader:/* glsl */`uniform float at;uniform float part;uniform float show;varying vec2 k;
void main(){
  // How far behind the light this spot lies.
  float s=mod(at-k.x,part),head=exp(-s*.9)+exp(-(part-s)*4.),tail=exp(-s*.13);
  float core=exp(-k.y*k.y*46.),air=exp(-k.y*k.y*5.)*(1.-smoothstep(.7,1.,abs(k.y)));
  vec3 c=vec3(1.,.085,.03)*tail*(core*.9+air*.16)+vec3(1.,.42,.16)*head*(core*2.6+air*.42);
  gl_FragColor=vec4(c*show,0.);
}`}))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=29;this.mesh.layers.set(1)
  }
  set(t:number){
    const show=smooth(cue.run-.3,cue.run+.5,t)*(1-smooth(cue.streets-.8,cue.streets,t))
    this.mesh.visible=show>0
    this.own.show.value=show;this.own.at.value=this.mesh.material.uniforms.part.value*(t-cue.run)/cue.runs
  }
  // The shape belongs to the line.
  dispose(){this.mesh.material.dispose()}
}
