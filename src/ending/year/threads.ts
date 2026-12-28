import {CustomBlending,AddEquation,OneFactor,ZeroFactor,InstancedBufferAttribute,InstancedBufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,type IUniform} from 'three'
import book from '../../../art/ending/year/windows.json' with {type:'json'}
import {random,seconds} from './city.ts'
import {whirl} from './swirl.ts'
import {cue} from './time.ts'

// The light that the windows leave behind in the swirl: long, thin exposures
// along the very paths they fly, as in the opening. Each one has the colour of
// one second of the film. Warm light lies only at the rim.
const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
const vertexShader=/* glsl */`
uniform float now;uniform float flipY;uniform float reach;uniform vec2 size;
attribute vec4 seed;attribute vec3 ink;
varying float across;varying vec3 c;
${whirl}
void main(){
  float row=floor(seed.w*116.99),drift=(seed.y-.5)*(.71+1.94*seed.z);
  float rate=.045+.06*seed.z,base=fract(seed.x+rate*(now-${f(cue.lift)}));
  float tail=(.10+.40*seed.y*seed.y+.65*step(.965,seed.z))*smoothstep(${f(cue.lift+.3)},${f(cue.full+.6)},now);
  float delay=position.x*tail,u=base-rate*delay,form=1.-smoothstep(${f(cue.lift+.1)},${f(cue.full+.4)},now-delay);
  vec3 w=whirl(row,max(u,0.),seed.y,drift,now-delay),w2=whirl(row,max(u+.0016,0.),seed.y,drift,now-delay+.012);
  float r=w.x,arm=armAt(w,now);
  // They come in from all over the city.
  w.x+=form*(9.+20.*seed.z);w2.x+=form*(9.+20.*seed.z);w.y-=form*1.6;w2.y-=form*1.6;
  vec3 a=whirlAt(w),b=whirlAt(w2);a.y*=flipY;b.y*=flipY;
  vec4 v=viewMatrix*modelMatrix*vec4(a,1.),v2=viewMatrix*modelMatrix*vec4(b,1.);
  vec2 dir=normalize(v2.xy/-v2.z-v.xy/-v.z+vec2(1e-7,0.));
  float pixel=-v.z*2.*reach/size.y,hot=pow(seed.y,14.),wide=max((.030+.035*hot)/pixel,.8);
  v.xy+=vec2(-dir.y,dir.x)*position.y*wide*pixel*1.7;
  gl_Position=projectionMatrix*v;across=position.y;
  float ends=smoothstep(0.,.05,base)*(1.-smoothstep(.93,1.,base));
  float show=smoothstep(${f(cue.lift+.35)},${f(cue.full)},now)*(1.-smoothstep(${f(cue.release+.1)},${f(cue.release+1.5)},now));
  vec3 own=max(vec3(0.),mix(vec3(dot(ink,vec3(.33))),ink,1.9));own*=own;own=own/(max(own.r,max(own.g,own.b))+.02)*.62;
  vec3 warm=goldAt(r);
  c=mix(warm,own,step(.90,seed.z)*.8)*(.34+1.5*hot)*mix(.42,1.,max(smoothstep(3.5,12.,r),.8*smoothstep(4.,10.,w.z)))*ends*show*pow(1.-position.x,1.5)*min(1.,(.030+.035*hot)/pixel/.62+.35)*arm;
  c*=flipY<0.?.72:1.;c*=smoothstep(3.,12.,-v.z);
  if(show<=0.)gl_Position=vec4(-3.,0.,0.,1.);
}`
const fragmentShader=/* glsl */`
uniform vec3 hush;varying float across;varying vec3 c;
void main(){gl_FragColor=vec4(c*exp(-3.6*across*across)*hush.x,0.);}`
export class Threads{
  readonly meshes:Mesh[]=[]
  private readonly geometries:InstancedBufferGeometry[]=[]
  constructor(shared:Record<string,IUniform>,count:number,steps:number){
    const rand=random(4711),raw=Uint8Array.from(atob(book.means),c=>c.charCodeAt(0))
    const all=Array.from({length:count},()=>{const s=Math.floor(rand()*seconds);return {seed:[rand(),rand(),rand(),rand()],ink:[raw[3*s],raw[3*s+1],raw[3*s+2]]}})
    // The few long ones run far round the swirl. They get more points, or they have corners.
    const long=(s:number[])=>.40*s[1]*s[1]+(s[2]>=.965?.65:0)>.3
    this.add(shared,all.filter(a=>!long(a.seed)),steps);this.add(shared,all.filter(a=>long(a.seed)),steps*4)
  }
  private add(shared:Record<string,IUniform>,all:{seed:number[],ink:number[]}[],steps:number){
    const g=new InstancedBufferGeometry(),xy:number[]=[],index:number[]=[],seed=all.flatMap(a=>a.seed),ink=all.flatMap(a=>a.ink)
    this.geometries.push(g)
    for(let i=0;i<=steps;i++){const k=i*2;xy.push(i/steps,-1,0,i/steps,1,0);if(i<steps)index.push(k,k+1,k+2,k+2,k+1,k+3)}
    g.setAttribute('position',new Float32BufferAttribute(xy,3));g.setIndex(index)
    g.setAttribute('seed',new InstancedBufferAttribute(new Float32Array(seed),4));g.setAttribute('ink',new InstancedBufferAttribute(new Uint8Array(ink),3,true))
    g.instanceCount=all.length
    for(const flip of [-1,1]){
      const m=new Mesh(g,new ShaderMaterial({uniforms:{...shared,flipY:{value:flip}},vertexShader,fragmentShader,transparent:true,depthWrite:false,
        blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor}))
      m.frustumCulled=false;m.renderOrder=flip<0?-58:31;m.layers.set(1);this.meshes.push(m)
    }
  }
  // Only while there is a swirl.
  set(t:number){for(const m of this.meshes)m.visible=t>cue.lift+.3&&t<cue.release+1.6}
  dispose(){for(const g of this.geometries)g.dispose();for(const m of this.meshes)(m.material as ShaderMaterial).dispose()}
}
