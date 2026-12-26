import type {C} from '../../overture/paint.ts'
import {graphics} from '../../overture/kept.ts'
import {cardless} from '../../overture/near.ts'
import {mark} from '../../overture/shaders.ts'
import type {FlowMap} from '../../september/flow-map.ts'

// The lamps and trails of whirl.ts by the graphics card. It works out where each of them is and
// how bright, as the code there does, and lays them over each other one by one with the same
// roundings. Light adds up in any order, so what comes out is the same picture. Only at the edges
// of the trails do the browsers differ, each with its own way of smoothing, and this is another.
// A device without a graphics card stays with the code there.
export type Lamp={n:number,start:number,speed:number,shift:number,heat:number,seed:number,hue:number,exposure:number,shine:number,fire:number,stagger:number,px:number,py:number}
export type Moment={
  // The projection of flow-map.ts, and the clock the lamps run by.
  tilt:number,wide:number,high:number,angle:number,azimuth:number,perspective:number,clock:number,
  x:number,y:number,radius:number,k:number,diam:number,tau:number,coverage:number,core:number,exit:number,faint:number,
  // Seconds since the first lamps leave for the ruler, and when the first of them are there.
  since:number,until:number
}
const parts=12,rows=257
const head=/* glsl */`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
`
const place=head+/* glsl */`
in vec4 light;in vec4 own;in vec4 goal;in vec2 burn;
uniform sampler2D flow;uniform sampler2D clocks;
uniform vec4 lens;uniform vec4 turn;uniform vec4 field;uniform vec4 look;uniform vec4 ends;uniform float beat;uniform float faint;
uniform vec4 page;uniform vec2 canvas;
float part(float x){return clamp(x,0.,1.);}
float ease(float a,float b,float x){float t=part((x-a)/(b-a));return t*t*(3.-2.*t);}
float travel(float life){
  float s=part(life)*256.,i=min(255.,floor(s));ivec2 p=ivec2(i,light.x);
  return mix(texelFetch(clocks,p,0).x,texelFetch(clocks,p+ivec2(1,0),0).x,s-i);
}
// To the right and up, how far behind the middle, and how far from the axis.
vec4 project(float u){
  float wide=float(textureSize(flow,0).x-1),s=part(u)*wide,j=min(wide-1.,floor(s));ivec2 p=ivec2(j,light.x);
  vec4 a=texelFetch(flow,p,0),b=mix(a,texelFetch(flow,p+ivec2(1,0),0),s-j);
  float r=b.x*lens.z,z=b.z*lens.w,phi=b.y*turn.x+a.w+turn.y+light.w,x=r*cos(phi),y=r*sin(phi);
  float d=y*lens.x-z*lens.y,near=1./(1.+turn.z*d);
  return vec4(x*near,(z*lens.x+y*lens.y)*near,d,r);
}
float life,spread,power;bool hot;
vec2 at(vec4 q){return field.xy+mix(field.z*vec2(q.x,-q.y),goal.xy*field.w,spread);}
// False where a lamp is out.
bool lit(out vec4 q){
  life=fract(light.y+turn.w/light.z);
  float u=travel(life);q=project(u);
  spread=ease(goal.z*.26,ends.y+goal.z*.22,ends.x);
  float on=mix(ease(0.,.032,u)*(1.-ease(.91,1.,u)),.56,spread);
  if(on<.015)return false;
  float front=part(.5-q.z*1.53/look.y);
  power=look.z*on*(.24+.77*front)*(1.07+.18*look.w)*(1.-.86*ends.z);
  hot=q.w/look.y+.1*(own.z-.5)<.232;
  return true;
}
vec4 on(vec2 p){return vec4(p.x/canvas.x*2.-1.,1.-p.y/canvas.y*2.,0,1);}`
// The browser softens the edge of a picture over one pixel: half a pixel out, half a pixel in.
const lampVertex=place+/* glsl */`
out vec2 inside;flat out float half_;flat out float level;flat out float kind;
void main(){
  gl_Position=vec4(3,3,3,1);vec4 q;
  if(!lit(q))return;
  float flash=.5+.5*cos(beat+goal.w);flash=.39+.61*flash*flash*flash;
  float r=look.x*(.00163+.00245*own.x+.005*burn.x+.0089*burn.y*flash)+spread*field.w*3.;
  level=part(power*min(1.,r*.49)*(.26+.55*own.x));
  if(level<faint||level<=0.)return;
  half_=max(.85,r*.767)*page.x;kind=hot?0.:1.;
  inside=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*(half_+.5);
  gl_Position=on(at(q)*page.x+page.yz+inside);
}`
const lampFragment=head+/* glsl */`
in vec2 inside;flat in float half_;flat in float level;flat in float kind;uniform sampler2DArray stamps;out vec4 color;
void main(){
  vec2 edge=clamp(half_+.5-abs(inside),0.,1.);
  color=texture(stamps,vec3(inside/half_*.5+.5,kind))*(level*edge.x*edge.y);
}`
// A trail is a line of twelve pieces that gets fainter after every fourth. Each of the three
// parts has round ends of its own, and where two pieces meet, a point belongs to one of them.
const trailVertex=place+/* glsl */`
flat out vec4 from;flat out vec4 way;flat out vec4 cuts;flat out vec3 span;flat out vec4 tone;
vec2 along(vec2 d){float l=length(d);return l>1e-4?d/l:vec2(1,0);}
void main(){
  gl_Position=vec4(3,3,3,1);vec4 q;
  if(!lit(q)||spread>.87)return;
  int part_=gl_InstanceID%${parts}/4,i=gl_InstanceID%4;
  float each=own.w/(10.*light.z),wide=look.x*(.00085+.00188*burn.x);
  if(each*float(part_*4+i+1)>=life)return;
  float level=part(power*(1.-spread)*min(1.,wide)*(.306+.439*burn.x));
  for(int k=0;k<part_;k++)level*=.53;
  if(level<faint||level<=0.)return;
  vec2 p[5];int last=0;float before=0.,whole=0.;
  for(int k=0;k<5;k++){
    int n=part_*4+k;float back=each*float(n);
    if(back>=life)break;
    p[k]=at(n==0?q:project(travel(life-back)))*page.x+page.yz;last=k;
    if(k>0){whole+=distance(p[k],p[k-1]);if(k==i)before=whole;}
  }
  vec2 a=p[i],b=p[i+1],d=along(b-a);
  cuts=vec4(i>0?along(a-p[i-1])+d:vec2(0),i+1<last?d+along(p[i+2]-b):vec2(0));
  float h=max(.64,wide)*page.x*.5,over=h+1.;
  from=vec4(a,b);way=vec4(d,i>0?1:0,i+1<last?1:0);span=vec3(before,whole,h);
  tone=vec4(hot?vec3(255,211,130):vec3(255,154,66),255)/255.*level;
  gl_Position=on(((gl_VertexID&1)==0?a-d*over:b+d*over)+vec2(-d.y,d.x)*((gl_VertexID>>1)==0?-over:over));
}`
// The share of a pixel that lies under the line.
const trailFragment=head+/* glsl */`
flat in vec4 from;flat in vec4 way;flat in vec4 cuts;flat in vec3 span;flat in vec4 tone;uniform vec2 canvas;out vec4 color;
vec2 side;
float sq(float x){x=max(0.,x);return x*x*.5;}
float upTo(float x){
  float a=side.x,b=side.y;
  return (sq(x+(a+b)*.5)-sq(x+(a-b)*.5)-sq(x-(a-b)*.5)+sq(x-(a+b)*.5))/(a*b);
}
// The line's width added up from its round start to here.
float round_(float x,float h){x=clamp(x,0.,h);return .5*(x*sqrt(max(0.,h*h-x*x))+h*h*asin(min(1.,x/h)));}
float widths(float u){return span.z*clamp(u,0.,span.y)+round_(u-span.y,span.z)-round_(-u,span.z);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,canvas.y-gl_FragCoord.y),a=p-from.xy,b=p-from.zw,d=way.xy;
  if(way.z>0.&&dot(a,cuts.xy)<0.||way.w>0.&&dot(b,cuts.zw)>=0.)discard;
  float u=span.x+dot(a,d),s=a.y*d.x-a.x*d.y,h=widths(u+.5)-widths(u-.5);
  side=vec2(max(abs(d.x),abs(d.y)),max(.02,min(abs(d.x),abs(d.y))));
  float cover=upTo(s+h)-upTo(s-h);
  if(cover<=0.)discard;
  color=tone*min(1.,cover);
}`
type Program={program:WebGLProgram,at:(name:string)=>WebGLUniformLocation|null}
export class WhirlCard{
  readonly canvas:HTMLCanvasElement
  private gl:WebGL2RenderingContext
  private lamps!:Program
  private trails!:Program
  private all!:WebGLVertexArrayObject
  private few!:WebGLVertexArrayObject
  private count=0
  private exposed=0
  private flow!:WebGLTexture
  private clocks!:WebGLTexture
  private stamps!:WebGLTexture
  ready=false
  static make(){
    const gl=!cardless()&&graphics(document.createElement('canvas'),{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
    if(gl)return new WhirlCard(gl)
  }
  private constructor(gl:WebGL2RenderingContext){this.gl=gl;this.canvas=gl.canvas as HTMLCanvasElement}
  get lost(){return cardless()||this.gl.isContextLost()}
  // A pause wherever the browser or the card has something to do.
  *build(map:FlowMap,inverse:Float32Array,seeds:readonly Lamp[],pictures:readonly HTMLCanvasElement[]):Generator<void>{
    const {gl}=this,later=gl.getExtension('KHR_parallel_shader_compile'),names=['light','own','goal','burn']
    const made=[[lampVertex,lampFragment],[trailVertex,trailFragment]].map(([vertex,fragment]):Program=>{
      const program=gl.createProgram()
      for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
        const s=gl.createShader(kind)!;gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(program,s)
      }
      names.forEach((name,i)=>gl.bindAttribLocation(program,i,name));gl.linkProgram(program)
      const known=new Map<string,WebGLUniformLocation|null>()
      return {program,at:name=>{if(!known.has(name))known.set(name,gl.getUniformLocation(program,name));return known.get(name)!}}
    })
    yield
    const give=(list:readonly Lamp[],each:number)=>{
      const numbers=new Float32Array(list.flatMap(s=>[s.n,s.start,s.speed,s.shift,s.heat,s.seed,s.hue,s.exposure,s.px,s.py,s.stagger,s.seed*730%(2*Math.PI),s.shine,s.fire]))
      const vao=gl.createVertexArray()!
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,numbers,gl.STATIC_DRAW)
      names.forEach((_,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i<3?4:2,gl.FLOAT,false,56,16*i);gl.vertexAttribDivisor(i,each)})
      gl.bindVertexArray(null)
      return vao
    }
    this.count=seeds.length;this.all=give(seeds,1);yield
    const exposed=seeds.filter(s=>s.exposure);this.exposed=exposed.length;this.few=give(exposed,parts);yield
    const table=(kind:number,format:number,wide:number,numbers:Float32Array)=>{
      const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t)
      gl.texImage2D(gl.TEXTURE_2D,0,kind,wide,map.count,0,format,gl.FLOAT,numbers)
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
      return t
    }
    this.flow=table(gl.RGBA32F,gl.RGBA,map.data.length/4/map.count,map.data);this.clocks=table(gl.R32F,gl.RED,rows,inverse)
    // The browser shrinks a canvas without smaller copies, too.
    this.stamps=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.stamps)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,pictures[0].width,pictures[0].height,pictures.length)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    pictures.forEach((p,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,p.width,p.height,1,gl.RGBA,gl.UNSIGNED_BYTE,p))
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v)
    const reached=mark(gl);yield
    while(!reached())yield
    for(const {program} of made){
      while(later&&!gl.isContextLost()&&!gl.getProgramParameter(program,later.COMPLETION_STATUS_KHR))yield
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        if(!gl.isContextLost())console.warn('Drawing the whirl without the card',gl.getProgramInfoLog(program))
        return
      }
    }
    [this.lamps,this.trails]=made
    this.ready=true
  }
  draw(c:C,m:Moment){
    const {gl,canvas}=this,{width,height}=c.canvas,{a,e,f}=c.getTransform()
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    gl.viewport(0,0,width,height);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
    const root=Math.sqrt(m.tau)
    const use=({program,at}:Program)=>{
      gl.useProgram(program)
      for(const [i,[name,kind,t]] of ([['flow',gl.TEXTURE_2D,this.flow],['clocks',gl.TEXTURE_2D,this.clocks],['stamps',gl.TEXTURE_2D_ARRAY,this.stamps]] as const).entries()){
        gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(kind,t);gl.uniform1i(at(name),i)
      }
      gl.uniform4f(at('lens'),Math.cos(m.tilt),Math.sin(m.tilt),m.wide,m.high)
      gl.uniform4f(at('turn'),m.angle,m.azimuth%(2*Math.PI),m.perspective,m.clock)
      gl.uniform4f(at('field'),m.x,m.y,m.radius,m.k);gl.uniform4f(at('look'),m.diam,root,m.coverage,m.core)
      gl.uniform4f(at('ends'),m.since,m.until,m.exit,0);gl.uniform1f(at('beat'),m.clock*34%(2*Math.PI));gl.uniform1f(at('faint'),m.faint)
      gl.uniform4f(at('page'),a,e,f,0);gl.uniform2f(at('canvas'),width,height)
    }
    use(this.lamps);gl.bindVertexArray(this.all);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.count)
    if(m.diam>=18){use(this.trails);gl.bindVertexArray(this.few);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.exposed*parts)}
    gl.bindVertexArray(null)
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='lighter';c.drawImage(canvas,0,0);c.restore()
  }
  dispose(){this.gl.getExtension('WEBGL_lose_context')?.loseContext();this.canvas.width=this.canvas.height=1}
}
