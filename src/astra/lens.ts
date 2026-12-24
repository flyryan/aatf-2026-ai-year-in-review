import {WebGLRenderer,WebGLRenderTarget,HalfFloatType,UnsignedByteType,PlaneGeometry,
  Scene,Mesh,OrthographicCamera,ShaderMaterial,Vector2,Vector4} from 'three'
import type {Optics} from './home.ts'

const vertexShader=/* glsl */`
varying vec2 texel;
void main(){
  texel=uv;
  gl_Position=vec4(position.xy*2.,0.,1.);
}`
const down=/* glsl */`
uniform sampler2D inputMap;
uniform vec2 pitch;
uniform float selectGlow;
varying vec2 texel;
vec3 sampleAt(vec2 stepDir){
  vec3 c=texture2D(inputMap,texel+pitch*stepDir).rgb;
  float l=dot(c,vec3(.33,.55,.12));
  float hot=max(max(c.r,c.b),c.g);
  float a=smoothstep(.645,1.13,.61*hot+.39*l);
  return min(c,vec3(4.0))*mix(1.,a,selectGlow);
}
void main(){
  vec3 c=sampleAt(vec2(0.))*.25;
  c+=.125*(sampleAt(vec2(-1.,0.))+sampleAt(vec2(1.,0.)));
  c+=.125*(sampleAt(vec2(0.,-1.))+sampleAt(vec2(0.,1.)));
  c+=.0625*(sampleAt(vec2(-1.,1.))+sampleAt(vec2(1.,1.)));
  c+=.0625*(sampleAt(vec2(-1.,-1.))+sampleAt(vec2(1.,-1.)));
  gl_FragColor=vec4(c,1.);
}`
const grade=/* glsl */`
uniform sampler2D camera;
uniform sampler2D nearGlow;
uniform sampler2D midGlow;
uniform sampler2D air;
uniform float open;
uniform float emulsion;
uniform float focus;
uniform vec2 reciprocal;
uniform vec4 lensMap;
varying vec2 texel;
vec3 diffuse(sampler2D inputMap,vec2 spacing,vec2 at){
  vec3 c=texture2D(inputMap,at).rgb*.28;
  vec2 x=vec2(spacing.x,0.),y=vec2(0.,spacing.y);
  c+=.105*(texture2D(inputMap,at+x).rgb+texture2D(inputMap,at-x).rgb);
  c+=.105*(texture2D(inputMap,at+y).rgb+texture2D(inputMap,at-y).rgb);
  c+=.075*(texture2D(inputMap,at+x+y).rgb+texture2D(inputMap,at+x-y).rgb);
  c+=.075*(texture2D(inputMap,at-x+y).rgb+texture2D(inputMap,at-x-y).rgb);
  return c;
}
// A round drop at the entrance and a tapered glass at the exit. Bend the
// whole light field, including light that scattered in the city. The film
// grain and the reflections painted on the outside stay in camera space.
vec2 refractAt(vec2 st, out vec2 split){
  split=vec2(0.);
  float power=lensMap.w;
  if(power==0.)return texel;
  if(lensMap.x<0.){
    vec2 p=st*lensMap.xy;
    float r2=min(1.,dot(p,p));
    float sphere=sqrt(1.-.96*r2)-.2;
    split=vec2(-p.x,p.y)*(.86*r2*power)*reciprocal;
    return .5+st/(1.+.255*sphere*power);
  }
  vec2 wall=st*lensMap.xy;
  float side=clamp((wall.x+lensMap.z)/(54.-(44.-wall.y)*7./77.),-1.,1.);
  float s2=side*side;
  split=vec2(.86*power*side*s2*reciprocal.x,0.);
  vec2 offset=vec2(st.x*(.251*s2*s2-.042),-s2*(3.27+1.4*st.y)/lensMap.y);
  return texel+power*offset*(1.-4.*st*st);
}
void main(){
  vec2 fromCentre=texel-.5,split;
  vec2 at=refractAt(fromCentre,split);
  vec4 fig=texture2D(camera,at);
  vec3 scene=fig.rgb;
  if(lensMap.w>0.){
    scene.r=texture2D(camera,at-split).r;
    scene.b=texture2D(camera,at+split).b;
  }
  if(focus>.0001&&fig.a>.028){
    vec2 a=vec2(.803,.426);
    mat2 R=mat2(-.737368878,.675490293,-.675490293,-.737368878);
    vec3 c=scene;
    float weight=1.;
    for(int j=0;j<10;j++){
      a=R*a;
      vec2 d=a*sqrt(float(j)+.5)*.33*reciprocal*focus*fig.a;
      vec4 f=texture2D(camera,at+d);
      float w=.47+.62*smoothstep(.31,.98,f.r);
      c+=f.rgb*w;
      weight+=w;
    }
    scene=c/weight;
  }
  vec3 grad1=diffuse(nearGlow,reciprocal*3.4,at);
  vec3 grad2=diffuse(midGlow,reciprocal*8.9,at);
  vec3 grad3=diffuse(air,reciprocal*19.8,at);
  vec3 c=scene+(grad1*.25+grad2*.34+grad3*.48)*vec3(1.06,.92,.85);
  float l=dot(c,vec3(.32,.54,.14));
  c=mix(vec3(l),c,1.068);
  c*=1.033+.06*open;
  c-=vec3(.013,.014,.02);
  float edge=smoothstep(.029,.55,dot(fromCentre,fromCentre));
  c*=1.-edge*.218;
  c+=vec3(.009,.014,.037)*edge;
  vec3 hot=max(c-.812,0.);
  c=min(c,.812)+.188*(1.-exp(-hot*5.32));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(mix(fig.rgb,c+.0121*(grain-.5),emulsion),1.);
}`

// Isolate hot pinpoints before scaling down. Averaging a fine bright
// harp wire first would make its glow disappear between two pixels.
export class Lens{
  mirror:WebGLRenderTarget
  exposure:WebGLRenderTarget
  small:WebGLRenderTarget[]
  private camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private scene=new Scene()
  private pass:Mesh<PlaneGeometry,ShaderMaterial>
  private select:ShaderMaterial
  private grade:ShaderMaterial
  private targets:WebGLRenderTarget[]
  constructor(renderer:WebGLRenderer,master:boolean){
    const high=renderer.extensions.has('EXT_color_buffer_float')
    const type=high?HalfFloatType:UnsignedByteType
    this.mirror=new WebGLRenderTarget(1,1,{type})
    const samples=Math.min(renderer.capabilities.maxSamples,master?4:2)
    this.exposure=new WebGLRenderTarget(1,1,{type,samples})
    // Before grading, the largest temporary surface doubles as the
    // underwater camera. Only that surface needs a depth attachment.
    this.small=[3,8,20].map((_,i)=>new WebGLRenderTarget(1,1,{type,depthBuffer:i===0}))
    this.targets=[this.mirror,this.exposure,...this.small]
    this.select=new ShaderMaterial({vertexShader,fragmentShader:down,depthTest:false,depthWrite:false,
      uniforms:{inputMap:{value:null},pitch:{value:new Vector2()},selectGlow:{value:1}}})
    this.grade=new ShaderMaterial({vertexShader,fragmentShader:grade,depthTest:false,depthWrite:false,
      uniforms:{camera:{value:this.exposure.texture},nearGlow:{value:this.small[0].texture},
        midGlow:{value:this.small[1].texture},air:{value:this.small[2].texture},
        lensMap:{value:new Vector4(0,0,0,0)},reciprocal:{value:new Vector2()},
        open:{value:0},emulsion:{value:1},focus:{value:0}}})
    this.pass=new Mesh(new PlaneGeometry(),this.select)
    this.pass.frustumCulled=false
    this.scene.add(this.pass)
  }
  resize(w:number,h:number){
    for(const [i,den] of [2,1,3,8,20].entries())this.targets[i].setSize(Math.ceil(w/den),Math.ceil(h/den))
    this.grade.uniforms.reciprocal.value.set(1/w,1/h)
  }
  get views(){
    const pass=(m:ShaderMaterial,to?:WebGLRenderTarget)=>[new Scene().add(new Mesh(this.pass.geometry,m)),this.camera,to] as const
    return [...this.small.slice(0,2).map(to=>pass(this.select,to)),pass(this.grade)]
  }
  finish(renderer:WebGLRenderer,open:number,focus:number,emulsion=1,glass?:Optics){
    this.pass.material=this.select
    let source=this.exposure
    for(const dest of this.small){
      this.select.uniforms.inputMap.value=source.texture
      this.select.uniforms.selectGlow.value=source===this.exposure?1:0
      this.select.uniforms.pitch.value.set(.36/dest.width,.36/dest.height)
      renderer.setRenderTarget(dest)
      renderer.render(this.scene,this.camera)
      source=dest
    }
    this.pass.material=this.grade
    this.grade.uniforms.lensMap.value.set(...(glass||[0,0,0,0]))
    this.grade.uniforms.emulsion.value=emulsion
    this.grade.uniforms.open.value=open
    this.grade.uniforms.focus.value=focus
    renderer.setRenderTarget(null)
    renderer.render(this.scene,this.camera)
  }
  dispose(){
    for(const target of this.targets)target.dispose()
    this.pass.geometry.dispose()
    this.select.dispose();this.grade.dispose()
  }
}
