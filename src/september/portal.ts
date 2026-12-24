import * as T from 'three'
import {TAU,rand,smooth} from '../stage/math.ts'
import {start,open,through,mouth,flume,depth,passageCamera} from './passage.ts'
import {water} from './light.ts'
import {calmer} from './calm.ts'

// The dive with at most three flashes a second, as in the credits. Off: as released.
const calm=false

// The surface itself spirals. Every sample in the shaft sees the same
// moving center, including the spray that comes free of the water.
const drift=`
uniform float seconds;
uniform float dive;
uniform float enter;
vec2 spine(float s) {
  float a=3.7*s+seconds*.81;
  return dive*smoothstep(.24,.89,s)*(.023+.014*s)*vec2(cos(a),sin(a));
}
`
const vertex=drift+`
varying vec2 polar;
varying vec2 chart;
varying float crest;
varying float breaker;
varying float facing;
attribute vec2 slope;

vec3 displace(float a, float s, vec2 profile, out float front, out float ridge){
  float wave=a-1.95*seconds-5.6*s-1.1*s*s;
  float wake=sin(3.*wave+.65*sin(2.*wave+7.*s));
  float ripple=sin(7.*wave-5.*s+.9*wake);
  float d=dive*smoothstep(0.,.32,s)*(1.-smoothstep(1.,1.34,s))*(1.-.56*enter*smoothstep(.895,1.,s));
  float axial=14.5*profile.y-5.17*s;
  ridge=sin(2.*wave+axial+.41*wake+.98*sin(wave+axial*.36));
  front=.65*wake+.35*ripple;
  float r=profile.x*(1.+d*(.067*front+.048*cos(2.*wave-1.1)+.062*ridge));
  vec2 xz=vec2(cos(a),sin(a))*r+spine(s);
  float y=profile.y*dive+.017*d*(.65*front+.51*sin(2.*wave+3.*s)+.63*ridge);
  return vec3(xz.x,y,xz.y);
}
void main(){
  float a=uv.x*6.28318530718;
  float s=uv.y;
  vec2 profile=vec2(length(position.xz),position.y);
  vec3 p=displace(a,s,profile,crest,breaker);
  float u,v;
  vec3 across=displace(a+.002,s,profile,u,v)-p;
  vec3 along=displace(a,s+.001,profile+.001*slope,u,v)-p;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vec3 norm=mat3(modelViewMatrix)*cross(across,along);
  facing=dot(norm/max(length(norm),1.e-10),normalize(-eye.xyz));
  chart=position.xz;
  polar=vec2(profile.x,s);
  gl_Position=projectionMatrix*eye;
}`

const fragment=water+drift+`
varying vec2 chart;
varying vec2 polar;
varying float crest;
varying float breaker;
varying float facing;
void main(){
  float s=polar.y,r=polar.x;
  float dt=max(0.,seconds-29.);
  float now=min(seconds,29.)+.079*dt+.737*(1.-exp(-1.25*dt));
  float quiet=.33*smoothstep(29.7,31.6,seconds);
  float spark=smoothstep(22.67,28.25,seconds);
  vec3 base=whorl(chart,now,.71+.19*spark,.09+spark*.947-.97*quiet);
  float deep=dive*smoothstep(.085,.493,s);
  if(deep>0.){
    // Sweep the texture along the wall, so a passing crest and the
    // glitter on it foreshorten together as the camera tips up.
    vec2 dir=chart/max(.00001,r);
    float fall=1.83*pow(s,3.39);
    vec2 spiral=turn(-1.95*seconds-5.6*s-1.1*s*s-.746*fall)*dir;
    float fold=clouds(2.8*spiral+vec2(1.71*s+2.83*fall,-.13*seconds)+.32*crest);
    float foamField=clouds(6.9*spiral+vec2(.471*seconds,4.31*s+fall*8.)+.48*fold);
    vec2 curls=turn(.211*(fold+foamField)+.035*crest+.149*breaker)*(spiral*(6.3+4.67*s));
    float fine=clouds(curls+vec2(1.527*s+fall*6.4,.17*seconds)+.24*foamField);
    float glint=abs(fine-.49+.107*crest);
    float foam=exp(-18.*glint)*(.28+.83*foamField);
    float wide=smoothstep(.27,.79,.39*fold+.46*fine+.35*foamField+.17*crest);
    float edge=smoothstep(.36,.83,crest*.51+.29*fold+.34*foamField);
    float sparkle=pow(max(.0,1.-glint*2.75),7.)*(.27+.73*edge);
    vec3 aqua=vec3(.009,.063,.114)+vec3(.006,.249,.273)*wide;
    aqua+=vec3(.048,.209,.224)*edge+vec3(.38,.667,.59)*foam;
    aqua+=vec3(.381,.514,.42)*sparkle;
    float hot=smoothstep(.44,1.18,s);
    vec3 gold=vec3(1.,.548,.168);
    vec3 lit=gold*(.15*fold+.56*edge+.47*foam);
    lit+=vec3(1.,.707,.332)*sparkle;
    vec3 inner=aqua*(1.-.44*hot)+lit*(.32+.59*hot);
    float top=smoothstep(.08,1.,breaker+.32*(foamField-.5));
    float rim=exp(-6.*abs(.32-breaker+.24*fold+.17*fine));
    inner*=.53+.49*top;
    inner+=mix(vec3(.21,.612,.66),vec3(1.,.63,.25),hot)*(.53*rim+.115*top)*(.46+.46*edge);
    // Diffuse through spray. The brightest light lives at the distant
    // end of the shaft. The nearer folds can actually cover it.
    float haze=smoothstep(.85,1.27,s);
    inner+=vec3(1.,.586,.151)*(.085*hot+1.37*haze);
    inner+=vec3(.68,.71,.64)*smoothstep(1.,1.26,s);
    inner+=vec3(1.,.478,.12)*smoothstep(.71,1.,s)*.17;
    base=mix(base,inner,deep);
  }
  // At shallow incidence the crests mirror the skylight. Fade this
  // reflection with the swell as the water slows beneath the gallery.
  float rimLight=pow(max(0.,1.-abs(facing)),4.);
  vec3 silver=mix(vec3(.282,.821,.856),vec3(1.,.717,.383),smoothstep(.52,1.,s));
  float fresnel=dive*smoothstep(.081,.289,s)*rimLight;
  base=mix(base,silver+.17*base,.616*fresnel);
  float lip=smoothstep(.918,1.,s);
  base+=vec3(1.,.69,.29)*enter*lip*(.53+.27*crest+.19*breaker);
  if(s>1. && enter>.999)discard;
  float band=mix(.979,.999,smoothstep(30.14,30.52,seconds));
  float edge=1.-smoothstep(band,1.,s)*enter;
  if(s>1.)edge=1.-enter;
  gl_FragColor=vec4(base*(1.-.73*quiet)*edge,edge);
}`

const sprayVertex=drift+`
uniform float pixels;
varying float light;
varying vec3 tint;
void main(){
  float u=fract(position.x+seconds*(.126+.144*position.y));
  float s=.048+1.041*u;
  float a=6.2831853*position.z+1.62*seconds+3.86*s;
  float r=(.109+.891*pow(max(.00001,1.-s),2.19))*(.37+.586*sqrt(position.y));
  vec2 xz=spine(s)+r*vec2(cos(a),sin(a));
  vec3 p=vec3(xz.x,dive*(.048-1.83*pow(s,3.39)),xz.y);
  vec4 view=modelViewMatrix*vec4(p,1.);
  float d=-view.z/length(modelMatrix[0].xyz);
  float scale=projectionMatrix[1][1]*pixels/max(.008,d);
  float px=(.0016+.0052*pow(position.x,3.))*(.47+r)*scale;
  gl_PointSize=clamp(px,1.3,pixels*.057);
  light=dive*smoothstep(.005,.166,u)*(1.-smoothstep(.87,1.,u))
        *smoothstep(.008,.09,d)*min(1.,px*.36)*(.47+.53*position.y);
  light*=1.-smoothstep(30.38,31.74,seconds);
  tint=mix(vec3(.45,.959,1.),vec3(1.,.739,.336),smoothstep(.18,.53,position.z));
  gl_Position=projectionMatrix*view;
}`
const sprayFragment=`
varying float light;
varying vec3 tint;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  gl_FragColor=vec4(tint,light*(.28*exp(-3.9*r)+.87*exp(-24.*r)));
}`

// Large shapes are built a piece at a time, for a scene that prepares them while
// another one plays. Asked for at once, the same pieces run through.
export function whole<T>(work:Generator<void,T>){
  let step=work.next()
  while(!step.done)step=work.next()
  return step.value
}

const sides=176,throat=200
export function* surface(){
  const n=sides,m=throat+68
  const grid=new T.PlaneGeometry(1,1,n,m)
  const {position,uv}=grid.attributes
  const slope=new T.BufferAttribute(new Float32Array(2*position.count),2)
  grid.setAttribute('slope',slope)
  for(let j=0;j<=m;j++){
    if(j%60===0)yield
    const s=j/throat,{y,r}=flume(s),next=flume(s+.001)
    for(let i=0;i<=n;i++){
      const a=TAU*i/n,k=i+j*(n+1)
      position.setXYZ(k,r*Math.cos(a),y,r*Math.sin(a))
      uv.setXY(k,i/n,s)
      slope.setXY(k,(next.r-r)*1000,(next.y-y)*1000)
    }
  }
  return grid
}
function mist(){
  const g=new T.BufferGeometry()
  const seeds=Float32Array.from({length:3*976},(_,i)=>rand(i*3+857))
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  return g
}

// Both rooms share a mesh, a clock and one set of GPU resources. The
// library owns those resources and disposes them with the other props.
export class Portal{
  private pool=new T.Scene()
  private shaft:T.PlaneGeometry
  private eye=new T.PerspectiveCamera()
  private u={seconds:{value:0},dive:{value:0},enter:{value:0},pixels:{value:1}}
  private floor:T.Object3D[]
  constructor(hall:T.Scene,shaft=whole(surface())){
    this.shaft=shaft
    const wall=calm?calmer(vertex,fragment):{vertex,fragment}
    const walls=new T.Mesh(this.shaft,new T.ShaderMaterial({
      uniforms:this.u,vertexShader:wall.vertex,fragmentShader:wall.fragment,side:T.DoubleSide
    }))
    const drops=new T.Points(mist(),new T.ShaderMaterial({
      uniforms:this.u,vertexShader:sprayVertex,fragmentShader:sprayFragment,
      depthWrite:false,transparent:true,blending:T.AdditiveBlending
    }))
    walls.frustumCulled=drops.frustumCulled=false
    this.pool.add(walls,drops)
    this.floor=[walls.clone(),drops.clone()]
    for(const part of this.floor){
      part.scale.setScalar(mouth)
      hall.add(part)
    }
  }
  prepare(t:number,h:number){
    this.u.seconds.value=t
    this.u.enter.value=smooth(open,through,t)
    this.shaft.setDrawRange(0,t>=through?6*sides*throat:Infinity)
    this.u.dive.value=depth(t)
    this.u.pixels.value=h
    for(const part of this.floor)part.visible=t>start
  }
  get view(){return [this.pool,this.eye] as const}
  draw(renderer:T.WebGLRenderer,t:number,w:number,h:number){
    this.prepare(t,h)
    passageCamera(this.eye,t,w,h)
    renderer.render(this.pool,this.eye)
  }
}
