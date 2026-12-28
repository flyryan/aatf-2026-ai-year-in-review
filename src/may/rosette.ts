import {Glass,type Texture} from '../glass/glass.ts'
import {slowly,type Step} from '../overture/shaders.ts'
import type {PaintBreak} from '../overture/stream.ts'
import {type C,ease,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {beats,dotsAt,flight,paces,plan,planning,released,type Shot} from './pairing.ts'
import {again as later} from '../overture/kept.ts'

// The lattice, the 385 dots and all their pairs as light, drawn by the
// graphics card. The film lays this picture over the night with `screen`.
const screen=`
uniform vec2 size,centre,turn;
vec4 place(vec2 p){
  vec2 q=centre+vec2(turn.x*p.x-turn.y*p.y,turn.y*p.x+turn.x*p.y);
  return vec4(q.x/size.x*2.-1.,1.-q.y/size.y*2.,0.,1.);
}`
// The film's own dot, as painted for the lattice in april/specimen.ts.
// pow is undefined for a number below zero, even squared.
const sq='float sq(float x){return x*x;}'
const glow=`
vec3 glow(float u){
  vec3 a=vec3(1.,.973,.808),b=vec3(.486,.374,.149),c=vec3(.141,.124,.084);
  vec3 halo=u<.333?mix(a,b,u*3.):u<.667?mix(b,c,u*3.-1.):mix(c,vec3(0.),min(1.,u*3.-2.));
  return mix(vec3(1.,.988,.937),halo,smoothstep(.16,.22,u));
}`

// Behind the lines stands coloured glass. Its panes are the pattern's own
// waves: twelve directions, two lengths, every crest near a dot. Zero lines
// are the lead between the panes.
const wallText=`#version 300 es
precision highp float;
out vec4 ink;
uniform vec2 size,centre,turn,ring;
uniform float cell,pen,inch,time,rest,wire,panes,sweep,edge;
uniform sampler2D chance;
${glow}
${sq}
void main(){
  vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-centre;
  vec2 p=vec2(turn.x*q.x+turn.y*q.y,-turn.y*q.x+turn.x*q.y);
  vec2 g=p/cell,n=floor(g+.5),d=abs(g-n)*cell;
  float thread=max(clamp(wire*.5+.5-d.x,0.,1.),clamp(wire*.5+.5-d.y,0.,1.));
  vec3 light=vec3(.545,.804,.89)*thread*.225*rest;
  float q1=length(n),shimmer=.8+.2*cos(time*2.+.75*n.y+n.x);
  float u=length(d)/(pen*(.22+.16*texelFetch(chance,ivec2(clamp(n,-64.,63.))+64,0).r));
  if(u<1.)light+=glow(u)*(.84-.47*smoothstep(5.,20.,q1))*shimmer*rest;
  if(panes>0.){
    vec2 x=p/inch;
    float r=length(x),a=0.,b=0.;
    if(r<edge){
      for(int i=0;i<6;i++){
        float w=float(i)*.5235988,s=6.2831853*(x.x*cos(w)+x.y*sin(w));
        a+=cos(3.7762*s);b+=cos(5.1585*s);
      }
      float v=(.55*a+.45*b)/6.;
      float lead=smoothstep(.0,.05,abs(v));
      vec3 blue=mix(vec3(.02,.17,.42),vec3(.03,.5,.58),smoothstep(-.02,-.24,v)*(.55+.45*a/6.));
      vec3 amber=mix(vec3(.17,.14,.5),vec3(1.,.66,.2),smoothstep(.07,.3,v));
      vec3 pane=(v<0.?blue:amber*(.5+.8*max(0.,v)))*lead;
      float here=smoothstep(ring.x,ring.x-.22,r)*smoothstep(edge,edge-.16,r);
      float day=.34+.5*exp(-r*r*.9)+.8*exp(-sq((r-sweep)/.2))*smoothstep(0.,.7,r)+1.1*exp(-sq((r-ring.x+.12)/.16));
      light+=pane*here*day*panes;
    }
  }
  ink=vec4(light,1.);
}`

// One pair is one quad. It grows from the dot nearer the centre to the other.
const rayText=[`#version 300 es
in vec2 corner;in vec4 ends;in vec4 when;
uniform float inch,time,gone,inward,reach,half_,rush;
out vec2 at;out float len;flat out vec4 tell;flat out vec2 pen;
${screen}
void main(){
  float age=time-when.x,go=clamp(age/${flight.toFixed(2)},0.,1.);
  float start=inward+.3*(reach-when.z);
  float end=go*(1.-smoothstep(start,start+.55,time));
  if(end<=gone){gl_Position=vec4(2.);return;}
  vec2 way=(ends.zw-ends.xy)*inch,a=ends.xy*inch+way*gone;
  len=length(way)*(end-gone);
  vec2 along=normalize(way),side=vec2(-along.y,along.x);
  // While the camera flies in, a line crosses several pixels from one picture
  // to the next. Spread its light over three such steps, or the pattern would
  // sizzle.
  float blur=1.5*abs(rush*dot(a,side));
  pen=vec2(half_+blur,half_/(half_+blur));
  float pad=pen.x*5.+2.;
  at=vec2(corner.x*(len+2.*pad)-pad,(corner.y*2.-1.)*pad);
  tell=vec4(age,when.y,when.w,length(way));
  gl_Position=place(a+along*at.x+side*at.y);
}`,`#version 300 es
precision highp float;
in vec2 at;in float len;flat in vec4 tell;flat in vec2 pen;
out vec4 ink;
uniform float time,run,running,settled,reach;
${sq}
void main(){
  float off=length(vec2(at.x-clamp(at.x,0.,len),at.y));
  float line=clamp(pen.x+.5-off,0.,1.)*min(1.,2.*pen.x)*pen.y;
  float halo=exp(-pow(off/(pen.x*2.2+.6),2.))*pen.y;
  float age=tell.x,u=at.x/tell.w;
  // Fresh light burns brightly at its head, then the line cools down.
  float young=exp(-max(0.,age-${flight.toFixed(2)})/.17);
  float head=age<${(flight+.12).toFixed(2)}?exp(-sq((at.x-len)/(tell.w*.16))):0.;
  vec3 warm=tell.z>.5?vec3(.13,.82,.86):vec3(1.,.67,.2);
  vec3 hot=tell.z>.5?vec3(.66,1.,.98):vec3(1.,.89,.62);
  float calm=settled*mix(.62,1.4,tell.y/reach);
  vec3 light=warm*line*(calm+.24*young)+hot*(line+.35*halo)*head*.62*young;
  // Later a pulse runs the length of every line, from the centre outwards.
  float v=fract((time-run)*.82-.42*tell.y+4.)*1.5-u;
  float comet=v>0.&&v<.42?pow(1.-v/.42,2.)*smoothstep(0.,.07,v)*1.25:0.;
  light+=hot*(line+.3*halo)*comet*running*mix(.34,1.,smoothstep(.2,1.5,tell.y));
  ink=vec4(light,1.);
}`]

const moteText=[`#version 300 es
in vec2 corner;in vec4 spot;in vec4 way;
uniform float inch,pen;
out vec2 at;flat out vec3 tell;
${screen}
void main(){
  // A dot in flight draws a short trail behind itself.
  vec2 move=(way.xy-spot.xy)*inch;
  float r=spot.z*pen,far=length(move);
  vec2 along=far>.01?move/far:vec2(1.,0.),side=vec2(-along.y,along.x);
  at=vec2(corner.x*(far+2.*r)-r,(corner.y*2.-1.)*r);
  tell=vec3(r,far,spot.w);
  gl_Position=place(spot.xy*inch+along*at.x+side*at.y);
}`,`#version 300 es
precision highp float;
in vec2 at;flat in vec3 tell;
out vec4 ink;
${glow}
void main(){
  float s=clamp(at.x,0.,tell.y),u=length(at)/tell.x;
  float v=length(vec2(at.x-s,at.y))/tell.x,k=tell.y>0.?1.-s/tell.y:0.;
  vec3 light=u<1.?glow(u):vec3(0.);
  if(v<1.&&tell.y>1.)light+=vec3(1.,.72,.36)*.34*k*k*pow(1.-v,2.)*min(1.,tell.y/tell.x);
  ink=vec4(light*tell.z,1.);
}`]

type Web={array:WebGLVertexArrayObject,count:number}
class Rosette{
  readonly glass=new Glass()
  private webs:Web[]=[]
  private chance!:Texture
  private motes?:{array:WebGLVertexArrayObject,buffer:WebGLBuffer,data:Float32Array}
  constructor(){
    this.glass.compile('wall',wallText)
    this.glass.compile('ray',rayText[1],rayText[0])
    this.glass.compile('mote',moteText[1],moteText[0])
  }
  *steps():Generator<Step>{
    yield 'work'
    for(const _ of planning())yield 'work'
    yield 'work'
    for(const name of ['wall','ray','mote']){while(!this.glass.ready(name))yield 'wait';yield 'work'}
    this.fill()
    yield 'work'
    // A first small draw of every shader, long before the film needs one.
    for(const t of [2.4,4.7,7]){this.draw(64,36,t,{x:32,y:18,angle:0,cell:2,pen:1,inch:12,rest:1,wire:1,zoom:1,rush:0});yield 'work'}
  }
  private instances(program:string,names:string[],buffer:WebGLBuffer,corners:WebGLBuffer){
    const {gl}=this.glass,array=gl.createVertexArray()!
    this.glass.use(program,{})
    const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER,corners)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    for(const [i,name] of names.entries()){
      const at=gl.getAttribLocation(p,name)
      gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,4,gl.FLOAT,false,32,16*i);gl.vertexAttribDivisor(at,1)
    }
    gl.bindVertexArray(null)
    return array
  }
  private fill(){
    if(this.motes)return
    const {gl}=this.glass,{square,window}=plan()
    const corners=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,corners)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
    const web=(shots:Shot[])=>{
      const buffer=gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shots.flatMap(s=>[...s.a,...s.b,s.at,s.near,s.far,Number(s.teal)])),gl.STATIC_DRAW)
      return {array:this.instances('ray',['ends','when'],buffer,corners),count:shots.length}
    }
    this.webs=[web(square),web(window)]
    const buffer=gl.createBuffer()!,data=new Float32Array(385*8)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
    // Every dot of the lattice has the size it has on the 2D canvas.
    const texture=gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,128,128,0,gl.RED,gl.FLOAT,Float32Array.from({length:128*128},(_,n)=>rand((n%128-64)*3223+Math.floor(n/128)-64)))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    this.chance={texture}
    this.motes={array:this.instances('mote',['spot','way'],buffer,corners),buffer,data}
  }
  draw(w:number,h:number,t:number,v:View){
    this.fill()
    const {glass}=this,{gl}=glass,{reach}=plan(),motes=this.motes!
    glass.size(w,h);glass.clear()
    const at={size:[w,h],centre:[v.x,v.y],turn:[Math.cos(v.angle),Math.sin(v.angle)]}
    // Light spreads outwards, and at the end it closes in on the centre star.
    const spread=(t-beats.woven-flight*.8)/paces.window
    const close=reach+.4-(reach+.7)*ease(beats.inward,beats.clear-.35,t)
    glass.use('wall',{...at,chance:this.chance,cell:v.cell,pen:v.pen,inch:v.inch,time:t,rest:v.rest,wire:v.wire,edge:reach*1.03,
      ring:[Math.min(spread,close),0],sweep:((t-beats.run)*1.5)%3-.35,
      panes:t<beats.woven?0:.8*ease(beats.woven,beats.woven+.7,t)*(1-ease(beats.clear-.5,beats.clear,t))})
    glass.fill()
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR)
    // Lines lie closer together from afar, so each gives less light there.
    const settled=mix(.2,.46,ease(.45,1.05,v.zoom))
    const second=t>=beats.turn,web=this.webs[Number(second)]
    const gone=second?0:released(t)
    if(gone<1&&(second?t>beats.woven:t>beats.grid)){
      glass.use('ray',{...at,inch:v.inch,time:t,gone,inward:second?beats.inward:99,reach,half_:Math.max(.42,v.pen*.02),rush:v.rush,
        settled:settled*(second?1:.9),run:beats.run,running:second?.85*ease(beats.run-.1,beats.run+.4,t)*(1-ease(beats.inward,beats.inward+.5,t)):0})
      gl.bindVertexArray(web.array);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,web.count)
    }
    const dots=dotsAt(t)
    if(dots.length){
      const {data}=motes
      for(const [i,d] of dots.entries())data.set([d.x,d.y,d.size,d.light,d.from[0],d.from[1],0,0],i*8)
      gl.bindBuffer(gl.ARRAY_BUFFER,motes.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)
      glass.use('mote',{...at,inch:v.inch,pen:v.pen})
      gl.bindVertexArray(motes.array);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,dots.length)
    }
    gl.bindVertexArray(null);gl.disable(gl.BLEND)
    return glass.canvas
  }
}
export type View={x:number,y:number,angle:number,cell:number,pen:number,inch:number,rest:number,wire:number,zoom:number,rush:number}

let rosette:Rosette|undefined
let ready:Promise<void>|undefined
let failures=0,again=0
let timer=0
export function release(){
  rosette?.glass.dispose();rosette=ready=undefined
  clearTimeout(timer)
}
// The scene keeps its card memory only as long as somebody looks at it.
function keep(seconds:number){
  clearTimeout(timer)
  timer=window.setTimeout(release,seconds*1000)
}
// A browser that lost its graphics process may refuse for a moment, until it
// has a new one. One without WebGL2 always refuses, so stop asking in the end.
function failed(){failures++;again=performance.now()+400}
// Says once why the 2D canvas paints it.
let told=false
function plain(why:unknown){if(!told){told=true;console.warn('Using the canvas rosette',why)}}
function open(){
  if(rosette||failures>12||performance.now()<again)return rosette
  try{
    const here=rosette=new Rosette()
    here.glass.canvas.addEventListener('webglcontextlost',()=>{if(rosette===here)release()},{once:true})
  }catch(e){
    failed()
    // After a stop kept.ts says when to ask again, also for a film that stands still.
    if(later(()=>{release();failures=again=0}))again=Infinity
    else plain(e)
  }
  return rosette
}
export function prepareRosette(pause?:PaintBreak){
  const here=open()
  keep(60)
  return ready??=here&&slowly(here.steps(),pause,()=>rosette===here).catch(()=>{if(rosette===here)release()})
}
// A picture from a lost context is empty, and the event that says so comes
// later. Build everything once more, and leave the frame to the 2D canvas
// when that doesn't help either.
function picture(w:number,h:number,t:number,view:View){
  let why:unknown
  for(let i=0;i<2;i++){
    const here=open()
    if(!here)return
    try{
      const drawn=here.draw(w,h,t,view)
      if(!here.glass.gl.isContextLost()){failures=0;return drawn}
    }catch(e){
      // A lost context throws as well.
      if(!here.glass.gl.isContextLost())why=e
    }
    release()
  }
  failed();if(why)plain(why)
}
// False without WebGL2. The scene then draws lattice, pairs and dots by hand.
export function light(c:C,w:number,h:number,t:number,view:View){
  const drawn=picture(w,h,t,view)
  if(!drawn)return false
  keep(8)
  c.save();c.globalCompositeOperation='screen'
  c.drawImage(drawn,0,0)
  c.restore()
  return true
}

export function byHand(c:C,t:number,inch:number,pen:number,dot:CanvasImageSource){
  const {square,window}=plan(),second=t>=beats.turn,opacity=c.globalAlpha
  const gone=second?ease(beats.inward,beats.inward+.8,t):released(t)
  const inks=[new Path2D(),new Path2D()]
  for(const {a,b,at,teal} of second?window:square){
    const u=Math.min(1,(t-at)/flight)
    if(u<=0)continue
    const line=inks[Number(teal)]
    line.moveTo(a[0]*inch,a[1]*inch);line.lineTo(mix(a[0],b[0],u)*inch,mix(a[1],b[1],u)*inch)
  }
  c.globalAlpha=opacity*.34*(1-gone);c.lineWidth=Math.max(.84,pen*.04)
  for(const [i,line] of inks.entries()){c.strokeStyle=i?'#21d1db':'#ffab33';c.stroke(line)}
  for(const {x,y,size,light} of dotsAt(t)){
    const r=size*pen
    c.globalAlpha=opacity*Math.min(1,light)
    c.drawImage(dot,x*inch-r,y*inch-r,2*r,2*r)
  }
  c.globalAlpha=opacity
}
