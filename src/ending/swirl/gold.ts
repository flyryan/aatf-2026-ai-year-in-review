import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {cues,model} from './place.ts'
import {base,f,stream,v} from './glsl.ts'
import {glowing} from './lights.ts'

// The model that was turned down: thick gold wire along the paper's flow.
// One tube, drawn once for each line of the flow, shaped on the card.
export const stroke={from:[-4.6,-.75,-9.6] as const,to:[5.4,6.1,-9.6] as const,time:.34}
// How it is shown: leaning far towards the visitor, clear of its words
const over=1.22,lift=.36,size=model.size*.94
const shape=base+stream()+`
uniform float time,power,turned;
const vec3 middle=${v([model.at[0],model.at[1]+lift,model.at[2]])};
float still(float t){float a=min(t,${f(cues.stroke)}),b=clamp(t-${f(cues.stroke)},0.,.7);return .21*(a+b-b*b/1.4);}
vec3 wire(float row,float s,float turn){
  vec4 p=flowAt(row,s);
  float a=p.w+p.y+turn+still(time);
  // Leaning far over, it opens: we look down through its hollow middle.
  vec3 q=vec3(p.x*1.12*cos(a),p.z*.86,p.x*1.12*sin(a));
  return middle+${f(size)}*vec3(q.x*.985+q.y*.17,(q.y*.985-q.x*.17)*${f(+Math.cos(over).toFixed(4))}+q.z*${f(+Math.sin(over).toFixed(4))},(q.y*.985-q.x*.17)*${f(+Math.sin(over).toFixed(4))}-q.z*${f(+Math.cos(over).toFixed(4))});
}
// Seconds since the red line reached this place.
float hit(vec3 p){
  vec2 a=${v(stroke.from)}.xy,b=${v(stroke.to)}.xy;
  // Seen from the visitor's place, the stroke lies in front of the model.
  vec2 q=(p.xy-vec2(0.,1.7))*(11.4/(1.8-p.z))+vec2(0.,1.7);
  vec2 d=b-a;float l=length(d);d/=l;
  float u=clamp(dot(q-a,d)/l,0.,1.),far=abs(dot(q-a,vec2(-d.y,d.x)));
  if(turned>.5)u=1.-u;
  return time-${f(cues.stroke)}-${f(stroke.time)}*u-.115*far;
}`
const vertex=shape+`
attribute vec4 strand;
varying vec3 at,normal_,ink;
varying float age,along,depth,tip_,grown_;
void main(){
  // Each wire is drawn from its outer end inwards, some sooner, some later.
  float grown=ease(0.,1.,(time-.55-1.25*fract(strand.w*5.))/1.35);
  float s=position.x*grown,row=strand.x,turn=strand.y;
  if(grown<.004){gl_Position=vec4(0.,0.,-3.,1.);return;}
  vec3 p=wire(row,s,turn),a=wire(row,max(0.,s-.004),turn),b=wire(row,min(1.,s+.004),turn);
  vec3 dir=normalize(b-a+vec3(1.e-6)),out_=normalize(p-middle+vec3(0.,.001,0.));
  vec3 side=normalize(cross(dir,out_)),up=cross(side,dir);
  float g=position.y*6.2831853;
  vec3 n=cos(g)*side+sin(g)*up;
  age=hit(p);
  float thick=strand.z*smoothstep(0.,.10,s)*(1.-smoothstep(.80,1.,position.x))*(.55+.45*sin(3.1416*s));
  // The weight goes first: a tube becomes a line. Then the line sinks.
  float thin=smoothstep(0.,.42,age);
  thick=mix(thick,.0035,thin);
  float sink=max(0.,age-.28);
  p.y-=sink*sink*(1.0+1.5*strand.w)*(.75+.5*sin(s*9.+row));
  p.xz+=(p.xz-middle.xz)*.05*sink;
  p+=n*thick;
  at=(modelMatrix*vec4(p,1.)).xyz;normal_=n;along=s*60.+row;
  depth=length(p.xz-middle.xz)/4.4;
  ink=mix(vec3(1.,.76,.30),mix(vec3(1.,.62,.20),vec3(1.,.88,.55),fract(strand.w*7.)),.5);
  tip_=position.x;grown_=grown;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=base+tone+`
uniform float time,power;
varying vec3 at,normal_,ink;
varying float age,along,depth,tip_,grown_;
// A dark studio with the city below, a tall warm window on the left and a
// cold one on the right, as goldsmiths light their work.
vec3 room(vec3 r){
  vec3 c=mix(vec3(.62,.36,.12),vec3(.05,.075,.10),smoothstep(-.85,.10,r.y));
  c+=vec3(1.,.90,.72)*3.4*smoothstep(.24,.03,abs(r.x+.50-.22*r.y))*smoothstep(-.35,.25,r.y)*smoothstep(-.35,.1,r.z);
  c+=vec3(.48,.66,.82)*.95*smoothstep(.10,.01,abs(r.x-.80+.1*r.y))*smoothstep(-.5,.1,r.y);
  c+=vec3(1.,.86,.62)*1.5*smoothstep(.72,.97,r.y);
  c+=vec3(1.,.55,.20)*.55*smoothstep(.55,.98,-r.y);
  return c;
}
void main(){
  vec3 n=normalize(normal_),view=normalize(cameraPosition-at),r=reflect(-view,n);
  float facing=max(0.,dot(n,view));
  float dust=noise2(vec2(along*2.7,along*.31))*.65+hash(floor(along*14.))*.35;
  float gone=smoothstep(.62,1.75,age);
  if(dust<gone)discard;
  vec3 f0=ink;
  vec3 c=room(r)*(f0+(1.-f0)*pow(1.-facing,5.));
  c+=f0*vec3(.26,.18,.095)*(.35+.65*max(0.,n.y*.5+.5));
  // Deep inside, wires keep the light from one another.
  c*=mix(.46,1.,smoothstep(.06,.60,depth))*mix(.62,1.,smoothstep(-20.,-11.,at.z));
  // The end that is still being drawn glows.
  c+=vec3(1.,.62,.22)*1.8*smoothstep(.93,1.,tip_)*step(grown_,.999);
  // Where the line passed, the metal cools to a thin drawn line.
  float line=smoothstep(.02,.40,age);
  float flash=exp(-22.*max(0.,age))*step(0.,age);
  c=mix(c,vec3(.86,.58,.24)*(.28+.75*noise2(vec2(along*.6,3.))),line);
  c+=vec3(1.,.30,.16)*flash*.9;
  c=1.-exp(-c*1.45);
  gl_FragColor=vec4(light(c*power),1.);
}`
const dustVertex=shape+`
attribute vec4 strand,seed;
varying vec3 ink;
void main(){
  vec3 p=wire(strand.x,position.x,strand.y);
  float t=hit(p)-.55-.75*seed.x;
  float span=1.1+1.5*seed.y;
  if(t<0.||t>span){gl_Position=vec4(0.,0.,-3.,1.);return;}
  float s=t+.27+.5*seed.x;
  p.y-=s*s*(1.0+1.5*strand.w)*.85;
  p.xz+=(p.xz-middle.xz)*.05*s;
  p+=vec3(sin(seed.z*40.+t*2.2),.35*sin(seed.w*50.+t*3.),cos(seed.w*40.+t*1.9))*.10*t;
  p.xz+=(vec2(noise2(p.xy*1.7),noise2(p.zy*1.7+9.))-.5)*t*.55;
  vec4 q=modelViewMatrix*vec4(p,1.);
  float d=max(.1,-q.z);
  q.xy+=uv*(.007+.016*seed.z*seed.z)*1.6;
  gl_Position=projectionMatrix*q;
  float twinkle=.35+.65*pow(.5+.5*sin(t*(9.+12.*seed.z)+seed.w*40.),3.);
  ink=mix(vec3(1.,.55,.18),vec3(1.,.86,.55),seed.y)*twinkle*smoothstep(0.,.15,t)*(1.-smoothstep(.45,1.,t/span))*1.9;
}`.replace('varying vec3 ink;','varying vec3 ink;varying vec2 disc;').replace('vec4 q=modelView','disc=uv;vec4 q=modelView')
const dustFragment=tone+`
varying vec3 ink;varying vec2 disc;
void main(){float r=dot(disc,disc);if(r>1.)discard;gl_FragColor=vec4(light(ink*exp(-3.2*r)*(1.-r)),1.);}`

export function gold(uniforms:Record<string,T.IUniform>,rows:number,light:boolean){
  const along=light?72:112,round=light?6:8,xy:number[]=[],index:number[]=[]
  for(let i=0;i<=along;i++)for(let j=0;j<=round;j++){
    xy.push(i/along,j/round,0)
    if(i<along&&j<round){const k=i*(round+1)+j,m=k+round+1;index.push(k,m,k+1,k+1,m,m+1)}
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xy,3));g.setIndex(index)
  const rand=(n:number)=>{const s=Math.sin(n*31.753+19.413)*45627.455;return s-Math.floor(s)}
  const strands:number[]=[],copies=1
  for(let c=0;c<copies;c++)for(let i=0;i<rows;i++){
    const inner=i>=89,wide=i<53
    strands.push(i,c*Math.PI+(c?.35:0)*rand(i)+.2*rand(i+300),(wide?.092:inner?.040:.064)*(.6+.8*rand(i+71*c+900)**1.5),rand(i+500*c+7))
  }
  g.setAttribute('strand',new T.InstancedBufferAttribute(new Float32Array(strands),4))
  g.instanceCount=strands.length/4
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
  mesh.frustumCulled=false;mesh.renderOrder=3
  // Dust, from the same wires
  const d=new T.InstancedBufferGeometry(),n=light?6000:11000
  d.setIndex([0,1,2,2,1,3])
  d.setAttribute('uv',new T.Float32BufferAttribute([-1,-1,1,-1,-1,1,1,1],2))
  // Where on its wire each grain sits; the corners come from uv.
  const place=new Float32Array(n*3),strand=new Float32Array(n*4),seed=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    place[3*i]=.05+.9*rand(i+3001)
    const s=Math.floor(rand(i+9001)*strands.length/4)
    for(let k=0;k<4;k++){strand[4*i+k]=strands[4*s+k];seed[4*i+k]=rand(i*4+k+20011)}
  }
  d.setAttribute('position',new T.InstancedBufferAttribute(place,3))
  d.setAttribute('strand',new T.InstancedBufferAttribute(strand,4))
  d.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
  d.instanceCount=n
  const dust=glowing(d,dustVertex,dustFragment,uniforms,10)
  return {mesh,dust}
}
