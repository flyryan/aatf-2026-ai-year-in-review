import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {K,cues,lights,town} from './place.ts'
import {base,f,path} from './glsl.ts'

type Uniforms=Record<string,T.IUniform>
function attributes(g:T.InstancedBufferGeometry,keep?:(i:number)=>boolean){
  const {block,rank,wake}=town()
  const all=Array.from({length:lights},(_,i)=>i),used=keep?all.filter(keep):all
  const pick=(from:ArrayLike<number>,n:number)=>{
    const a=new Float32Array(used.length*n)
    used.forEach((i,j)=>{for(let k=0;k<n;k++)a[j*n+k]=from[i*n+k]})
    return new T.InstancedBufferAttribute(a,n)
  }
  g.setAttribute('home',pick(block.home,4))
  g.setAttribute('flight',pick(block.flight,4))
  g.setAttribute('variety',pick(block.variety,4))
  g.setAttribute('paths',pick(block.paths,3))
  g.setAttribute('wake',new T.InstancedBufferAttribute(new Float32Array(used.flatMap(i=>[wake[i],rank[i]])),2))
  g.setAttribute('number',new T.InstancedBufferAttribute(new Float32Array(used),1))
  g.instanceCount=used.length
}

// Where words stand, at the bottom of the picture and upright also at its
// top, the lights step back.
const quiet='varying float quiet;\n'
const still=`
  quiet=1.;
  if(gl_Position.w>.05){float up=gl_Position.y/gl_Position.w;quiet=1.-.82*max(calm.x*smoothstep(-.58,-.76,up),calm.y*smoothstep(.70,.84,up));}`
const colours=`
vec3 warmth(float r,float s){
  float j=r/4.9+.04*(s-.5);
  vec3 brass=vec3(1.,.575,.215),lamp=vec3(1.,.76,.38),fire=vec3(1.,.91,.69);
  return mix(mix(fire,lamp,smoothstep(.06,.24,j)),brass,smoothstep(.34,.90,j));
}`
// While the visitor flies through the whirl, windows pass him in one or two
// pictures. Then a large one gives no more light than a small one, or whole
// parts of the picture would flash: not good for anybody, and bad for some.
const dive='float dive(float t){return ease(21.4,22.8,t)*(1.-ease(24.6,25.4,t));}\n'
// One pane of glass with light behind it. On the wall it is a window with a
// sash. In the air it turns along its way and catches the light.
const paneVertex=path+colours+quiet+dive+`uniform vec2 calm;
uniform float focus,blur;
varying vec2 box;
varying vec4 ink;
varying vec4 form;
void main(){
  float e=2.3;
  float glow=shining(time);
  if(glow<.003){gl_Position=vec4(0.,0.,-3.,1.);return;}
  float r,u,rr,uu;
  vec3 c=where(time,r,u);
  vec3 next=where(time+.012,rr,uu);
  vec4 q=modelViewMatrix*vec4(c,1.),n=modelViewMatrix*vec4(next,1.);
  float loose=time<${f(cues.settle)}?1.-ease(.86,1.,settled(time)):flying(time);
  float line=time>${f(cues.flat-.4)}?flat_(time):0.;
  // On the wall
  float side=home.w;
  vec3 ax=(modelViewMatrix*vec4(${f(K*.36667)}*(1.-abs(side)),0.,-${f(K*.36667)}*side,0.)).xyz;
  vec3 ay=(modelViewMatrix*vec4(0.,${f(K*.2375)},0.,0.)).xyz;
  // In the air
  vec2 way=n.xy/max(.05,-n.z)-q.xy/max(.05,-q.z);
  vec2 dir=normalize(way+vec2(1.e-7,0.));
  float roll=.967*sin(flight.w*6.28+time*2.58+variety.z*2.25);
  float bank=.36+.64*abs(cos(roll));
  float grand=pow(variety.x,15.);
  float size=(.020+.036*variety.x+.085*grand)*mix(1.,.42+.58*smoothstep(.2,2.6,r),loose);
  // Close by they are windows again.
  size*=mix(1.,1.75,loose*(1.-smoothstep(2.,8.,-q.z)));
  if(time<${f(cues.settle)})size=.012+.022*variety.x;
  size=mix(size,.020,line);
  float tall=size*mix(bank*(.42+.18*variety.y),.55,line);
  vec3 bx=vec3(dir*size,0.),by=vec3(vec2(-dir.y,dir.x)*tall,0.);
  ax=mix(ax,bx,loose);ay=mix(ay,by,loose);
  // Never smaller than a pixel: dimmer instead.
  float d=max(.05,-q.z);
  float reach=length(ay),least=d*.00085;
  float thin=min(1.,reach/least);
  float grow=max(1.,least/max(reach,1.e-5));
  // Out of focus a light becomes a soft disc.
  float coc=blur*abs(1./d-1./focus)*d*.018*loose;
  // The shutter is open for a moment: what passes near leaves a streak.
  // Only at the edges of the picture: ahead everything stays sharp.
  vec2 off=(projectionMatrix*q).xy/max(.05,-q.z);
  float run=length(n.xy/max(.05,-n.z)-q.xy/d)*d*.62*loose*step(${f(cues.lift)},time)*(1.-line)*(.10+.90*smoothstep(.55,1.15,length(off)));
  float lx=length(ax)*grow+coc+run,ly=length(ay)*grow+coc;
  vec3 nx=normalize(ax),ny=normalize(ay);
  q.xyz+=nx*position.x*e*lx+ny*position.y*e*ly;
  gl_Position=projectionMatrix*q;
  gl_Position.z-=.0012*(1.-loose)*gl_Position.w/max(1.,d*.2);${still}
  box=position.xy*e;
  float soft=coc/max(.0001,ly);
  float area=(length(ax)*grow*length(ay)*grow+.00002)/(lx*ly);
  float lampy=.30+.70*variety.w;
  float wave=0.;
  if(time>${f(cues.one)}&&wake.x<time)wave=exp(-(time-wake.x)*3.2);
  float energy=mix(lampy,.40+.62*variety.z+.9*grand,loose);
  energy=mix(energy,1.25,line);
  if(wake.y<10.&&time<${f(cues.lift)})energy=1.;
  energy*=1.+1.3*wave;
  vec3 wall=mix(vec3(.80,.36,.09),vec3(.96,.66,.27),variety.z);
  wall=mix(wall,vec3(.42,.74,.80),step(.952,variety.w)*(1.-step(wake.y,99.)));
  if(wake.y<10.)wall=vec3(.98,.70,.31);
  vec3 air=time<${f(cues.settle)}?mix(vec3(1.,.66,.26),vec3(1.,.80,.46),variety.z):warmth(r,variety.y);
  vec3 col=mix(wall,air,loose);
  col=mix(col,vec3(1.,.80,.42),line);
  // How much of the picture it covers, and how much it may. One in twelve may
  // cover more: enough to see that they are windows. Upright they come closer.
  float fly=loose*dive(time),shown=length(ax)*length(ay)*grow*grow*projectionMatrix[0][0]*projectionMatrix[1][1]/(d*d);
  float most=mix(.00015,.002*min(1.,.25+.75*aspect),step(.92,fract(number*.61803)));
  float near=smoothstep(.10,.55,d)*mix(1.,pow(min(1.,most/max(shown,1.e-7)),.75),fly);
  ink=vec4(col*energy*glow*thin*mix(1.,sqrt(area),.75+.25*fly)*near,1.);
  form=vec4(max(soft,.35*run/max(.0001,length(ax)*grow+run)),1.-loose,.5*sin(roll),line);
}`
const paneFragment=quiet+`
varying vec2 box;
varying vec4 ink;
varying vec4 form;
${tone}
void main(){
  vec2 p=box;
  float aa=clamp(length(fwidth(p))*.55,.004,1.4);
  float soft=clamp(form.x,0.,1.)*.9;
  // From a rectangle to a disc as it leaves the plane of focus
  float d=mix(max(abs(p.x),abs(p.y))-1.,length(p)-1.05,clamp(form.x*1.4,0.,1.));
  float s=1.-smoothstep(-aa-soft*.25,aa+soft*.45,d);
  float detail=1.-smoothstep(.10,.5,aa+soft);
  // A window: sash, blind and a warm sill
  float rail=1.-smoothstep(.03,.03+aa,abs(p.y-.34));
  float sash=1.-smoothstep(.026,.026+aa,abs(p.x));
  float blind=step(.5,fract(p.y*9.+.3))*smoothstep(.42,.5,p.y);
  float inside=1.+detail*(-.62*max(rail,sash)*(1.-form.w)-.24*blind*form.y+.30*(-p.y)*form.y-.16*abs(p.x));
  // In the air: bright rim, light running across the glass
  float rim=1.-smoothstep(.05,.10+aa,abs(d+.09));
  float gleam=smoothstep(.35,0.,abs(p.x*.8+p.y*.5+form.z*2.));
  inside+=detail*(1.-form.y)*(.55*rim+.45*gleam-.42);
  float halo=exp(-2.6*max(0.,d))*.16*(1.-s)*smoothstep(2.3,1.3,max(abs(p.x),abs(p.y)));
  vec3 c=ink.rgb*(s*max(0.,inside)+halo*vec3(1.,.72,.45));
  c*=quiet;gl_FragColor=vec4(light(min(c,vec3(1.)))+max(c-1.,0.)*1.6,1.);
}`

const trailVertex=path+colours+quiet+dive+`uniform vec2 calm;
varying vec4 ink;
varying float edge;
void main(){
  float along=position.x;
  float since=time-liftOff();
  if((time>${f(cues.settle)}&&since<.3)||time<-1.2){gl_Position=vec4(0.,0.,-3.,1.);return;}
  bool falling=time<=${f(cues.settle)};
  float span=falling?.10:(.22+.50*variety.w+.55*step(.966,variety.x));
  float t=time-along*span;
  float r,u,rr,uu,h=span/16.;
  vec3 c=where(t,r,u),n=where(t+h,rr,uu),o=where(t-h,rr,uu);
  vec4 q=modelViewMatrix*vec4(c,1.),m=modelViewMatrix*vec4(n,1.);
  float d=max(.05,-q.z);
  vec2 dir=normalize(m.xy/max(.05,-m.z)-q.xy/d+vec2(1.e-7,0.));
  float hot=pow(variety.x,14.);
  float wide=.0060+.008*hot;
  float least=d*.0008,thin=min(1.,wide/least);
  q.xy+=vec2(-dir.y,dir.x)*position.y*max(wide,least)*2.;
  gl_Position=projectionMatrix*q;${still}
  edge=position.y*2.;
  float show=falling?ease(.05,.5,settled(time))*(1.-ease(.9,1.,settled(time)))*.5:ease(.3,.9,since-along*span);
  show*=1.-.8*(time>${f(cues.flat-.4)}?flat_(time):0.);
  // A light that starts its way again leaves no line across the whirl.
  if(!falling&&max(length(n-c),length(o-c))>${f(1.3)}*max(.35,h*16.))show=0.;
  ink=vec4(warmth(r,variety.y),(.62+.6*hot)*show*thin*pow(1.-along,1.5)*mix(smoothstep(.15,.8,d),smoothstep(.7,5.,d),dive(time)));
}`
const trailFragment=quiet+`
varying vec4 ink;
varying float edge;
${tone}
void main(){gl_FragColor=vec4(light(ink.rgb*ink.a*exp(-1.6*edge*edge))*quiet,1.);}`

export function panes(uniforms:Uniforms){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  g.setIndex([0,1,2,2,1,3])
  attributes(g)
  return glowing(g,paneVertex,paneFragment,uniforms,12)
}
export function trails(uniforms:Uniforms){
  const g=new T.InstancedBufferGeometry(),n=16,xy:number[]=[],index:number[]=[]
  for(let i=0;i<=n;i++){
    xy.push(i/n,-1,0,i/n,1,0)
    if(i<n)index.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(index)
  const {variety,flight}=town().block
  attributes(g,i=>variety[4*i]>.76||flight[4*i]<19)
  return glowing(g,trailVertex,trailFragment,uniforms,11)
}
export function glowing(g:T.BufferGeometry,vertexShader:string,fragmentShader:string,uniforms:Uniforms,order:number){
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,side:T.DoubleSide}))
  mesh.material.forceSinglePass=true
  mesh.frustumCulled=false;mesh.renderOrder=order
  return mesh
}
export {base}
