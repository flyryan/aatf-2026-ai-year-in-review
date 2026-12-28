import {ShaderMaterial,DoubleSide,Vector2,Vector3,Vector4,Matrix4,Color,DataTexture,RedFormat,RepeatWrapping,
  LinearFilter,LinearMipmapLinearFilter,CustomBlending,ZeroFactor,OneFactor,SrcAlphaFactor,OneMinusSrcAlphaFactor,
  NoBlending,type Texture,type WebGLRenderTarget} from 'three'
import {rand} from '../stage/math.ts'
import {rgb} from './kit.ts'
import {finish} from '../overture/steps.ts'

// The felt every sheet is made of. It is worked out once, in a few steps.
const n=256
let field:Uint8Array<ArrayBuffer>|undefined
export function* fibres():Generator<void>{
  if(field)return
  // Overlapping short strokes, which is what paper is at this distance.
  const f=new Float32Array(n*n)
  for(let i=0;i<n*n;i++)f[i]=(rand(i)-.5)*.35
  for(let j=0;j<2600;j++){
    if(j%900===0)yield
    const x=rand(j*3.1)*n,y=rand(j*5.7+2)*n,a=rand(j*1.3+7)*Math.PI,k=(rand(j*9.1)-.5)*.85,l=5+rand(j*2.3)*16
    for(let s=0;s<l;s++){
      const u=(Math.floor(x+Math.cos(a+s*.02)*s)%n+n)%n,v=(Math.floor(y+Math.sin(a+s*.02)*s)%n+n)%n
      f[v*n+u]+=k*Math.sin(Math.PI*s/l)
    }
  }
  field=Uint8Array.from(f,v=>Math.max(0,Math.min(255,128+v*92)))
}
function felt(){
  finish(fibres())
  const t=new DataTexture(field!,n,n,RedFormat)
  t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true
  t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
  return t
}

// Light and weather that every sheet in the scene shares.
export function world(){
  return {
    fibre:{value:felt() as Texture},
    sun:{value:new Vector3(.4,.8,.45)},sunlight:{value:new Vector3(1,1,1)},
    sky:{value:new Vector3(.3,.35,.45)},bounce:{value:new Vector3(.2,.15,.1)},
    shadow:{value:null as Texture|null},shadowAt:{value:new Matrix4()},shadowTexel:{value:1/2048},softness:{value:2.4},
    lamps:{value:Array.from({length:10},()=>new Vector4(0,-50,0,0))},lampColour:{value:new Vector3(1,.62,.26)},
    snow:{value:0},bare:{value:0},bareFrom:{value:new Vector4(6,0,-3,60)},read:{value:new Vector4(0,-99,0,1)},
    lantern:{value:0},voice:{value:1.7},hush:{value:1},haze:{value:new Vector4(.02,.04,.09,0)}
  }
}
export type World=ReturnType<typeof world>

const vertexShader=/* glsl */`
attribute vec4 paper;
attribute vec4 ink;
attribute vec2 place;
attribute vec4 rim;
varying vec4 vPaper;
varying vec4 vInk;
varying vec2 vPlace;
varying vec4 vRim;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vFar;
void main(){
  mat4 stand=modelMatrix;
  #ifdef USE_INSTANCING
  stand=modelMatrix*instanceMatrix;
  #endif
  vec4 w=stand*vec4(position,1.);
  vec4 v=viewMatrix*w;
  vPaper=paper;vInk=ink;vPlace=place;vRim=rim;vWorld=w.xyz;
  // Paper that is still folding up is squashed, and its normals are not.
  mat3 turn=mat3(stand);
  vNormal=turn*(normal/max(vec3(dot(turn[0],turn[0]),dot(turn[1],turn[1]),dot(turn[2],turn[2])),1e-6));
  vFar=length(v.xyz);
  gl_Position=projectionMatrix*v;
}`

export const lighting=/* glsl */`
uniform sampler2D fibre;
uniform vec3 sun;
uniform vec3 sunlight;
uniform vec3 sky;
uniform vec3 bounce;
uniform sampler2D shadow;
uniform mat4 shadowAt;
uniform float shadowTexel;
uniform float softness;
uniform vec4 lamps[10];
uniform vec3 lampColour;
uniform vec4 haze;
float shadeAt(vec3 p,vec3 n){
  float slope=1.-abs(dot(n,sun));
  vec4 q=shadowAt*vec4(p+n*(.025+.07*slope),1.);
  if(q.x<.002||q.x>.998||q.y<.002||q.y>.998||q.z>1.)return 1.;
  float turn=6.2831*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float lit=0.;
  for(int i=0;i<9;i++){
    float a=turn+float(i)*2.39996;
    vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.4)/9.)*softness*shadowTexel;
    lit+=step(q.z-.0009-.0011*slope,texture2D(shadow,q.xy+o).r);
  }
  return lit/9.;
}
vec3 lightAt(vec3 p,vec3 n){
  float d=dot(n,sun);
  float key=smoothstep(-.02,1.,d)*1.08;
  vec3 c=mix(bounce,sky,.5+.5*n.y);
  if(d>-.02)c+=sunlight*key*shadeAt(p,n);
  for(int i=0;i<10;i++){
    vec4 l=lamps[i];
    if(l.w<=0.)continue;
    vec3 v=l.xyz-p;float r2=dot(v,v);
    c+=lampColour*l.w*max(0.,.25+.75*dot(n,v)/sqrt(r2+.01))/(1.+1.6*r2);
  }
  return c;
}
vec3 air(vec3 c,float far){return mix(c,haze.rgb,1.-exp(-far*haze.a));}
`

const fragmentShader=/* glsl */`
uniform sampler2D writing;
uniform vec4 scale;
uniform float snow;
uniform float bare;
uniform vec4 bareFrom;
uniform vec4 read;
uniform float lantern;
uniform float voice;
uniform float hush;
uniform float power;
uniform float own;
uniform float reveal;
uniform float worn;
#ifdef TRAIN
uniform float cover;
#endif
uniform vec4 written;
uniform float fold;
uniform vec4 back;
varying vec4 vPaper;
varying vec4 vInk;
varying vec2 vPlace;
varying vec4 vRim;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vFar;
${lighting}
#ifdef PAGE
uniform sampler2D verse;
uniform vec4 verseAt;
uniform vec4 lines;
#endif
#ifdef ROOM
// The line someone asked about: its middle and half its size on the scan,
// v running down, then which way it leans and which scan it is on.
uniform vec4 chosen;
uniform vec3 leaning;
uniform vec3 chosenAt;
uniform float tile;
#endif
void main(){
  vec3 n=normalize(vNormal);
  bool rear=!gl_FrontFacing;
  if(rear)n=-n;
  if(reveal<vPlace.x||vPlace.x<worn)discard;
  #ifdef TRAIN
  if(vWorld.x>cover)discard;
  #endif
  vec2 st=vPlace*scale.xy+scale.zw;
  // The strokes stay sharp at any distance. Far away they average into
  // the colour of the surface, which is all the colour there is.
  float soft=1.-texture2D(writing,st).r;
  float grow=max(length(dFdx(st)),length(dFdy(st)))*float(textureSize(writing,0).x);
  float ink=mix(smoothstep(.34,.62,soft),soft,smoothstep(.55,1.6,grow));
  float r=length(vWorld.xz-written.xy)+1.1*(texture2D(fibre,vWorld.xz*.021).r-.5)*4.;
  ink*=smoothstep(0.,1.2,written.z-r);
  float strokes=ink;
  vec3 grain=vec3(texture2D(fibre,vPlace*.63).r-.5+.6*(texture2D(fibre,vPlace*2.7).r-.5));
  vec3 page=rear?mix(vPaper.rgb,back.rgb,back.a):vPaper.rgb;
  #ifdef PAGE
  // The sheet starts blank. Colour is ink, and it arrives with the words.
  float inked=smoothstep(0.,2.2,written.z-r)*lines.w;
  page=mix(vec3(.985,.935,.82),page,inked*smoothstep(6.6,3.4,length((vWorld.xz-vec2(7.,-3.))*vec2(.72,1.))));
  ink*=smoothstep(7.4,4.4,length((vWorld.xz-vec2(7.,-3.))*vec2(.72,1.)))*lines.w;
  strokes=ink;
  vec2 q=(vPlace*vec2(1.,-1.)-verseAt.xy)/verseAt.zw;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    float row=floor(q.y*16.);
    float seen=row<lines.x?1.:row>lines.x?0.:step(q.x,lines.y);
    float v=texture2D(verse,vec2(q.x,1.-q.y)).r*seen;
    page=mix(page,vec3(.16,.10,.16),v*(1.-bare));
    strokes=max(strokes,v);
  }
  #endif
  vec3 c=mix(page,vInk.rgb,ink*.92);
  #ifdef ROOM
  float marked=0.;
  if(abs(tile-leaning.z)<.5){
    vec2 d=vec2(st.x,1.-st.y)-chosen.xy;d-=floor(d+.5);
    vec2 e=abs(vec2(dot(d,leaning.xy),dot(d,vec2(-leaning.y,leaning.x))))-chosen.zw;
    // The scans repeat all over the town. Only the one under the glass glows.
    marked=smoothstep(.012,.0,max(e.x,e.y))*smoothstep(3.,2.2,length(vWorld-chosenAt));
  }
  #endif
  // Settled snow, thicker on flatter paper. It stays off the poem.
  float drift=smoothstep(.34,.78,n.y+(.5-texture2D(fibre,vPlace*.17).r)*.5)*snow;
  #ifdef PAGE
  drift*=smoothstep(-3.4,-.6,vWorld.x+2.6*(texture2D(fibre,vWorld.xz*.05).r-.5)+.9*sin(vWorld.z*.7));
  #endif
  c=mix(c,vec3(.80,.87,.98),drift*(1.-.55*ink));
  c*=1.+.085*grain.r;
  // Cut edges show the paper's core. Folds catch a little less light.
  float e=min(min(vRim.x,vRim.y),min(vRim.z,vRim.w));
  float px=vFar*.0011;
  float cut=1.-smoothstep(.004,.012+px,e);
  float mean=clamp(.02/(px+.02),0.,1.);
  c=mix(c,c*(1.-.24*fold)+vec3(.12,.11,.09)*(1.-fold),cut*mean);
  vec3 light=lightAt(vWorld,n);
  vec3 lit=c*light;
  // Paper is thin. A lamp inside a folded house warms its walls.
  float warm=vPaper.a*lantern;
  lit+=c*(vec3(1.35,.62,.2)*warm*power+own);
  // Lamplit panes, and the few things here that give their own light.
  if(vInk.a>.5)lit=mix(lit,(vInk.a>.9?vPaper.rgb:c)*(.25+power*2.1),clamp(vInk.a,0.,1.));
  // At the turn the paper falls away and only the writing is left.
  // Going in, the far edge of the page is reached with the rest, not after it.
  float off0=length(vWorld-bareFrom.xyz);
  if(bareFrom.w>0.)off0-=.8*max(0.,off0-11.);
  float sweep=off0+2.*(texture2D(fibre,vWorld.xz*.03+vWorld.y*.05).r-.5);
  // Outward from the hill going in. Coming back, colour spreads instead.
  float reach=bareFrom.w<0.?sweep+bareFrom.w+2.4:bareFrom.w-sweep;
  float gone=bare*smoothstep(0.,2.4,reach);
  if(gone>0.){
    vec3 lead=mix(vec3(1.,.83,.55),vInk.rgb*1.6+.25,.45);
    float near=exp(-pow(length(vWorld-read.xyz)/read.w,2.));
    vec3 glow=lead*(strokes*(.36*hush+voice*near)+cut*mean*.30*(1.-fold));
    vec3 dark=vec3(.013,.026,.055)+vec3(.022,.034,.058)*light*(.5+.5*n.y);
    if(vInk.a>.5)glow+=vPaper.rgb*power*1.1;
    lit=mix(lit,dark+glow,gone);
    float off1=(reach-.6)/.7,front=exp(-off1*off1);
    lit+=vec3(1.,.72,.36)*front*(.10+strokes*1.5);
  }
  #ifdef ROOM
  lit+=marked*mix(vec3(.16,.11,.03)+strokes*vec3(1.05,.62,.14),strokes*vec3(2.4,1.7,.8),gone);
  #endif
  gl_FragColor=vec4(air(lit,vFar),vFar);
}`

const blank=()=>{
  const t=new DataTexture(new Uint8Array([255]),1,1,RedFormat);t.needsUpdate=true;return t
}
const empty=blank()
export type PaperOptions={writing?:Texture,scale?:number,page?:{verse:Texture,at:Vector4,lines:Vector4},fold?:number,back?:number,train?:boolean}
export type Paper=ShaderMaterial & {uniforms:Record<string,{value:any}>}
export function paper(u:World,{writing=empty,scale=.25,page,fold=0,back,train}:PaperOptions={}):Paper{
  return new ShaderMaterial({
    vertexShader,fragmentShader,side:DoubleSide,blending:NoBlending,
    defines:{...(page?{PAGE:1}:train?{TRAIN:1}:{}),...('chosen' in u?{ROOM:1}:{})},
    uniforms:{...u,writing:{value:writing},scale:{value:new Vector4(scale,scale,0,0)},power:{value:0},own:{value:0},reveal:{value:1e6},worn:{value:-1e6},
      written:{value:new Vector4(0,0,1e4,0)},fold:{value:fold},
      back:{value:back===undefined?new Vector4(0,0,0,0):new Vector4(...rgb(back),1)},
      ...(train?{cover:{value:1e6}}:{}),...('chosen' in u?{tile:{value:writing.userData.tile??-1}}:{}),
      ...(page?{verse:{value:page.verse},verseAt:{value:page.at},lines:{value:page.lines}}:{})}
  }) as Paper
}

// Depth from the sun. Only the depth texture is read.
export const caster=()=>new ShaderMaterial({
  side:DoubleSide,blending:NoBlending,colorWrite:false,uniforms:{density:{value:1}},
  vertexShader:/* glsl */`
    void main(){
      vec4 w=vec4(position,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      gl_Position=projectionMatrix*viewMatrix*modelMatrix*w;
    }`,
  // Small or distant things let some of the light past.
  fragmentShader:`uniform float density;void main(){
    if(fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>density)discard;
    gl_FragColor=vec4(1.);}`
})

// Sheets seen through each other must not disturb the distance channel.
export const overlay={
  transparent:true,depthWrite:false,blending:CustomBlending,
  blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor
} as const
// Letters have no paper around them. This pass tells the lens how far away
// they are, without touching the picture.
export const stamp={
  transparent:true,depthWrite:false,blending:CustomBlending,
  blendSrc:ZeroFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:ZeroFactor
} as const
export type {WebGLRenderTarget}
export {Color,Vector2}
