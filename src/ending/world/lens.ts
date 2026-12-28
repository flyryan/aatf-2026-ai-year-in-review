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
uniform int most;
// Light in the air stays close to what gives it, and leaves mostly forward.
vec3 glowAt(vec3 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<panelCount;i++){
    vec3 d=p-panelAt[i].xyz,n=cross(panelU[i].xyz,panelV[i].xyz);
    vec2 at=vec2(dot(d,panelU[i].xyz),dot(d,panelV[i].xyz)),half2=vec2(panelU[i].w,panelV[i].w);
    float z=dot(d,n);
    vec2 q=clamp(at,-half2,half2),o=at-q;
    float r2=dot(o,o)*1.7+z*z,area=half2.x*half2.y;
    float k=area*.16/(area*.16+r2);
    sum+=inkOf(i,q/half2*.5+.5)*k*k*(z>0.?1.7:.6);
  }
  for(int i=0;i<LAMPS;i++){
    vec3 to=lampAt[i].xyz-p;float k=lampAt[i].w/(lampAt[i].w+dot(to,to));
    sum+=lampInk[i]*k*k;
  }
  return sum;
}
void main(){
  vec4 q=back*vec4(at*2.-1.,1.,1.);
  vec3 ray=q.xyz/q.w-eye;float far=length(ray);ray/=far;
  vec4 mid=back*vec4(0.,0.,1.,1.);
  float straight=dot(ray,normalize(mid.xyz/mid.w-eye));
  float end=min(away(at)/straight,26.);
  // Every pixel starts a little further on, or the steps would show as bands.
  ivec2 g=ivec2(mod(gl_FragCoord.xy,4.));
  float jitter=(float(((g.x^g.y)&1)*8+(g.y&1)*4+(((g.x>>1)^(g.y>>1))&1)*2+(g.y>>1))+.5)/16.;
  vec3 sum=vec3(0.);float before=0.,towards=.35+1.9*pow(.5+.5*dot(ray,moonward),4.);
  for(int i=0;i<most;i++){
    float k=(float(i)+jitter)/float(most),d=end*k*k,step1=d-before;before=d;
    vec3 p=eye+ray*d;
    float smoke=.12+1.7*cloud(p*vec3(.55,.8,.55)+vec3(now*.05,-now*.022,now*.035))*cloud(p*1.9+vec3(-now*.07,now*.03,0.));
    smoke*=exp(-max(p.y,0.)*.16);
    vec3 l=glowAt(p)+moonInk*.50*towards*moonAt(p,.24);
    sum+=l*smoke*step1*exp(-d*.045);
  }
  gl_FragColor=vec4(sum*thick,1.);
}`

// Sixteen neighbours together took every step once.
const clear=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
varying vec2 at;
void main(){
  vec3 c=vec3(0.);
  for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=texture2D(scene,at+(vec2(float(i),float(j))-1.5)*texel).rgb;
  gl_FragColor=vec4(c/16.,1.);
}`
// Half size, with the size of its own blur in the alpha channel.
const halve=/* glsl */`
${depths}
uniform sampler2D scene;
uniform vec4 focus;
uniform vec2 texel;
varying vec2 at;
float disc(vec2 q){float d=away(q);return clamp((d-focus.x)/d*focus.y,-focus.z,focus.z);}
void main(){
  // All four pixels count, so that an edge between soft and sharp has no steps.
  vec2 o=texel*.5;
  // max with the 0 first: light that is no number becomes none, and does not spread.
  vec4 d=vec4(disc(at+o),disc(at-o),disc(at+vec2(o.x,-o.y)),disc(at+vec2(-o.x,o.y)));
  // Where something near stands before something far, the one is minus and the other plus.
  // Together they would come to nothing: a sharp pixel in the middle of two soft things, and a
  // dashed line along the whole edge. There what is near counts, with the size of both.
  float mean=dot(d,vec4(.25)),size=dot(abs(d),vec4(.25));
  gl_FragColor=vec4(min(vec3(12.),max(vec3(0.),texture2D(scene,at).rgb)),size>abs(mean)+1e-6?-size:mean);
}`
const blur=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform vec4 focus;
varying vec2 at;
float ring1(float r,float size){return smoothstep(r-focus.z*.2,r+focus.z*.12,size);}
void main(){
  vec4 c=texture2D(scene,at);
  float own=c.a;
  vec3 sum=c.rgb,front=vec3(0.);
  float total=1.,before=0.,count=0.,wide=0.;
  // Three rings and the middle: a fixed pattern leaves no noise behind.
  for(int i=0;i<42;i++){
    float ring=i<7?1.:i<21?2.:3.,n=ring*7.,r=ring/3.*focus.z,a=6.28319*(float(i)-(i<7?0.:i<21?7.:21.)+ring*.5)/n;
    vec4 s=texture2D(scene,at+vec2(cos(a),sin(a))*r*vec2(texel.x/texel.y,1.));
    // What lies in front spills over us. What lies behind only fills our own disc, and shows
    // through our own edge however sharp it is.
    float size=s.a>own+.0005?min(max(abs(s.a),-own),abs(own)*1.6+.0002):abs(s.a);
    float w=ring1(r,size);
    // Small lights open into discs instead of drowning in the average.
    float shine=1.+min(3.,dot(s.rgb,vec3(.3))*1.2);
    if(s.a<0.&&s.a<own-.002){front+=s.rgb*w*shine;before+=w*shine;count+=w;wide+=size*w;}
    else{sum+=s.rgb*w*shine;total+=w*shine;}
  }
  sum/=total;
  float widest=abs(own);
  if(count>.001){
    // This picture has half the pixels.
    float pixel=2.*texel.y;
    // What stands before us covers as much of us as it fills of its own disc: its edge fades
    // out evenly over what is behind, sharp or not, and has no steps where a ring begins.
    front/=before;wide/=count;
    float all=7.*ring1(focus.z/3.,wide)+14.*ring1(focus.z*2./3.,wide)+21.*ring1(focus.z,wide);
    float cover=min(1.,count/max(all,1.)),mine=smoothstep(.55,1.7,widest/pixel),part=1.-(1.-mine)*(1.-cover);
    sum=(sum*mine*(1.-cover)+front*cover)/max(part,.0001);
    // settle makes a part of a size again: this is the size that gives just this part.
    widest=part>.998?max(widest,max(wide,1.7*pixel)):pixel*(.55+1.15*(.5-sin(asin(1.-2.*part)/3.)));
  }
  gl_FragColor=vec4(sum,widest);
}`
// The rings leave a little structure. The neighbours fill it in.
const settle=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
varying vec2 at;
void main(){
  vec4 c=texture2D(scene,at);
  float k=smoothstep(.9,4.,abs(c.a)/texel.y);
  vec3 sum=c.rgb;float total=1.;
  for(int i=0;i<8;i++){
    float a=float(i)*.7854+.39;vec2 o=vec2(cos(a),sin(a))*texel*(i%2==0?1.3:2.7)*k;
    vec4 s=texture2D(scene,at+o);
    float w=smoothstep(.0,.6,abs(s.a)/max(abs(c.a),.00001));
    sum+=s.rgb*w;total+=w;
  }
  // From here on: how much of the soft picture counts, 0 to 1.
  gl_FragColor=vec4(sum/total,smoothstep(.55,1.7,c.a/texel.y));
}`
const down=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform float first;
uniform sampler2D type1;
varying vec2 at;
vec3 take(vec2 o){
  vec3 c=min(vec3(16.),max(vec3(0.),texture2D(scene,at+o*texel).rgb));
  if(first>.5){vec4 t=max(vec4(0.),texture2D(type1,at+o*texel));c=c*(1.-t.a)+min(t.rgb,vec3(16.));}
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
uniform sampler2D type1;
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
  vec4 b=texture2D(soft,q);
  return mix(max(vec3(0.),texture2D(scene,q).rgb),b.rgb,b.a);
}
void main(){
  vec2 q=at-.5;float edge=dot(q,q);
  // The last bit of glass towards the corners splits colours a little.
  vec2 split=q*edge*.0042*look.w;
  vec3 c=stage(at);
  if(look.w>0.){c.r=mix(c.r,stage(at+split).r,.85);c.b=mix(c.b,stage(at-split).b,.85);}
  // Type and the red line come after the lens, untouched by what is behind.
  vec4 word=max(vec4(0.),texture2D(type1,at));
  c=c*(1.-word.a)+word.rgb;
  c+=texture2D(air1,at).rgb+texture2D(glow,at).rgb*look.x;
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
  gl_FragColor=vec4(mix(c,display(texture2D(scene,at).rgb*(1.-word.a)+word.rgb),plain),1.);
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
  // Where type, notes and the line are drawn, with nothing behind them.
  readonly type:WebGLRenderTarget
  private readonly half:WebGLRenderTarget
  private readonly soft:WebGLRenderTarget
  private readonly calm:WebGLRenderTarget
  private readonly fog:WebGLRenderTarget
  private readonly still:WebGLRenderTarget
  private readonly falls:WebGLRenderTarget[]
  private readonly rises:WebGLRenderTarget[]
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly scene=new Scene()
  private readonly pass:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly passes:Record<'haze'|'clear'|'halve'|'blur'|'settle'|'down'|'rise'|'grade',ShaderMaterial>
  constructor(private readonly renderer:WebGLRenderer,lights:Lights,air:Air,master:boolean){
    const deep=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
    const type=deep?HalfFloatType:UnsignedByteType,plain={type,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter}
    this.stage=new WebGLRenderTarget(1,1,{type,samples:Math.min(renderer.capabilities.maxSamples,master?8:4)})
    this.stage.depthTexture=new DepthTexture(1,1,UnsignedIntType)
    const target=()=>new WebGLRenderTarget(1,1,plain)
    this.type=target();this.half=target();this.soft=target();this.calm=target();this.fog=target();this.still=target()
    this.falls=Array.from({length:levels},target);this.rises=Array.from({length:levels-1},target)
    const depth={value:this.stage.depthTexture},near={value:new Vector2(.05,260)},focus={value:new Vector4()},texel={value:new Vector2()}
    const make=(fragmentShader:string,uniforms:Record<string,IUniform>)=>new ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:NoBlending})
    this.passes={
      haze:make(haze,{...lighting(lights,air),depth,near,back:{value:new Matrix4()},thick:{value:1},most:{value:14}}),
      clear:make(clear,{texel:{value:new Vector2()},scene:{value:this.fog.texture}}),
      halve:make(halve,{depth,near,focus,texel:{value:new Vector2()},scene:{value:this.stage.texture}}),
      blur:make(blur,{focus,texel,scene:{value:this.half.texture}}),
      settle:make(settle,{texel:{value:new Vector2()},scene:{value:this.soft.texture}}),
      down:make(down,{scene:{value:null},texel:{value:new Vector2()},first:{value:1},type1:{value:this.type.texture}}),
      rise:make(rise,{scene:{value:null},wider:{value:null},texel:{value:new Vector2()},part:{value:.6}}),
      grade:make(grade,{texel,type1:{value:this.type.texture},scene:{value:this.stage.texture},soft:{value:this.calm.texture},glow:{value:this.rises[0].texture},
        air1:{value:this.still.texture},look:{value:new Vector4()},frame:{value:0},plain:{value:0}})
    }
    this.pass=new Mesh(new PlaneGeometry(),this.passes.haze);this.pass.frustumCulled=false
    this.scene.add(this.pass)
  }
  resize(w:number,h:number){
    this.stage.setSize(w,h);this.type.setSize(w,h)
    const size=(t:WebGLRenderTarget,k:number)=>t.setSize(Math.max(1,Math.ceil(w/k)),Math.max(1,Math.ceil(h/k)))
    size(this.half,2);size(this.soft,2);size(this.calm,2);size(this.fog,4);size(this.still,4)
    this.falls.forEach((t,i)=>size(t,4*2**i));this.rises.forEach((t,i)=>size(t,4*2**i))
  }
  // For a machine that can't keep up: fewer looks along the way through the air.
  light(){this.passes.haze.uniforms.most.value=10}
  private run(m:ShaderMaterial,to:WebGLRenderTarget|null){
    this.pass.material=m
    this.renderer.setRenderTarget(to);this.renderer.render(this.scene,this.camera)
  }
  get views(){
    const {haze,clear,halve,blur,settle,down,rise,grade}=this.passes
    const one=(m:ShaderMaterial,to?:WebGLRenderTarget)=>{
      const mesh=new Mesh(this.pass.geometry,m);mesh.frustumCulled=false
      return [new Scene().add(mesh),this.camera,to] as const
    }
    return [one(haze,this.fog),one(clear,this.still),one(halve,this.half),one(blur,this.soft),one(settle,this.calm),one(down,this.falls[0]),one(rise,this.rises[0]),one(grade)]
  }
  finish(look:Look,camera:PerspectiveCamera,frame:number){
    const {haze,clear,halve,blur,settle,down,rise,grade}=this.passes,{width:w,height:h}=this.stage,r=this.renderer
    r.autoClear=false
    grade.uniforms.texel.value.set(1/w,1/h)
    grade.uniforms.look.value.set(look.bloom,look.grain,look.edge,look.split)
    grade.uniforms.frame.value=frame;grade.uniforms.plain.value=look.plain
    // Nothing of the lens is seen: then nothing of it is drawn either.
    if(look.plain>=1){this.run(grade,null);r.autoClear=true;return}
    halve.uniforms.texel.value.set(1/w,1/h)
    halve.uniforms.near.value.set(camera.near,camera.far)
    halve.uniforms.focus.value.set(look.focus,look.aperture,look.widest,1)
    haze.uniforms.back.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    haze.uniforms.thick.value=look.haze
    if(look.haze>.0005){
      this.run(haze,this.fog)
      clear.uniforms.texel.value.set(1/this.fog.width,1/this.fog.height);this.run(clear,this.still)
    }else{r.setRenderTarget(this.still);r.clear()}
    this.run(halve,this.half);this.run(blur,this.soft)
    settle.uniforms.texel.value.set(1/this.soft.width,1/this.soft.height);this.run(settle,this.calm)
    let from=this.calm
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
    this.run(grade,null)
    r.autoClear=true
  }
  dispose(){
    this.stage.depthTexture?.dispose()
    for(const t of [this.stage,this.type,this.half,this.soft,this.calm,this.fog,this.still,...this.falls,...this.rises])t.dispose()
    this.pass.geometry.dispose()
    for(const m of Object.values(this.passes))m.dispose()
  }
}
