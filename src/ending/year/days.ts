import {BoxGeometry,DoubleSide,Float32BufferAttribute,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,ShaderMaterial,Vector4,type IUniform} from 'three'
import {tone} from '../world/glsl.ts'
import {upright} from '../shape.ts'
import {cells} from './pages.ts'
import {look,onWater,seen} from './moves.ts'
import {all,apart,days,each,made,replaced,seconds,span,today} from './numbers.ts'
import {cell,fresh,noted,size as sheet} from './later.ts'
import {cue,sat,smooth} from './time.ts'
import {nightSky} from './sky.ts'

// The eight days. In the lake stand eight towers, one for each day, and each of
// them holds all of the film there was when that day was over: one window for
// every eight seconds, from the water up. So they are eight steps, and the last
// one is the whole film. What was new on a day flies in from the city and lands
// on top; what was there already is drawn here.
//
// Then the red pencil circles the last one. Windows with a note go dark and light up again as
// the film shows them now, and what the film was longer by at its release lands on the roof.
const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
export const whole=Math.ceil(all/each)
// How many windows it has at the release, as far as there are pictures for them.
export const later=Math.min(whole+fresh,Math.max(whole,Math.ceil(today/each)))
// How far that has come at `t`: the roof, and what is counted.
const roof=[cue.again,cue.again+.6] as const
export const raised=(t:number)=>smooth(roof[0],roof[1],t)
export const counted=(t:number)=>sat((t-cue.again)/(cue.grown-cue.again))
// When a new window sets out, and how long it is on its way. How far off it starts, least and
// most: to the right, nearer to the eye, and above its place, of which `sinks` is soon gone.
export const flight={from:cue.again-.15,step:(cue.grown-cue.again-.65)/Math.max(1,later-whole-1),lasts:.8,
  right:[9,14],near:[2,4],above:[-2.2,-.2],sinks:1.3,larger:1.8,rolls:.9} as const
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
// The windows of today's film: `k` counts the pictures of later.ts. In display values, as filmInk.
const laterInk=/* glsl */`
uniform sampler2D later;
vec3 laterInk(float k,vec2 q,float lod){
  vec2 s=(vec2(mod(k,${f(cell.across)}),floor(k/${f(cell.across)}+.001))*vec2(${f(cell.w+2*cell.g)},${f(cell.h+2*cell.g)})+${f(cell.g)}+clamp(q,0.,1.)*vec2(${f(cell.w)},${f(cell.h)}))/vec2(${f(sheet[0])},${f(sheet[1])});
  return textureLod(later,vec2(s.x,1.-s.y),min(lod,3.)).rgb;
}
float landsAt(float n){return ${f(+(flight.from+flight.lasts).toFixed(4))}+n*${flight.step.toFixed(5)};}`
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
  rows+=step(${f(days-1.5)},day.x)*(ceil(${f(later)}/chart.w)-ceil(day.z/chart.w))*smoothstep(${f(+roof[0].toFixed(3))},${f(+roof[1].toFixed(3))},now);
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
${tone}${cells}${tower}${pictureOf}${laterInk}${nightSky}
const float noted[${noted.length}]=float[${noted.length}](${noted.map(f).join()});
// Which of the notes this window had, or none.
float notedAt(float i){for(int k=0;k<${noted.length};k++)if(abs(noted[k]-i)<.5)return float(k);return -1.;}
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
    // After the first full cut: dark where there was a note, and lit again on the chord.
    float after=-1.,anew=0.;
    if(info.x>${f(days-1.5)}&&now>${f(cue.circle)}){
      float k=notedAt(i),n=i-${f(whole)},o=hash1(at+3.);
      if(k>-.5){
        float on=${f(cue.again)}+.4*o;
        lit*=1.-smoothstep(0.,.14,now-${f(cue.circle+.5)}-.7*o)*(1.-smoothstep(0.,.12,now-on));
        if(now>on-.05){after=k;anew=2.*exp(-2.6*max(0.,now-on));}
      }else if(n>-.5&&n<${f(later-whole)}-.5){after=${f(noted.length)}+n;lit=step(landsAt(n),now);anew=exp(-2.*max(0.,now-landsAt(n)));}
    }
    lit*=1.-smoothstep(0.,.12,now-${f(cue.lift)}-.5*hash1(at+7.));
    vec2 p=(vec2(uv.x,1.-uv.y)-.5)/.93+.5,in1=(.5-abs(p-.5))*cell;
    float lod=log2(max(max(length(vec2(gx.x,gy.x))*128.,length(vec2(gx.y,gy.y))*72.),.0001))+(flipY<0.?1.:0.);
    // Four looks into each picture: they are small, and must not flicker.
    vec2 a=vec2(gx.x,gy.y)*.25;float s=pictureOf(i*${f(each)});lod=max(lod-1.,0.);
    vec3 ink=after>-.5?.25*(laterInk(after,p+a,lod)+laterInk(after,p-a,lod)+laterInk(after,p+vec2(a.x,-a.y),lod)+laterInk(after,p+vec2(-a.x,a.y),lod))
      :.25*(filmInk(s,p+a,lod)+filmInk(s,p-a,lod)+filmInk(s,p+vec2(a.x,-a.y),lod)+filmInk(s,p+vec2(-a.x,a.y),lod));float grey=dot(ink,vec3(.299,.587,.114));
    ink=clamp(mix(vec3(grey),ink,1.24),0.,1.);
    // Until all eight stand, what is new shines above what was there before.
    float bright=mix(.62,1.75,smoothstep(0.,.5,now-${f(cue.made)}-info.x*.05));
    float frame=smoothstep(-px*.5,px*.7+.012,min(in1.x,in1.y));
    c+=light(ink)*frame*lit*bright*(1.+.8*anew);
  }
  if(flipY<0.)c*=.42*exp(-w.y*.05);
  c=mix(nightAt(vec3(ray.x,0.,ray.z)),c,exp(-pow(d*fogs.x,1.6)));
  gl_FragColor=vec4(clamp(c,0.,8.),1.-smoothstep(.2,.7,gone));
}`
// A new window on its way: in from the right, low enough not to cross the running time, and onto
// the roof of the last tower.
const comingVertex=/* glsl */`
uniform float now;uniform float flipY;${tower}${laterInk}
attribute vec2 one;
varying vec2 q;varying vec3 w;varying vec3 eyeAt;varying float k;varying float show;
float rand(float s){return fract(sin(one.x*12.9898+s*78.233)*43758.5453);}
void main(){
  float left=landsAt(one.x)-now,way=clamp(1.-left/${f(flight.lasts)},0.,1.),e=1.-pow(1.-way,2.4);
  vec2 cell=slotSize();vec3 to=slotAt(vec2(${f(days-1)},${f(whole)}+one.x))+vec3(0.,0.,.03);
  vec3 at=to+vec3(mix(${flight.right.map(f)},rand(1.)),0.,mix(${flight.near.map(f)},rand(3.)))*(1.-e);
  at.y+=mix(${flight.above.map(f)},rand(2.))*pow(max(0.,1.-e),${f(flight.sinks)});
  float roll=(rand(5.)*2.-1.)*${f(flight.rolls)}*(1.-e),yaw=(rand(6.)-.5)*2.4*(1.-e),c=cos(roll),s=sin(roll);
  vec2 p=mat2(c,s,-s,c)*(position.xy*cell*mix(${f(flight.larger)},1.,e));
  at+=vec3(p.x*cos(yaw),p.y,-p.x*sin(yaw));
  q=vec2(position.x+.5,.5-position.y);k=${f(noted.length)}+one.x;show=smoothstep(0.,.3,way);
  w=at;at.y*=flipY;eyeAt=cameraPosition-modelMatrix[3].xyz;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(at,1.);
  if(way<=0.||left<=0.)gl_Position=vec4(-3.,0.,0.,1.);
}`
const comingFragment=/* glsl */`
precision highp float;precision highp int;
uniform float flipY;uniform vec4 fogs;
varying vec2 q;varying vec3 w;varying vec3 eyeAt;varying float k;varying float show;
${tone}${laterInk}${nightSky}
void main(){
  if(w.y<0.)discard;
  vec3 ray=w-eyeAt;float d=length(ray);ray/=d;
  vec2 p=(q-.5)/.93+.5,fw=fwidth(p),in1=.5-abs(p-.5);if(min(in1.x,in1.y)<0.)discard;
  vec3 ink=laterInk(floor(k+.5),p,max(log2(max(max(fw.x*128.,fw.y*72.),.0001))-1.,0.));
  ink=clamp(mix(vec3(dot(ink,vec3(.299,.587,.114))),ink,1.24),0.,1.);
  vec3 c=light(ink)*1.75*1.8*show;
  if(flipY<0.)c*=.42*exp(-w.y*.05);
  c=mix(nightAt(vec3(ray.x,0.,ray.z)),c,exp(-pow(d*fogs.x,1.6)));
  gl_FragColor=vec4(clamp(c,0.,8.),1.);
}`
export class Towers{
  readonly meshes:Mesh[]=[]
  private readonly geometry=new InstancedBufferGeometry()
  private readonly materials:ShaderMaterial[]=[]
  // The new windows, as long as they fly.
  readonly coming:Mesh[]=[]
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
    const pane=new InstancedBufferGeometry()
    pane.setAttribute('position',new Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3));pane.setIndex([0,1,2,2,1,3])
    pane.setAttribute('one',new InstancedBufferAttribute(Float32Array.from({length:2*(later-whole)},(_,i)=>i%2?0:i/2),2));pane.instanceCount=later-whole
    for(const flip of [-1,1]){
      const mesh=new Mesh(pane,new ShaderMaterial({uniforms:{...shared,flipY:{value:flip}},vertexShader:comingVertex,fragmentShader:comingFragment,side:DoubleSide}))
      mesh.frustumCulled=false;mesh.layers.set(1);mesh.renderOrder=flip<0?-60:10
      this.coming.push(mesh)
    }
  }
  set(t:number){
    for(const m of this.meshes)m.visible=t>cue.streets+.5&&t<cue.lift+1
    for(const m of this.coming)m.visible=t>flight.from&&t<cue.grown+.1
    // Whoever leaves can be seen through, and hides nothing: the swirl is already behind them.
    for(const m of this.materials){m.transparent=t>cue.lift;m.depthWrite=t<=cue.lift}
  }
  dispose(){this.geometry.dispose();for(const m of this.materials)m.dispose();for(const m of this.coming){m.geometry.dispose();(m.material as ShaderMaterial).dispose()}}
}
// The red line comes out of the street below the picture, bends round in front of
// the first day and passes the feet of all eight, from `from` to `to`. While the
// title stands, the bend lies beside the first tower and inside the picture, so
// that it is seen to be one line. From there `ring` climbs out of the water and goes once round
// the last tower, as the pencil circles what it wants changed. Upright there is
// little room: it stays off the running time of the tower before.
export function pass(c:Chart,ratio:number){
  const from=c.first-c.step*.5,to=c.first+c.step*(days-.5),near=c.z+1.3,tall=upright(ratio),t=cue.madeEnd,own=Math.min(ratio,1.78)/ratio
  const edge=seen(t,ratio,[c.first-c.wide/2,0,c.z])[0]-(tall?.032:.058*own)
  const bend=(tall?[[.37,1.10],[.305,.97],[.185,.855],[.065,.775],[0,.728],[.004,.698]]:[[.28,1.16],[.214,1.0],[.114,.915],[.037,.865],[0,.828],[.003,.803]])
    .map(([x,y])=>onWater(t,ratio,[edge+x*(tall?1:own),y]))
  const points=[[-.62,-28.8],...bend,[from+c.step*.20,near+.05],
    ...Array.from({length:days},(_,i)=>[from+c.step*(i+.68),near+(i%2?.12:-.12)])] as [number,number][]
  const x=c.first+c.step*(days-1),g=c.foot/(tall?.034:.048),top=heightOf(c,later)+g*(tall?.062:.085),low=.05,high=(top-low)/2
  const ring=Array.from({length:17},(_,i)=>{
    const a=-.95+i/16*(Math.PI*2+.45),k=1+.05*i/16+.018*Math.sin(i*1.9),y=Math.max(low,low+high+Math.sin(a)*high*k)
    return [x+c.step*((tall?.03:0)+Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**(tall?.5:.62)*(tall?.57:.60)*k),y,near+(c.z+.35-near)*Math.min(1,y/top*1.6)]
  }) as [number,number,number][]
  return {points,ring,from,to}
}
