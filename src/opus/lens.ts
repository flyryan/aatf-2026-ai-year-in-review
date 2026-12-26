import {WebGLRenderer,DepthTexture,UnsignedIntType,WebGLRenderTarget,HalfFloatType,UnsignedByteType,PlaneGeometry,Scene,Mesh,
  OrthographicCamera,ShaderMaterial,Vector2,Vector3,Vector4} from 'three'

// How far the film's camera sees.
export const range=260

const vertexShader=/* glsl */`
varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`

// The stage keeps each pixel's distance in the alpha channel. A flat sheet
// is linear in one over distance, so opposite neighbours cancel on every
// plane and only real folds and gaps collect shade.
const shade=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform float reach;
uniform sampler2D depth;
uniform vec2 near;
float away(vec2 q){return near.x*near.y/(near.y-(near.y-near.x)*texture2D(depth,q).r);}
varying vec2 at;
void main(){
  // Whole steps to both sides, or a sloping sheet would shade itself.
  vec2 here=(floor(at/texel)+.5)*texel;
  float d=away(here);
  if(d>150.){gl_FragColor=vec4(1.);return;}
  float turn=6.2831*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float open=0.;
  for(int i=0;i<8;i++){
    float k=(float(i)+.5)/8.;
    float a=turn+float(i)*2.39996;
    vec2 o=vec2(cos(a),sin(a))*sqrt(k)*reach/d*vec2(texel.x/texel.y,1.);
    o=floor(clamp(o,-.12,.12)/texel+.5)*texel;
    float p=away(here+o),q=away(here-o);
    // Paper far in front hangs in the air. Only what is close throws shade.
    p=mix(p,d,smoothstep(.8,1.7,d-p));q=mix(q,d,smoothstep(.8,1.7,d-q));
    float u=(1./max(p,d-.9)+1./max(q,d-.9))*.5*d-1.;
    float r=max(texel.y,length(o/vec2(texel.x/texel.y,1.)));
    open+=clamp(u*d/(r*d*.62+.001)-.06,0.,1.);
  }
  gl_FragColor=vec4(vec3(1.-.78*smoothstep(0.,.62,open/8.)),1.);
}`

const down=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform float bright;
varying vec2 at;
vec3 take(vec2 o){
  vec3 c=min(texture2D(scene,at+o*texel).rgb,vec3(6.));
  return c*mix(1.,smoothstep(.78,1.7,max(max(c.r,c.g),c.b)),bright);
}
void main(){
  vec3 c=take(vec2(0.))*.25;
  c+=.125*(take(vec2(1.,0.))+take(vec2(-1.,0.))+take(vec2(0.,1.))+take(vec2(0.,-1.)));
  c+=.0625*(take(vec2(1.))+take(vec2(-1.))+take(vec2(1.,-1.))+take(vec2(-1.,1.)));
  gl_FragColor=vec4(c,1.);
}`

// Half size, shaded, with one honest distance per pixel. Gathering from this
// costs a third of gathering from the full picture.
const halve=/* glsl */`
uniform sampler2D scene;
uniform sampler2D folds;
uniform vec2 texel;
varying vec2 at;
void main(){
  vec3 c=min(texture2D(scene,at).rgb,vec3(9.))*texture2D(folds,at).r;
  gl_FragColor=vec4(c,texture2D(scene,(floor(at/texel)+.5)*texel).a);
}`

// A real aperture. Each half-size pixel gathers a disc as wide as its own
// circle of confusion, and refuses light from sharper things behind it.
const blur=/* glsl */`
uniform sampler2D scene;
uniform vec2 texel;
uniform vec4 focus;
varying vec2 at;
float disc(float d){return clamp((d-focus.x)/d*focus.y*(d>focus.x?1.:focus.w),-focus.z,focus.z);}
void main(){
  vec4 c=texture2D(scene,at);
  float own=disc(c.a);
  vec3 sum=c.rgb;
  float total=1.,widest=abs(own);
  float turn=6.2831*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  for(int i=0;i<28;i++){
    float r=sqrt((float(i)+.5)/28.)*focus.z;
    float a=turn+float(i)*2.39996;
    vec2 p=at+vec2(cos(a),sin(a))*r*vec2(texel.x/texel.y,1.);
    vec4 s=texture2D(scene,p);
    float size=disc(s.a);
    // Things in front spill over us. Things behind only fill our own disc.
    float w=s.a>c.a+.05?smoothstep(r-.0012,r+.0012,min(abs(size),abs(own)*1.6+.0002)):smoothstep(r-.0012,r+.0012,abs(size));
    sum+=s.rgb*w;total+=w;
    if(size<0.&&w>.5)widest=max(widest,min(abs(size),r*1.3));
  }
  gl_FragColor=vec4(sum/total,widest);
}`

const grade=/* glsl */`
uniform sampler2D scene;
uniform sampler2D folds;
uniform sampler2D soft;
uniform sampler2D glow0;
uniform sampler2D glow1;
uniform sampler2D glow2;
uniform vec2 texel;
uniform vec4 focus;
uniform vec4 look;
uniform vec3 tint;
uniform float frame;
uniform float plain;
varying vec2 at;
vec3 wide(sampler2D m,vec2 s){
  vec3 c=texture2D(m,at).rgb*.28;
  c+=.105*(texture2D(m,at+vec2(s.x,0.)).rgb+texture2D(m,at-vec2(s.x,0.)).rgb+texture2D(m,at+vec2(0.,s.y)).rgb+texture2D(m,at-vec2(0.,s.y)).rgb);
  c+=.075*(texture2D(m,at+s).rgb+texture2D(m,at-s).rgb+texture2D(m,at+vec2(s.x,-s.y)).rgb+texture2D(m,at+vec2(-s.x,s.y)).rgb);
  return c;
}
float noise(vec2 p){return fract(52.9829*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec4 s=texture2D(scene,at);
  float ao=0.;
  for(int i=0;i<4;i++)ao+=texture2D(folds,at+(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)*texel*1.5).r*.25;
  vec4 b=texture2D(soft,at);
  float k=smoothstep(.7,2.6,b.a/texel.y);
  // Every pixel turned its disc by a different amount. Its neighbours fill it in.
  vec2 step1=texel*2.2,step2=vec2(step1.x,-step1.y);
  b.rgb=b.rgb*.2+.2*(texture2D(soft,at+step1).rgb+texture2D(soft,at-step1).rgb+texture2D(soft,at+step2).rgb+texture2D(soft,at-step2).rgb);
  vec3 c=mix(s.rgb*ao,b.rgb,k);
  c+=(wide(glow0,texel*4.)*.20+wide(glow1,texel*10.)*.30+wide(glow2,texel*26.)*.46)*look.x;
  // Bright paper rolls off softly, the way a negative does.
  vec3 hot=max(c-.72,0.);
  c=min(c,.72)+.28*(1.-exp(-hot*2.6));
  float l=dot(c,vec3(.30,.56,.14));
  c=mix(vec3(l),c,look.y);
  c*=mix(vec3(1.),tint,smoothstep(.55,.0,l));
  vec2 q=at-.5;
  c*=1.-look.z*smoothstep(.08,.62,dot(q,q)*(1.+.35*step(texel.x,texel.y)));
  c=mix(vec3(.012,.026,.052),c,look.w);
  float grain=noise(gl_FragCoord.xy+5.588*mod(frame,64.));
  // Over a painting the lens lets go, until only the painting is left.
  gl_FragColor=vec4(mix(c+.017*(grain-.5),s.rgb,plain),1.);
}`

export type Look={
  focus:number,aperture:number,widest:number,near:number,
  bloom:number,colour:number,edge:number,open:number,tint:Vector3,reach:number,plain?:number
}
export class Lens{
  readonly stage:WebGLRenderTarget
  private folds:WebGLRenderTarget
  private half:WebGLRenderTarget
  private soft:WebGLRenderTarget
  private glow:WebGLRenderTarget[]
  private camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private scene=new Scene()
  private pass:Mesh<PlaneGeometry,ShaderMaterial>
  private passes:Record<'shade'|'down'|'halve'|'blur'|'grade',ShaderMaterial>
  readonly deep:boolean
  constructor(private renderer:WebGLRenderer,master:boolean){
    this.deep=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
    const type=this.deep?HalfFloatType:UnsignedByteType
    const plain={type,depthBuffer:false}
    this.stage=new WebGLRenderTarget(1,1,{type,samples:Math.min(renderer.capabilities.maxSamples,master?8:4)})
    // Smoothed edges blend the distances in the alpha channel. Shade between
    // folds needs the real ones, which the depth buffer still has.
    this.stage.depthTexture=new DepthTexture(1,1,UnsignedIntType)
    this.folds=new WebGLRenderTarget(1,1,{type:UnsignedByteType,depthBuffer:false})
    this.half=new WebGLRenderTarget(1,1,plain)
    this.soft=new WebGLRenderTarget(1,1,plain)
    this.glow=[0,1,2].map(()=>new WebGLRenderTarget(1,1,plain))
    const make=(fragmentShader:string,uniforms:Record<string,{value:unknown}>)=>new ShaderMaterial({
      vertexShader,fragmentShader,depthTest:false,depthWrite:false,
      uniforms:{scene:{value:this.stage.texture},texel:{value:new Vector2()},...uniforms}})
    const focus={value:new Vector4()},folds={value:this.folds.texture}
    this.passes={
      shade:make(shade,{reach:{value:.4},depth:{value:this.stage.depthTexture},near:{value:new Vector2(.12,range)}}),
      down:make(down,{bright:{value:1}}),
      halve:make(halve,{folds}),
      blur:make(blur,{focus,scene:{value:this.half.texture}}),
      grade:make(grade,{focus,folds,soft:{value:this.soft.texture},glow0:{value:this.glow[0].texture},
        glow1:{value:this.glow[1].texture},glow2:{value:this.glow[2].texture},
        look:{value:new Vector4()},tint:{value:new Vector3(1,1,1)},frame:{value:0},plain:{value:0}})
    }
    this.pass=new Mesh(new PlaneGeometry(),this.passes.shade)
    this.pass.frustumCulled=false
    this.scene.add(this.pass)
  }
  // It reads distances from the depth of a camera that sees this far.
  set range(far:number){this.passes.shade.uniforms.near.value.y=far}
  resize(w:number,h:number){
    this.stage.setSize(w,h)
    this.folds.setSize(Math.ceil(w/2),Math.ceil(h/2))
    this.half.setSize(Math.ceil(w/2),Math.ceil(h/2))
    this.soft.setSize(Math.ceil(w/2),Math.ceil(h/2))
    this.glow.forEach((g,i)=>g.setSize(Math.ceil(w/[4,10,26][i]),Math.ceil(h/[4,10,26][i])))
  }
  private run(m:ShaderMaterial,to:WebGLRenderTarget|null){
    this.pass.material=m
    this.renderer.setRenderTarget(to)
    this.renderer.render(this.scene,this.camera)
  }
  get views(){
    const {shade,down,halve,blur,grade}=this.passes
    const pass=(m:ShaderMaterial,to?:WebGLRenderTarget)=>[new Scene().add(new Mesh(this.pass.geometry,m)),this.camera,to] as const
    return [pass(shade,this.folds),pass(halve,this.half),pass(blur,this.soft),pass(down,this.glow[0]),pass(grade)]
  }
  finish(look:Look,frame:number,to:WebGLRenderTarget|null=null){
    const {shade,down,halve,blur,grade}=this.passes,{width:w,height:h}=this.stage
    for(const m of [shade,halve,blur,grade])m.uniforms.texel.value.set(1/w,1/h)
    shade.uniforms.reach.value=look.reach
    this.run(shade,this.folds)
    grade.uniforms.focus.value.set(look.focus,this.deep?look.aperture:0,look.widest,look.near)
    this.run(halve,this.half);this.run(blur,this.soft)
    let from=this.stage
    for(const g of this.glow){
      down.uniforms.scene.value=from.texture
      down.uniforms.bright.value=from===this.stage?1:0
      down.uniforms.texel.value.set(.4/g.width,.4/g.height)
      this.run(down,g)
      from=g
    }
    grade.uniforms.look.value.set(look.bloom,look.colour,look.edge,look.open)
    grade.uniforms.tint.value.copy(look.tint)
    grade.uniforms.frame.value=frame;grade.uniforms.plain.value=look.plain??0
    this.run(grade,to)
  }
  dispose(){
    this.stage.depthTexture?.dispose()
    for(const t of [this.stage,this.folds,this.half,this.soft,...this.glow])t.dispose()
    this.pass.geometry.dispose()
    for(const m of Object.values(this.passes))m.dispose()
  }
}
