import {WebGLRenderer,DepthTexture,UnsignedIntType,WebGLRenderTarget,HalfFloatType,UnsignedByteType,LinearFilter,PlaneGeometry,Scene,Mesh,
  OrthographicCamera,ShaderMaterial,Vector2,Vector4,Matrix4,NoBlending,type IUniform,type PerspectiveCamera} from 'three'
import {tone,noise,lit} from './glsl.ts'
import type {Lights} from './light.ts'
import {type Air,lighting} from './air.ts'

const vertexShader=/* glsl */`
varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`
const depths=/* glsl */`
uniform sampler2D depth;
uniform vec2 near;
float away(vec2 q){return near.x*near.y/(near.y-(near.y-near.x)*texture2D(depth,q).r);}`

// The air of the hall is never quite clear. Walk along each ray and collect
// the light that the pictures and the line leave in it.
const haze=/* glsl */`
${depths}${noise}${lit}
uniform mat4 back;
uniform vec3 eye;
uniform float now;
uniform float thick;
varying vec2 at;
const int STEPS=14;
void main(){
  vec4 q=back*vec4(at*2.-1.,1.,1.);
  vec3 ray=q.xyz/q.w-eye;float far=length(ray);ray/=far;
  vec4 mid=back*vec4(0.,0.,1.,1.);
  float straight=dot(ray,normalize(mid.xyz/mid.w-eye));
  float end=min(away(at)/straight,26.);
  // Every pixel starts a little further on, or the steps would show as bands.
  float jitter=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  vec3 sum=vec3(0.);float before=0.;
  for(int i=0;i<STEPS;i++){
    float k=(float(i)+jitter)/float(STEPS),d=end*k*k,step1=d-before;before=d;
    vec3 p=eye+ray*d;
    float smoke=.35+1.3*cloud(p*vec3(.55,.8,.55)+vec3(now*.05,-now*.022,now*.035))*cloud(p*1.9+vec3(-now*.07,now*.03,0.));
    smoke*=exp(-max(p.y,0.)*.16);
    sum+=lightAt(p,vec3(0.,1.,0.),6.)*smoke*step1*exp(-d*.05);
  }
  gl_FragColor=vec4(sum*thick,1.);
}`

// Half size, with the size of its own blur in the alpha channel.
const halve=/* glsl */`
${depths}
uniform sampler2D scene;
uniform vec4 focus;
varying vec2 at;
void main(){
  float d=away(at);
  float disc=clamp((d-focus.x)/d*focus.y*(d>focus.x?1.:focus.w),-focus.z,focus.z);
  gl_FragColor=vec4(min(texture2D(scene,at).rgb,vec3(12.)),disc);
}`
const blur=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform vec4 focus;
varying vec2 at;
void main(){
  vec4 c=texture2D(scene,at);
  float own=c.a;
  vec3 sum=c.rgb;
  float total=1.,widest=abs(own);
  float turn=6.2831*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  for(int i=0;i<30;i++){
    float r=sqrt((float(i)+.5)/30.)*focus.z,a=turn+float(i)*2.39996;
    vec4 s=texture2D(scene,at+vec2(cos(a),sin(a))*r*vec2(texel.x/texel.y,1.));
    // What lies in front spills over us. What lies behind only fills our own disc.
    float size=s.a>own+.0005?min(abs(s.a),abs(own)*1.6+.0002):abs(s.a);
    float w=smoothstep(r-.0012,r+.0012,size);
    // Small lights open into discs instead of drowning in the average.
    w*=1.+min(3.,dot(s.rgb,vec3(.3))*1.2);
    sum+=s.rgb*w;total+=w;
    if(s.a<0.&&w>.5)widest=max(widest,min(abs(s.a),r*1.3));
  }
  gl_FragColor=vec4(sum/total,widest);
}`
const down=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform float first;
varying vec2 at;
vec3 take(vec2 o){
  vec3 c=min(texture2D(scene,at+o*texel).rgb,vec3(16.));
  float l=max(max(c.r,c.g),c.b);
  return c*mix(1.,smoothstep(.45,1.5,l)*.9+.1,first);
}
void main(){
  vec3 c=take(vec2(0.))*.25;
  c+=.125*(take(vec2(1.,0.))+take(vec2(-1.,0.))+take(vec2(0.,1.))+take(vec2(0.,-1.)));
  c+=.0625*(take(vec2(1.))+take(vec2(-1.))+take(vec2(1.,-1.))+take(vec2(-1.,1.)));
  gl_FragColor=vec4(c,1.);
}`
const rise=/* glsl */`
uniform sampler2D scene;
uniform sampler2D wider;
uniform vec2 texel;
uniform float part;
varying vec2 at;
void main(){
  vec3 c=vec3(0.);
  for(int i=0;i<9;i++){vec2 o=vec2(float(i%3),float(i/3))-1.;c+=texture2D(wider,at+o*texel).rgb*(1.-.5*abs(o.x))*(1.-.5*abs(o.y))*.25;}
  gl_FragColor=vec4(mix(texture2D(scene,at).rgb,c,part),1.);
}`
const grade=/* glsl */`
${tone}
uniform sampler2D scene;
uniform sampler2D soft;
uniform sampler2D glow;
uniform sampler2D air1;
uniform vec2 texel;
uniform vec4 look;
uniform float frame;
uniform float plain;
varying vec2 at;
float grain1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 stage(vec2 q){
  vec4 s=texture2D(scene,q),b=texture2D(soft,q);
  vec2 step1=texel*2.,step2=vec2(step1.x,-step1.y);
  float k=smoothstep(.6,2.4,b.a/texel.y);
  vec3 c=b.rgb*.2+.2*(texture2D(soft,q+step1).rgb+texture2D(soft,q-step1).rgb+texture2D(soft,q+step2).rgb+texture2D(soft,q-step2).rgb);
  return mix(s.rgb,c,k);
}
void main(){
  vec2 q=at-.5;float edge=dot(q,q);
  // The last bit of glass towards the corners splits colours a little.
  vec2 split=q*edge*.0042*look.w;
  vec3 c=stage(at);
  if(look.w>0.){c.r=mix(c.r,stage(at+split).r,.85);c.b=mix(c.b,stage(at-split).b,.85);}
  vec2 a4=texel*5.;
  vec3 air2=texture2D(air1,at).rgb*.28+.18*(texture2D(air1,at+a4).rgb+texture2D(air1,at-a4).rgb+texture2D(air1,at+vec2(a4.x,-a4.y)).rgb+texture2D(air1,at+vec2(-a4.x,a4.y)).rgb);
  c+=air2+texture2D(glow,at).rgb*look.x;
  c*=1.-look.z*smoothstep(.06,.6,edge*(1.+.35*step(texel.x,texel.y)));
  // Up to its middle tones a picture stays as painted. Light rolls off above.
  const float a=.58;
  float l=max(max(c.r,c.g),c.b);
  float top=l<a?l:a+(1.-a)*(1.-exp(-(l-a)/(1.-a)));
  vec3 rolled=c*(top/max(l,.0001));
  rolled=mix(rolled,vec3(top),.42*smoothstep(1.2,7.,l));
  c=display(rolled);
  float g=grain1(floor(gl_FragCoord.xy)+fract(frame*.6180339)*97.)-.5;
  c+=g*.022*look.y*(1.-.55*dot(c,vec3(.33)));
  // For the first picture the lens lets go, until only the painting is left.
  gl_FragColor=vec4(mix(c,display(texture2D(scene,at).rgb),plain),1.);
}`

export interface Look{
  // Metres that are sharp, and how fast the rest gets soft. `widest` is the
  // largest disc, as a part of the picture's height.
  focus:number,aperture:number,widest:number
  bloom:number,grain:number,edge:number,split:number,haze:number,plain:number
}
const levels=5
export class Lens{
  readonly stage:WebGLRenderTarget
  private readonly half:WebGLRenderTarget
  private readonly soft:WebGLRenderTarget
  private readonly fog:WebGLRenderTarget
  private readonly falls:WebGLRenderTarget[]
  private readonly rises:WebGLRenderTarget[]
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly scene=new Scene()
  private readonly pass:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly passes:Record<'haze'|'halve'|'blur'|'down'|'rise'|'grade',ShaderMaterial>
  constructor(private readonly renderer:WebGLRenderer,lights:Lights,air:Air,master:boolean){
    const deep=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
    const type=deep?HalfFloatType:UnsignedByteType,plain={type,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter}
    this.stage=new WebGLRenderTarget(1,1,{type,samples:Math.min(renderer.capabilities.maxSamples,master?8:4)})
    this.stage.depthTexture=new DepthTexture(1,1,UnsignedIntType)
    const target=()=>new WebGLRenderTarget(1,1,plain)
    this.half=target();this.soft=target();this.fog=target()
    this.falls=Array.from({length:levels},target);this.rises=Array.from({length:levels-1},target)
    const depth={value:this.stage.depthTexture},near={value:new Vector2(.05,260)},focus={value:new Vector4()},texel={value:new Vector2()}
    const make=(fragmentShader:string,uniforms:Record<string,IUniform>)=>new ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:NoBlending})
    this.passes={
      haze:make(haze,{...lighting(lights,air),depth,near,back:{value:new Matrix4()},thick:{value:1}}),
      halve:make(halve,{depth,near,focus,scene:{value:this.stage.texture}}),
      blur:make(blur,{focus,texel,scene:{value:this.half.texture}}),
      down:make(down,{scene:{value:null},texel:{value:new Vector2()},first:{value:1}}),
      rise:make(rise,{scene:{value:null},wider:{value:null},texel:{value:new Vector2()},part:{value:.6}}),
      grade:make(grade,{texel,scene:{value:this.stage.texture},soft:{value:this.soft.texture},glow:{value:this.rises[0].texture},
        air1:{value:this.fog.texture},look:{value:new Vector4()},frame:{value:0},plain:{value:0}})
    }
    this.pass=new Mesh(new PlaneGeometry(),this.passes.haze);this.pass.frustumCulled=false
    this.scene.add(this.pass)
  }
  resize(w:number,h:number){
    this.stage.setSize(w,h)
    const size=(t:WebGLRenderTarget,k:number)=>t.setSize(Math.max(1,Math.ceil(w/k)),Math.max(1,Math.ceil(h/k)))
    size(this.half,2);size(this.soft,2);size(this.fog,4)
    this.falls.forEach((t,i)=>size(t,4*2**i));this.rises.forEach((t,i)=>size(t,4*2**i))
  }
  private run(m:ShaderMaterial,to:WebGLRenderTarget|null){
    this.pass.material=m
    this.renderer.setRenderTarget(to);this.renderer.render(this.scene,this.camera)
  }
  get views(){
    const {haze,halve,blur,down,rise,grade}=this.passes
    const one=(m:ShaderMaterial,to?:WebGLRenderTarget)=>{
      const mesh=new Mesh(this.pass.geometry,m);mesh.frustumCulled=false
      return [new Scene().add(mesh),this.camera,to] as const
    }
    return [one(haze,this.fog),one(halve,this.half),one(blur,this.soft),one(down,this.falls[0]),one(rise,this.rises[0]),one(grade)]
  }
  finish(look:Look,camera:PerspectiveCamera,frame:number){
    const {haze,halve,blur,down,rise,grade}=this.passes,{width:w,height:h}=this.stage,r=this.renderer
    r.autoClear=false
    grade.uniforms.texel.value.set(1/w,1/h)
    halve.uniforms.near.value.set(camera.near,camera.far)
    halve.uniforms.focus.value.set(look.focus,look.aperture,look.widest,1)
    haze.uniforms.back.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    haze.uniforms.thick.value=look.haze
    if(look.haze>.0005)this.run(haze,this.fog)
    else{r.setRenderTarget(this.fog);r.setClearColor(0,1);r.clear()}
    this.run(halve,this.half);this.run(blur,this.soft)
    let from=this.soft
    down.uniforms.first.value=1
    for(const t of this.falls){
      down.uniforms.scene.value=from.texture;down.uniforms.texel.value.set(1/from.width,1/from.height)
      this.run(down,t);from=t;down.uniforms.first.value=0
    }
    for(let i=levels-2;i>=0;i--){
      rise.uniforms.scene.value=this.falls[i].texture;rise.uniforms.wider.value=from.texture
      rise.uniforms.texel.value.set(1/from.width,1/from.height)
      this.run(rise,this.rises[i]);from=this.rises[i]
    }
    grade.uniforms.look.value.set(look.bloom,look.grain,look.edge,look.split)
    grade.uniforms.frame.value=frame;grade.uniforms.plain.value=look.plain
    this.run(grade,null)
    r.autoClear=true
  }
  dispose(){
    this.stage.depthTexture?.dispose()
    for(const t of [this.stage,this.half,this.soft,this.fog,...this.falls,...this.rises])t.dispose()
    this.pass.geometry.dispose()
    for(const m of Object.values(this.passes))m.dispose()
  }
}
