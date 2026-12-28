import {type C,sheet,spot} from '../overture/paint.ts'
import {graphics} from '../overture/kept.ts'
import {cardless} from '../overture/near.ts'
import {type View,corners,lamp} from './light.ts'
import {type Stars,fileCount} from './tracery.ts'
import type {Aisle} from './lightfield.ts'
import {finish} from '../overture/steps.ts'
import {hues,lining,rays,shaftCount,start} from './shafts.ts'

// The lights of lightfield.ts by the graphics card. It works out where each of them is and how
// bright, exactly as the code there does, and adds up their whole numbers. What comes out is the
// same picture. A device without WebGL, or one that can't add numbers in a picture, stays there.
export type Moment={reveal:number,outbound:number,inbound:number,marked:number,beat:number,exposure:number,strong:number}
// The strips in which lightfield.ts measures the light, for both ways of drawing it: their width,
// and how many squares they reach up and down. Up to the first level nothing changes. The second
// is never exceeded.
export const square=16,reach=5,plenty=23,most=37
const real=(n:number)=>n.toFixed(1)
const head=/* glsl */`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`
const place=/* glsl */`
in vec3 at;in vec3 own;
uniform mat3 turn;uniform vec4 lens;uniform vec4 page;uniform vec4 wave;uniform float beat;
float part(float x){return clamp(x,0.,1.);}
vec2 spot;float size,power,warm,flicker;
// False where there is nothing to be seen of it.
bool light(){
  float s=own.x,o=own.z,u=wave.x-o-s*17.;
  if(u<=0.)return false;
  vec3 v=turn*at;
  float depth=lens.x+v.z;
  if(depth<19.)return false;
  size=lens.y/depth;
  float lag=part(1.-u/45.);
  spot=page.zw+v.xy*(size*lens.z*(1.+lag*lag*.153));
  if(spot.x<0.||spot.x>=page.x-1.||spot.y<0.||spot.y>=page.y-1.)return false;
  float relight=wave.y-o,replay=o-wave.z,front=max(0.,1.-min(abs(relight),abs(replay))/32.);
  float passed=part((relight+7.)/19.),retreat=part((replay+7.)/19.);
  warm=mix(mix(own.y*.56,.89,passed*.63+retreat*.37),.65,lag);
  flicker=cos(s*1382.+beat+o*.14);
  power=(.37+s*s*1.22)*(.91+.43*flicker)*(.63+front*front*3.91+1.35*lag+wave.w*.96)*part(u*.33)*part((depth-19.)/58.);
  return true;
}`
const scatterVertex=head+place+/* glsl */`
flat out vec4 share;flat out ivec2 corner;flat out float gold;
void main(){
  gl_Position=vec4(3,3,3,1);gl_PointSize=2.;
  if(!light())return;
  vec2 base=floor(spot),d=spot-base;
  float amount=min(1103.,69.*power*min(5.44,size*lens.z)*lens.w);
  share=vec4(amount,d,0);corner=ivec2(base);gold=warm;
  gl_Position=vec4((base+1.)/page.xy*2.-1.,0,1);gl_Position.y=-gl_Position.y;
}`
// Four pixels share it, in whole numbers. The third number is for the strips.
const scatterFragment=head+/* glsl */`
flat in vec4 share;flat in ivec2 corner;flat in float gold;uniform vec4 page;out vec4 sum;
void main(){
  ivec2 p=ivec2(gl_FragCoord.x,page.y-gl_FragCoord.y)-corner;
  float amount=share.x*(p.x==0?1.-share.y:share.y)*(p.y==0?1.-share.z:share.z),yellow=floor(amount*gold);
  sum=vec4(floor(amount)-yellow,yellow,p.x+p.y==0?share.x/1024.:0.,0);
}`
const flat_=head+/* glsl */`void main(){gl_Position=vec4(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1,0,1);}`
// How much light there is in each square, with one square of margin all around.
const squares=head+/* glsl */`
uniform sampler2D sums;uniform vec4 page;out vec4 all;
void main(){
  ivec2 first=(ivec2(gl_FragCoord.xy)-1)*${square},most=ivec2(page.xy);float sum=0.;
  for(int y=0;y<${square};y++)for(int x=0;x<${square};x++){
    ivec2 p=first+ivec2(x,y);
    if(p.x>=0&&p.y>=0&&p.x<most.x&&p.y<most.y)sum+=texelFetch(sums,ivec2(p.x,most.y-1-p.y),0).z;
  }
  all=vec4(sum,0,0,1);
}`
const strips=head+/* glsl */`
uniform sampler2D sums;out vec4 held;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);int rows=textureSize(sums,0).y;float sum=0.;
  for(int j=-${reach};j<=${reach};j++)if(p.y+j>=0&&p.y+j<rows)sum+=texelFetch(sums,p+ivec2(0,j),0).x*float(${reach+1}-abs(j));
  float light=sum*1024./${real(((reach+1)*square)**2)},plenty=${real(plenty)},more=${real(most-plenty)};
  held=vec4(light<=plenty?1.:(plenty+more*(1.-exp((plenty-light)/more)))/light,0,0,1);
}`
const limit=/* glsl */`
uniform sampler2D held;
float heldAt(vec2 p){
  vec2 u=p/${real(square)}+.5,f=fract(u);ivec2 i=ivec2(u);
  return mix(mix(texelFetch(held,i,0).x,texelFetch(held,i+ivec2(1,0),0).x,f.x),
    mix(texelFetch(held,i+ivec2(0,1),0).x,texelFetch(held,i+1,0).x,f.x),f.y);
}`
const print=head+limit+/* glsl */`
uniform sampler2D sums;uniform vec4 page;uniform int foot;out vec4 color;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)-ivec2(0,foot);vec2 pair=texelFetch(sums,p,0).xy*heldAt(vec2(p.x,int(page.y)-1-p.y));
  color=vec4(floor(min(vec3(255),pair.y*vec3(1.37,.92,.31)+pair.x*vec3(.32,.91,1.47)))/255.,1);
}`
// The few that shine: a halo each, and a star on the ones that flicker up.
const shineVertex=head+place+limit+/* glsl */`
uniform vec4 look;uniform float strong;uniform vec2 canvas;uniform bool star;out vec2 uv;out float level;flat out float gold;flat out float radius;
void main(){
  gl_Position=vec4(3,3,3,1);
  if(!light()||power<=.19||star&&flicker<=.42)return;
  float r=min(20.,pow(size,.52)*(1.21+power*2.));
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,b=look.xy;
  radius=r*(star?1.57:3.54)*look.z*look.w;uv=star?q*(radius+1.):q;q=star?uv:q*radius;
  level=strong*min(1.,.17+.35*power)*heldAt(spot);gold=warm>.5?1.:0.;
  if(star)q=vec2(q.x*b.x-q.y*b.y,q.x*b.y+q.y*b.x);
  vec2 p=(spot*look.w+q)/canvas;
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);
}`
const shineFragment=head+/* glsl */`
in vec2 uv;in float level;flat in float gold;flat in float radius;uniform sampler2D halos;uniform sampler2D widths;uniform bool star;out vec4 color;
// The share of a pixel that the star covers, in sixteen rows. It is as sharp as one drawn as a path.
float covered(){
  float sum=0.;
  for(int k=0;k<16;k++){
    float y=abs(uv.y+(float(k)+.5)/16.-.5)/radius,w=y<1.?radius*texture(widths,vec2(y,.5)).x:0.;
    sum+=clamp(min(uv.x+.5,w)-max(uv.x-.5,-w),0.,1.);
  }
  return sum/16.;
}
void main(){
  if(star)color=vec4(255,252,218,255)/255.*covered()*level;
  else color=texture(halos,vec2((uv.x*.5+.5+gold)*.5,uv.y*.5+.5))*level;
}`
// The shafts of the rose window: of each a wedge, then the line along its middle, one over the
// other as shafts.ts lays them, each with an edge softened over one pixel. Beyond the reach there
// is no light, so they end there.
const shaftVertex=head+/* glsl */`
in vec4 at;in vec2 own;uniform vec4 seat;uniform vec2 canvas;out vec2 along;flat out vec2 side;flat out float level;
void main(){
  bool line=gl_VertexID>5;int n=gl_VertexID%6;
  float r=seat.z,first=line?0.:r*${start},x=n==1||n==2||n==4?r:first,wide=line?own.y*seat.w*.5:own.x*(r-first);
  along=vec2(x,(n==2||n==4||n==5?1.:-1.)*(line?wide+1.:own.x*(x-first)+1.));
  side=line?vec2(0,wide):vec2(own.x,-own.x*first);level=line?at.z*${lining}:at.z;
  vec2 p=(seat.xy+vec2(along.x*at.x-along.y*at.y,along.x*at.y+along.y*at.x))/canvas;
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);
}`
const shaftFragment=head+/* glsl */`
in vec2 along;flat in vec2 side;flat in float level;uniform vec4 seat;out vec4 color;
const vec4 hues[${hues.length}]=vec4[](${hues.map(h=>`vec4(${[1,3,5,7].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(6))})`)});
void main(){
  float wide=side.x*along.x+side.y,u=clamp(along.x/seat.z,0.,1.)*${real(hues.length-1)};int i=min(${hues.length-2},int(u));
  vec4 hue=mix(hues[i],hues[i+1],u-float(i));
  color=vec4(hue.rgb,1)*(hue.a*level*clamp(min(along.y+.5,wide)-max(along.y-.5,-wide),0.,1.));
}`
// How wide the star is on either side at each height, from its middle to its tip.
const heights=256
export function widths(){
  const out=new Float32Array(heights),[,y0,x1,y1,x2,y2,x3,y3]=corners
  const at=(a:number,b:number,c:number,d:number,s:number)=>(1-s)**3*a+3*(1-s)**2*s*b+3*(1-s)*s*s*c+s**3*d
  for(let i=0;i<heights;i++){
    let from=0,to=1
    for(let k=0;k<30;k++){const s=(from+to)/2;if(-at(y0,y1,y2,y3,s)>(i+.5)/heights)from=s;else to=s}
    out[i]=at(0,x1,x2,x3,from)
  }
  return out
}
type Program={program:WebGLProgram,at:(name:string)=>WebGLUniformLocation|null}
export class LightCard{
  readonly canvas:HTMLCanvasElement
  private gl:WebGL2RenderingContext
  private scatter!:Program
  private squares!:Program
  private strips!:Program
  private print!:Program
  private shine!:Program
  private shaft!:Program
  private round!:WebGLVertexArrayObject
  private turns!:WebGLBuffer
  private readonly numbers=new Float32Array(6*shaftCount)
  private begun?:Program[]
  private all!:WebGLVertexArrayObject
  private few!:WebGLVertexArrayObject
  private none!:WebGLVertexArrayObject
  private shining=0
  private size=[0,0]
  private sums!:WebGLTexture
  private grid!:WebGLTexture
  private held!:WebGLTexture
  private halos!:WebGLTexture
  private widths!:WebGLTexture
  private into:Record<'sums'|'grid'|'held',WebGLFramebuffer|null>={sums:null,grid:null,held:null}
  ready=false
  // The shafts can be drawn. They need much less than the lights, and nothing of the stars.
  lit=false
  // Whoever needs the picture now doesn't wait for the shaders to be ready by themselves.
  hurry=false
  static make(){
    const canvas=document.createElement('canvas'),gl=!cardless()&&graphics(canvas,{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
    if(!gl)return
    if(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))return new LightCard(gl)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  private constructor(gl:WebGL2RenderingContext){this.gl=gl;this.canvas=gl.canvas as HTMLCanvasElement}
  get lost(){return cardless()||this.gl.isContextLost()}
  private compile(pairs:string[][]){
    const {gl}=this
    return pairs.map(([vertex,fragment]):Program=>{
      const program=gl.createProgram()
      for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
        const s=gl.createShader(kind)!;gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(program,s)
      }
      gl.bindAttribLocation(program,0,'at');gl.bindAttribLocation(program,1,'own');gl.linkProgram(program)
      const known=new Map<string,WebGLUniformLocation|null>()
      return {program,at:name=>{if(!known.has(name))known.set(name,gl.getUniformLocation(program,name));return known.get(name)!}}
    })
  }
  // Waits for them, and says whether they can be used.
  private *linked(made:Program[]):Generator<void,boolean>{
    const {gl}=this,later=gl.getExtension('KHR_parallel_shader_compile')
    for(const {program} of made){
      while(later&&!this.hurry&&!gl.isContextLost()&&!gl.getProgramParameter(program,later.COMPLETION_STATUS_KHR))yield
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        if(!gl.isContextLost())console.warn('Drawing the lights without the card',gl.getProgramInfoLog(program))
        return false
      }
    }
    return true
  }
  private begin(){return this.begun??=this.compile([[shaftVertex,shaftFragment]])}
  // The shafts alone, for whoever comes when the lights are over.
  *open():Generator<void>{
    const {gl}=this,made=this.begin()
    if(!this.round){
      this.round=gl.createVertexArray()!;this.turns=gl.createBuffer()!
      gl.bindVertexArray(this.round);gl.bindBuffer(gl.ARRAY_BUFFER,this.turns);gl.bufferData(gl.ARRAY_BUFFER,this.numbers,gl.DYNAMIC_DRAW)
      for(const k of [0,1]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,k?2:4,gl.FLOAT,false,24,16*k);gl.vertexAttribDivisor(k,1)}
      gl.bindVertexArray(null)
    }
    yield
    if(!(yield* this.linked(made)))return
    this.shaft=made[0];this.lit=true
  }
  // A pause wherever the browser or the card has something to do.
  *build({xyz,seed,heat,order}:Stars):Generator<void>{
    const {gl}=this
    const made=this.compile([[scatterVertex,scatterFragment],[flat_,squares],[flat_,strips],[flat_,print],[shineVertex,shineFragment]])
    this.begin()
    yield
    const list=(from:(i:number)=>boolean)=>{
      const few:number[]=[]
      for(let i=0;i<fileCount;i++)if(from(i))few.push(i)
      return few
    }
    const lay=(count:number,index:(k:number)=>number)=>{
      const f=new Float32Array(count*6)
      for(let k=0,n=0;k<count;k++){
        const i=index(k)
        f[n++]=xyz[3*i];f[n++]=xyz[3*i+1];f[n++]=xyz[3*i+2];f[n++]=seed[i];f[n++]=heat[i];f[n++]=order[i]
      }
      return f
    }
    const give=(numbers:Float32Array,each:number)=>{
      const vao=gl.createVertexArray()!
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,numbers,gl.STATIC_DRAW)
      for(const k of [0,1]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,24,12*k);gl.vertexAttribDivisor(k,each)}
      gl.bindVertexArray(null)
      return vao
    }
    const shine=list(i=>seed[i]>.9948);this.shining=shine.length
    this.all=give(lay(fileCount,k=>k),0);yield
    this.few=give(lay(shine.length,k=>shine[k]),1);this.none=gl.createVertexArray()!
    const both=sheet(512,256);both.drawImage(lamp('cyan'),0,0);both.drawImage(lamp('gold'),256,0)
    const picture=(c:C)=>{
      const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas)
      gl.generateMipmap(gl.TEXTURE_2D)
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
      return t
    }
    this.halos=picture(both)
    const t=this.widths=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,heights,1,0,gl.RED,gl.FLOAT,widths())
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    yield
    if(!(yield* this.linked(made)))return
    [this.scatter,this.squares,this.strips,this.print,this.shine]=made
    yield* this.open()
    this.ready=true
  }
  private resize(w:number,h:number){
    if(this.size[0]===w&&this.size[1]===h)return
    const {gl}=this
    this.size=[w,h]
    const make=(old:WebGLTexture|undefined,frame:'sums'|'grid'|'held',w:number,h:number)=>{
      if(old)gl.deleteTexture(old)
      const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h)
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.into[frame]??=gl.createFramebuffer());gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)
      return t
    }
    const columns=Math.ceil(w/square)+2,rows=Math.ceil(h/square)+2
    this.sums=make(this.sums,'sums',w,h);this.grid=make(this.grid,'grid',columns,rows);this.held=make(this.held,'held',columns,rows)
  }
  // The canvas has room for the sheet of the lights, and for the whole picture.
  private fit(w:number,h:number,v:View){
    const {canvas}=this,wide=Math.round(v.w*v.q),high=Math.round(v.h*v.q),W=Math.max(w,wide),H=Math.max(h,high)
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    return {wide,high,H}
  }
  // Draws the lights on `full` and what shines of them on `c`.
  draw(c:C,full:C,v:View,q:number,cam:Aisle,m:Moment){finish(this.passes(c,full,v,q,cam,m))}
  // The same with a pause after each program. The first time a program draws, the browser still has
  // to get it ready for the card, and its textures and points as well.
  *passes(c:C,full:C,v:View,q:number,cam:Aisle,m:Moment):Generator<void>{
    const {gl,canvas}=this,{width:w,height:h}=full.canvas,{wide,high,H}=this.fit(w,h,v)
    this.resize(w,h)
    const use=({program,at}:Program,textures:Record<string,WebGLTexture>={})=>{
      gl.useProgram(program)
      Object.entries(textures).forEach(([name,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(at(name),i)})
      gl.uniform4f(at('page'),w,h,q*cam.x,q*cam.y)
      return at
    }
    const light=(at:Program['at'])=>{
      gl.uniformMatrix3fv(at('turn'),false,[cam.a,cam.e,cam.j,cam.b,cam.f,cam.k,cam.d,cam.g,cam.l])
      gl.uniform4f(at('lens'),cam.distance,cam.focal,q,m.exposure);gl.uniform4f(at('wave'),m.reveal,m.outbound,m.inbound,m.marked);gl.uniform1f(at('beat'),m.beat)
    }
    const to=(frame:WebGLFramebuffer|null,x:number,y:number,w:number,h:number)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(x,y,w,h)}
    const columns=Math.ceil(w/square)+2,rows=Math.ceil(h/square)+2
    gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
    to(this.into.sums,0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT)
    light(use(this.scatter));gl.bindVertexArray(this.all);gl.drawArrays(gl.POINTS,0,fileCount)
    yield
    gl.disable(gl.BLEND);gl.bindVertexArray(this.none)
    to(this.into.grid,0,0,columns,rows);use(this.squares,{sums:this.sums});gl.drawArrays(gl.TRIANGLES,0,3)
    to(this.into.held,0,0,columns,rows);use(this.strips,{sums:this.grid});gl.drawArrays(gl.TRIANGLES,0,3)
    yield
    // The canvas counts from its foot.
    to(null,0,H-high,wide,high);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR)
    const at=use(this.shine,{halos:this.halos,widths:this.widths,held:this.held});light(at)
    gl.uniform4f(at('look'),Math.cos(cam.bank),Math.sin(cam.bank),q,v.q/q);gl.uniform1f(at('strong'),m.strong);gl.uniform2f(at('canvas'),wide,high)
    gl.bindVertexArray(this.few)
    for(const star of [0,1]){gl.uniform1i(at('star'),star);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.shining)}
    c.save();c.globalCompositeOperation='screen';c.drawImage(canvas,0,0,wide,high,0,0,v.w,v.h);c.restore()
    yield
    gl.disable(gl.BLEND);gl.bindVertexArray(this.none)
    to(null,0,H-h,w,h);gl.uniform1i(use(this.print,{sums:this.sums,held:this.held})('foot'),H-h);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)
    full.drawImage(canvas,0,0,w,h,0,0,w,h)
  }
  // All shafts on black, and that over `c` in one go. Light over light comes out the same in any order.
  shafts(c:C,{w,h}:{w:number,h:number},v:View,x:number,y:number,r:number,t:number,brightness:number,tilt:number){
    const {gl,canvas,numbers}=this,{wide,high,H}=this.fit(w,h,v)
    let n=0
    for(const {angle,half,tip,strength,width} of rays(t,brightness)){
      numbers[n++]=Math.cos(angle+tilt);numbers[n++]=Math.sin(angle+tilt);numbers[n++]=strength;numbers[n++]=0
      numbers[n++]=half/(tip-start);numbers[n++]=width
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,this.turns);gl.bufferSubData(gl.ARRAY_BUFFER,0,numbers)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,H-high,wide,high)
    gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR)
    const {program,at}=this.shaft
    gl.useProgram(program);gl.uniform4f(at('seat'),x*v.q,y*v.q,r*v.q,v.q);gl.uniform2f(at('canvas'),wide,high)
    gl.bindVertexArray(this.round);gl.drawArraysInstanced(gl.TRIANGLES,0,12,shaftCount)
    gl.bindVertexArray(null);gl.disable(gl.BLEND)
    c.save();c.globalCompositeOperation='screen';c.drawImage(canvas,0,0,wide,high,0,0,v.w,v.h);c.restore()
  }
  dispose(){this.gl.getExtension('WEBGL_lose_context')?.loseContext();this.canvas.width=this.canvas.height=1}
}
