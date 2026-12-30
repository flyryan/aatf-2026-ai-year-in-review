import {InstancedBufferAttribute,InstancedBufferGeometry,BoxGeometry,Mesh,PlaneGeometry,ShaderMaterial,type IUniform} from 'three'
import {noise} from '../world/glsl.ts'
import {arrival,behind} from '../world/arrive.ts'
import type {City,House} from './city.ts'
import {centre} from './city.ts'
import {comes,cue} from './time.ts'
import {nightSky} from './sky.ts'

// The houses behind the windows: dark glass and iron. They show themselves
// only by the light that others throw on them.
const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
const vertexShader=/* glsl */`
uniform float now;uniform float flipY;
attribute vec4 site;attribute vec4 shape;attribute vec2 calm;
varying vec3 o;varying vec3 size;varying vec3 n;varying vec3 w;varying float on;varying float id;varying float sink;varying float melt;varying vec3 eyeAt;
void main(){
  float month=calm.x,high=shape.x;
  // Without its windows a house goes back into the black water.
  sink=smoothstep(${f(cue.pull+.25)},${f(cue.pull+1.3)},now-calm.y*.25);
  // From above, haze over black water shows every dark house as a grey block. So
  // the empty city goes back into the night before the camera rises, and the eight
  // towers stand alone in the lake.
  melt=smoothstep(${f(cue.pull+.15)},${f(cue.pull+.85)},now-calm.y*.2);
  if(month<0.)sink=0.;
  size=vec3(shape.z,high,shape.w);
  vec3 p=vec3(position.x*size.x,(position.y+.5)*high,position.z*size.z);
  o=p;
  // Nearly gone, it narrows to nothing, and stops hiding the lights behind it.
  if(month>=0.)p.xz*=1.-smoothstep(.45,1.,melt);
  float a=cos(site.w),b=sin(site.w);mat3 m=mat3(a,0.,-b,0.,1.,0.,b,0.,a);
  n=m*normal;p=m*p+site.xyz;p.y-=sink*(high+.5);
  on=month<0.?0.:month>10.5?smoothstep(${f(cue.near)},${f(cue.near+2.6)},now):smoothstep(0.,.35,now-(${f(cue.light)}+month*${f(cue.lightStep)}));
  // When its last window has flown off, a house is dark.
  on*=1.-smoothstep(-1.6,.2,now-shape.y);
  on*=1.-sink;id=month<0.?floor(fract(site.x*.317+site.z*.713)*1024.):-1.;
  w=p;p.y*=flipY;eyeAt=cameraPosition-modelMatrix[3].xyz;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
  // One that has gone is not drawn any more.
  if(sink>.999||melt>(month<0.?.999:.95))gl_Position=vec4(-3.,0.,0.,1.);
}`
const fragmentShader=/* glsl */`
uniform vec4 fogs;uniform vec3 hush;uniform float flipY;uniform float glow;uniform float there;varying vec3 eyeAt;
varying vec3 o;varying vec3 size;varying vec3 n;varying vec3 w;varying float on;varying float id;varying float sink;varying float melt;
${noise}${nightSky}
void main(){
  if(w.y<0.)discard;
  vec3 ray=w-eyeAt;float d=length(ray);ray/=d;
  vec2 q=abs(n.y)>.5?o.xz+size.xz*.5:vec2(abs(n.x*0.+(abs(o.x)>size.x*.4999?o.z+size.z*.5:o.x+size.x*.5)),o.y);
  vec2 whole=abs(n.y)>.5?size.xz:vec2(abs(o.x)>size.x*.4999?size.z:size.x,size.y);
  vec2 fw=max(fwidth(q),vec2(.0001)),edge=min(q,whole-q);
  float px=max(fw.x,fw.y),rim=1.-smoothstep(.03,.05+px,min(edge.x,edge.y));
  vec3 c=vec3(.0011,.0025,.0046);
  // The square glows, so walls that look at it are a little brighter.
  vec3 in1=normalize(vec3(0.,4.,${f(centre)})-w);
  c+=vec3(.0042,.0070,.0112)*glow*max(0.,dot(normalize(vec3(n.x,0.,n.z)+vec3(1e-5)),in1))*exp(-length(w.xz-vec2(0.,${f(centre)}))*.022)*step(abs(n.y),.5);
  if(abs(n.y)<.5){
    vec2 g=q/vec2(1.07,.65),cell=floor(g),e=abs(fract(g)-.5);
    float line1=max(smoothstep(.47-fw.x,.49,e.x),smoothstep(.45-fw.y,.49,e.y))*exp(-px*7.);
    c+=vec3(.0022,.0036,.0050)*line1;
    // Somebody is always still awake, but not behind a month's pictures: they cover all but slivers of such a window.
    // On its way over the wall the house's number changes by a hair, and every spot would
    // throw the dice for itself. So it is a whole number again here.
    float lamp=step(.965,hash(cell+floor(id+.5)*.0889))*step(-.5,id)*step(1.,cell.y)*(1.-line1)*step(on,.01)*exp(-px*2.5);
    c+=vec3(.21,.115,.035)*lamp*.5;
    c+=on*vec3(.010,.013,.017)*exp(-edge.x*1.3);
  }else{
    // The roofs catch what the windows below their edge throw up.
    float near1=min(edge.x,edge.y);
    c+=vec3(.0012,.0022,.0036)+on*vec3(.026,.046,.074)*exp(-near1*1.25);
  }
  c+=vec3(.010,.0155,.021)*rim*(.35+on)*exp(-px*1.6);
  if(flipY<0.)c*=.45;
  c*=1.-smoothstep(.35,.9,sink);
  c*=mix(1.,hush.x,.6);
  c=mix(nightAt(vec3(ray.x,abs(ray.y)*.0,ray.z)),c,exp(-pow(d*fogs.x,1.6)));
  if(melt>0.)c=mix(c,behind1(ray),melt);
  gl_FragColor=vec4(clamp(c,0.,1.),there);
}`
export class Town{
  readonly meshes:Mesh[]=[]
  private readonly geometry=new InstancedBufferGeometry()
  private readonly materials:ShaderMaterial[]=[]
  private solid!:ReturnType<typeof arrival>
  // The depth of the houses while they come. It hides nothing by itself.
  get twin(){return this.solid.twin}
  constructor(city:City,shared:Record<string,IUniform>){
    const box=new BoxGeometry(),g=this.geometry,all:House[]=[...city.houses,...city.dark]
    g.setAttribute('position',box.getAttribute('position'));g.setAttribute('normal',box.getAttribute('normal'));g.setIndex(box.index)
    const put=(name:string,k:number,get:(h:House)=>number[])=>g.setAttribute(name,new InstancedBufferAttribute(new Float32Array(all.flatMap(get)),k))
    put('site',4,h=>[h.x,0,h.z,h.turn]);put('shape',4,h=>[h.h,h.empty,h.w,h.d]);put('calm',2,h=>[h.month,h.month<0?(Math.sin(h.x*7.1+h.z*3.3)+1)*.5:h.order])
    g.instanceCount=all.length
    for(const flip of [-1,1]){
      const m=new ShaderMaterial({uniforms:{...shared,flipY:{value:flip},glow:{value:1},there:{value:1}},vertexShader,fragmentShader,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:12})
      if(flip<0)m.side=1
      const mesh=new Mesh(g,m);mesh.frustumCulled=false;mesh.layers.set(1);mesh.renderOrder=flip<0?-61:9
      this.meshes.push(mesh);this.materials.push(m)
      if(flip>0){
        // Meanwhile they are drawn right after the floor, or they would cover the sparks before them.
        this.solid=arrival(mesh,'there','uniform float there;varying vec3 w;','if(w.y<0.)discard;',-80)
        const {twin}=this.solid;twin.layers.set(1);Object.assign(twin.material,{polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:12})
      }
    }
    const sky=new ShaderMaterial({uniforms:{there:{value:1}},depthWrite:false,depthTest:false,
      vertexShader:`varying vec3 ray;void main(){vec4 q=inverse(projectionMatrix*viewMatrix)*vec4(position.xy*2.,1.,1.);ray=q.xyz/q.w-cameraPosition;gl_Position=vec4(position.xy*2.,.9999,1.);}`,
      fragmentShader:`uniform float there;varying vec3 ray;${nightSky}void main(){gl_FragColor=vec4(behind1(normalize(ray)),there);}`})
    const back=new Mesh(new PlaneGeometry(),sky);back.frustumCulled=false;back.layers.set(1);back.renderOrder=-80
    this.meshes.push(back);this.materials.push(sky)
  }
  set(t:number){
    for(const m of this.meshes.slice(0,2))m.visible=t<cue.pull+1.8
    const there=comes(t),[image,m,sky]=this.materials
    m.uniforms.there.value=there;m.transparent=there<1;this.solid.set(there)
    // A strip of their image shows beyond the far edge of the floor.
    behind(image,there);behind(sky,there,false)
  }
  dispose(){this.solid.dispose();this.geometry.dispose();(this.meshes[2].geometry).dispose();for(const m of this.materials)m.dispose()}
}
