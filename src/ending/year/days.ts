import {BoxGeometry,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,ShaderMaterial,Vector4,type IUniform} from 'three'
import {tone} from '../world/glsl.ts'
import {upright} from '../shape.ts'
import {cells} from './pages.ts'
import {look,onWater,seen} from './moves.ts'
import {all,apart,days,each,made,replaced,seconds,span} from './numbers.ts'
import {cue,sat} from './time.ts'
import {nightSky} from './sky.ts'

// The eight days. In the lake stand eight towers, one for each day, and each of
// them holds all of the film there was when that day was over: one window for
// every eight seconds, from the water up. So they are eight steps, and the last
// one is the whole film. What was new on a day flies in from the city and lands
// on top; what was there already is drawn here.
const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
export const whole=Math.ceil(all/each)
const until=(day:number)=>day<0?0:Math.ceil(made.lengths[day]/each)
// Where they stand, for this shape of the picture.
// `under` is how high in the picture the new pictures may fly on their way to a tower, from
// 0 in its middle to 1 at its upper edge.
export interface Chart{first:number,step:number,wide:number,column:number,columns:number,z:number,foot:number,high:number,under:number}
const z=-62
export function chartOf(ratio:number):Chart{
  const {position:p,fov}=look(cue.made,ratio),g=Math.tan(fov*Math.PI/360)*(p[2]-z)*2,tall=upright(ratio)
  // Eight of them fill the width. On a very wide screen the row stays as wide as
  // on 16:9: the houses of the city stand to the left and right of it.
  const step=Math.min(g*ratio*(tall?.92:.885)/days,g*.2),wide=step*(tall?.86:.78)
  // As many windows side by side as it takes for the last one to stay this high.
  const columns=Math.max(4,Math.ceil(Math.sqrt(whole*.5625*wide/(g*(tall?.30:.36)))))
  // A little to the right: the line needs room for its bend.
  return {first:-(days-1)/2*step+g*Math.min(ratio,1.78)*.012,step,wide,column:wide/(g*ratio),columns,z,foot:g*(tall?.034:.048),high:wide/columns*.5625,
    // The date stands where their bow would lead: they pass below it.
    under:1-2*(tall?.155+52*Math.min(ratio/390,1/740):.175+64*Math.min(ratio/1280,1/720))}
}
// How high a tower is with so many windows.
export const heightOf=(c:Chart,windows:number)=>c.foot+Math.ceil(windows/c.columns)*c.high
export const tower=/* glsl */`
uniform vec4 chart;uniform vec4 chart2;
vec2 slotSize(){float w=chart.z/chart.w;return vec2(w,w*.5625);}
vec3 slotAt(vec2 s){
  vec2 size=slotSize();float col=mod(s.y+.01,chart.w),row=floor((s.y+.01)/chart.w);
  return vec3(chart.x+s.x*chart.y+(floor(col)+.5)*size.x-chart.z*.5,chart2.y+(row+.5)*size.y,chart2.x);
}
`
const pictureOf=replaced+/* glsl */`
float pictureOf(float s){return s<${f(seconds)}-.5?s:current(${f(seconds)}+floor((s-${f(seconds)}+.01)/${f(apart)}));}`
export const setChart=(c:Chart,u:Record<string,IUniform>)=>{
  (u.chart.value as Vector4).set(c.first,c.step,c.wide,c.columns);(u.chart2.value as Vector4).set(c.z,c.foot,c.high,c.under)
}
// How much of its own day a tower has behind it at `t`, 0 to 1.
export const share=(day:number,t:number)=>sat((t-cue.days[day]-cue.lands)/cue.landing)
export const lengthAt=(day:number,t:number)=>{const from=day?made.lengths[day-1]:0;return from+(made.lengths[day]-from)*share(day,t)}
// Which day it is, and how many minutes have gone since the first message. The
// clock runs evenly: on the last day it is there early, and stands.
export function clockAt(t:number){
  const day=Math.max(0,cue.days.findLastIndex(d=>t>=d-1e-4))
  return {day,minutes:Math.min(span,(day+sat((t-cue.days[day])/cue.day))*1440)}
}

const depth=2.4
const vertexShader=/* glsl */`
uniform float now;uniform float flipY;${tower}
attribute vec4 day;
varying vec3 o;varying vec3 size;varying vec3 n;varying vec3 w;varying vec3 eyeAt;varying vec4 info;varying float up;varying float gone;
void main(){
  // Eight bases wait in the water. When the line comes, a tower rises on its
  // base with everything that was there the day before.
  float come=smoothstep(0.,.8,now-${f(cue.streets+.55)}-day.x*.05),old=smoothstep(-.45,.25,now-day.w),grow=smoothstep(${f(cue.lands-.12)},${f(cue.lands+cue.landing)},now-day.w);
  float rows=mix(ceil(day.y/chart.w)*old,ceil(day.z/chart.w),grow);
  gone=smoothstep(${f(cue.lift)},${f(cue.lift+.7)},now-day.x*.03);
  up=come;size=vec3(chart.z+.10,chart2.y+rows*chart2.z+.10,${f(depth)});
  vec3 p=vec3(position.x*size.x,(position.y+.5)*size.y,position.z*size.z);o=p;n=normal;info=day;
  p.xz*=1.-smoothstep(.5,1.,gone);
  p+=vec3(chart.x+day.x*chart.y,(come-1.)*size.y*1.02,chart2.x-.05-size.z*.5);
  w=p;p.y*=flipY;eyeAt=cameraPosition-modelMatrix[3].xyz;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
  if(come<.001||gone>.96)gl_Position=vec4(-3.,0.,0.,1.);
}`
const fragmentShader=/* glsl */`
precision highp float;precision highp int;
uniform float now;uniform float flipY;uniform vec4 fogs;
varying vec3 o;varying vec3 size;varying vec3 n;varying vec3 w;varying vec3 eyeAt;varying vec4 info;varying float up;varying float gone;
${tone}${cells}${tower}${pictureOf}${nightSky}
float hash1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  if(w.y<0.)discard;
  vec3 ray=w-eyeAt;float d=length(ray);ray/=d;
  vec2 q=abs(n.y)>.5?o.xz+size.xz*.5:vec2(abs(n.x)>.5?o.z+size.z*.5:o.x+size.x*.5,o.y),whole=abs(n.y)>.5?size.xz:vec2(abs(n.x)>.5?size.z:size.x,size.y);
  vec2 fw=max(fwidth(q),vec2(.0001)),edge=min(q,whole-q);float px=max(fw.x,fw.y);
  vec3 c=vec3(.0014,.0030,.0054);
  c+=vec3(.012,.020,.028)*(1.-smoothstep(.02,.05+px,min(edge.x,edge.y)));
  // Its roof catches the light of the windows below its edge.
  if(n.y>.5)c+=vec3(.030,.026,.020);
  vec2 cell=slotSize(),g=vec2(o.x+chart.z*.5,o.y-chart2.y)/cell,at=floor(g),uv=fract(g);
  vec2 gx=dFdx(g),gy=dFdy(g);
  if(n.z>.5&&g.x>0.&&g.x<chart.w&&g.y>0.){
    float i=at.y*chart.w+at.x;
    // The rows light up one after the other, the oldest first.
    float lit=step(i,info.y-.5)*smoothstep(0.,.10,now-info.w+.18-.34*at.y*chart.w/max(info.y,1.)-.05*hash1(at));
    lit*=1.-smoothstep(0.,.12,now-${f(cue.lift)}-.5*hash1(at+7.));
    vec2 p=(vec2(uv.x,1.-uv.y)-.5)/.93+.5,in1=(.5-abs(p-.5))*cell;
    float lod=log2(max(max(length(vec2(gx.x,gy.x))*128.,length(vec2(gx.y,gy.y))*72.),.0001))+(flipY<0.?1.:0.);
    // Four looks into each picture: they are small, and must not flicker.
    vec2 a=vec2(gx.x,gy.y)*.25;float s=pictureOf(i*${f(each)});lod=max(lod-1.,0.);
    vec3 ink=.25*(filmInk(s,p+a,lod)+filmInk(s,p-a,lod)+filmInk(s,p+vec2(a.x,-a.y),lod)+filmInk(s,p+vec2(-a.x,a.y),lod));float grey=dot(ink,vec3(.299,.587,.114));
    ink=clamp(mix(vec3(grey),ink,1.24),0.,1.);
    // Until all eight stand, what is new shines above what was there before.
    float bright=mix(.62,1.75,smoothstep(0.,.5,now-${f(cue.made)}-info.x*.05));
    float frame=smoothstep(-px*.5,px*.7+.012,min(in1.x,in1.y));
    c+=light(ink)*frame*lit*bright;
  }
  if(flipY<0.)c*=.42*exp(-w.y*.05);
  c=mix(nightAt(vec3(ray.x,0.,ray.z)),c,exp(-pow(d*fogs.x,1.6)));
  gl_FragColor=vec4(clamp(c,0.,8.),1.-smoothstep(.2,.7,gone));
}`
export class Towers{
  readonly meshes:Mesh[]=[]
  private readonly geometry=new InstancedBufferGeometry()
  private readonly materials:ShaderMaterial[]=[]
  constructor(shared:Record<string,IUniform>){
    const box=new BoxGeometry(),g=this.geometry
    g.setAttribute('position',box.getAttribute('position'));g.setAttribute('normal',box.getAttribute('normal'));g.setIndex(box.index)
    g.setAttribute('day',new InstancedBufferAttribute(new Float32Array(cue.days.flatMap((at,i)=>[i,until(i-1),until(i),at])),4))
    g.instanceCount=days
    for(const flip of [-1,1]){
      const m=new ShaderMaterial({uniforms:{...shared,flipY:{value:flip}},vertexShader,fragmentShader,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4})
      if(flip<0)m.side=1
      const mesh=new Mesh(g,m);mesh.frustumCulled=false;mesh.layers.set(1);mesh.renderOrder=flip<0?-61:9
      this.meshes.push(mesh);this.materials.push(m)
    }
  }
  set(t:number){
    for(const m of this.meshes)m.visible=t>cue.streets+.5&&t<cue.lift+1
    // Whoever leaves can be seen through, and hides nothing: the swirl is already behind them.
    for(const m of this.materials){m.transparent=t>cue.lift;m.depthWrite=t<=cue.lift}
  }
  dispose(){this.geometry.dispose();for(const m of this.materials)m.dispose()}
}
// The red line comes out of the street below the picture, bends round in front of
// the first day and passes the feet of all eight, from `from` to `to`. While the
// title stands, the bend lies beside the first tower and inside the picture, so
// that it is seen to be one line.
export function pass(c:Chart,ratio:number){
  const from=c.first-c.step*.5,to=c.first+c.step*(days-.5),near=c.z+1.3,tall=upright(ratio),t=cue.madeEnd,own=Math.min(ratio,1.78)/ratio
  const edge=seen(t,ratio,[c.first-c.wide/2,0,c.z])[0]-(tall?.032:.058*own)
  const bend=(tall?[[.37,1.10],[.305,.97],[.185,.855],[.065,.775],[0,.728],[.004,.698]]:[[.28,1.16],[.214,1.0],[.114,.915],[.037,.865],[0,.828],[.003,.803]])
    .map(([x,y])=>onWater(t,ratio,[edge+x*(tall?1:own),y]))
  const points=[[-.62,-28.8],...bend,[from+c.step*.20,near+.05],
    ...Array.from({length:days},(_,i)=>[from+c.step*(i+.68),near+(i%2?.12:-.12)]),[to+c.step*.30,near-.1]] as [number,number][]
  return {points,from,to}
}
