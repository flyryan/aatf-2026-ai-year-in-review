import {ease,type C,type Point} from '../../overture/paint.ts'
import type {Step} from '../../overture/shaders.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import {sat} from '../../stage/math.ts'
import {cues} from './times.ts'
import {type Page,pageAt,size} from './page.ts'
import {pixels} from './slice.ts'
import {pad} from './space.ts'

// Last year's leaf on its way over the fold. It is a sheet of paper that is bound at the
// left. How it stands is told by two angles, the one at the fold and the one at its free
// edge; between the two it bends evenly, and it never gets longer or shorter. Up to the
// moment it stands the paw has it by the edge, and after that it lies on its back.
export type Spot=readonly [number,number,number] // x, y on the page, z above it
type Keys=readonly (readonly [number,number])[]
const {lift,settle,upright}=cues.leaf
// Through all points in one sweep, at rest at both ends, and never further than the next.
export function sweep(keys:Keys,v:number){
  const i=Math.max(0,Math.min(keys.length-2,keys.findLastIndex(([at])=>at<=v))),slope=(j:number)=>(keys[j+1][1]-keys[j][1])/(keys[j+1][0]-keys[j][0])
  const pace=(j:number)=>{if(j<=0||j>=keys.length-1)return 0;const l=slope(j-1),r=slope(j);return l*r<=0?0:2*l*r/(l+r)}
  const [a,from]=keys[i],[b,to]=keys[i+1],d=b-a,u=sat((v-a)/d),q=u*u,c=q*u
  return (2*c-3*q+1)*from+(c-2*q+u)*d*pace(i)+(3*q-2*c)*to+(c-q)*d*pace(i+1)
}
// The rows next to his fingers go with them, the far corner comes last.
const behind=.18
// He lifts the edge slowly, carries it over at one pace and lays it down.
const stands=.52,pace:Keys=[[0,0],[.14,.12],[.29,.30],[.43,.42],[(upright-lift)/(settle-lift)*(1+behind),stands],[.72,.645],[.86,.82],[1,1]]
export const held=(phone:boolean):Point=>{const [W,H]=size(phone);return [W-11,H*(phone?.86:.84)]}
// How far the row y is, 0 it lies there and 1 it lies turned over.
export function turned(t:number,y:number,phone:boolean){
  const [,H]=size(phone),[,Y]=held(phone),off=(v:number)=>Math.hypot(v/H,.32)-.32,far=off(y-Y)/off(Y)
  return sweep(pace,sat((t-lift)/(settle-lift))*(1+behind)-behind*far)
}
// In degrees, against how far it is.
const edge:Keys=[[0,0],[.12,38],[.30,74],[.50,92],[.75,152],[1,180]],fold:Keys=[[0,0],[.24,0],[.50,76],[.75,122],[1,180]]
// It leaves the pad from its edge on, until only the fold holds it.
const leaves=180/Math.PI/sweep(edge,.24)
// And that last bit of it comes off softly, or his paw would catch there.
const soft=.3
type Bend={flat:number,start:number,bends:number}
export function bend(far:number):Bend{
  const ends=sweep(edge,far)*Math.PI/180,start=sweep(fold,far)*Math.PI/180,lies=1-(.42+(leaves-.42)*Math.min(1,far/.24))*ends,flat=lies>soft?lies:lies<-soft?0:(lies+soft)**2/4/soft
  return {flat,start,bends:flat<1?(ends-start)/(1-flat):0}
}
// A point of the sheet, s from the fold. All of it in lengths of the sheet.
function along({flat,start,bends}:Bend,s:number):Point{
  if(s<=flat)return [s,0]
  const u=s-flat,k=bends
  if(Math.abs(k)<1e-4)return [flat+u*Math.cos(start),u*Math.sin(start)]
  return [flat+(Math.sin(start+k*u)-Math.sin(start))/k,(Math.cos(start)-Math.cos(start+k*u))/k]
}
const shapeAt=(t:number,y:number,phone:boolean)=>bend(turned(t,y,phone))
// A point of the leaf, s from the fold in units of the page, wherever it is then.
export function on(t:number,s:number,y:number,phone:boolean):Spot{const [W]=size(phone),[X,Z]=along(shapeAt(t,y,phone),s/W);return [X*W,y,Z*W]}
// Seen from above. `eye`: the point of the page the lens stands over, a little on his side
// of it: what is higher looks larger, and further up in the picture.
const rises=.20
export const high=(phone:boolean)=>1.1/pad(phone).w*size(phone)[0]
export function above3([x,y,z]:Spot,[X,Y]:Point,phone:boolean):Point{
  const m=high(phone)/(high(phone)-z)
  return [X+(x-X)*m,Y+(y-Y)*m-rises*z]
}
// The card draws it from the moment his paw comes, so that nothing changes as it lifts.
export const goes=(t:number)=>t>cues.paws.right[0]&&t<settle
// Its edge has a line only while it stands out from the page below.
const clear=(t:number)=>ease(lift,lift+.2,t)*(1-ease(settle-.25,settle,t))

const vertex=/* glsl */`#version 300 es
layout(location=0) in vec4 at;layout(location=1) in vec4 turn;
uniform mat3 paper;uniform vec2 frame,eye;uniform float high,up,shade;
out vec3 normal;out vec2 st;out float tall;
void main(){
  vec3 p=at.xyz;float layer=0.;
  if(shade>0.){
    // The lamp is no point. Each layer is the shadow of one bit of it, and they lie in even
    // steps across the way the edge of the shadow runs, or one would see stripes.
    float i=float(gl_InstanceID),a=2.*(i+.5)/shade-1.;
    p.xy+=p.z*(vec2(.27,.24)+.15*a*vec2(.80,.60)+.05*sin(i*2.39996)*vec2(-.60,.80));tall=p.z;p.z=0.;layer=(i+1.)/(shade+1.);
  }
  float m=high/(high-p.z);vec2 q=eye+(p.xy-eye)*m-vec2(0.,up*p.z);
  vec3 f=paper*vec3(q,1.);normal=turn.xyz;st=vec2(at.w,turn.w);
  gl_Position=vec4(f.x/frame.x*2.-1.,1.-f.y/frame.y*2.,shade>0.?1.-2.*layer:-at.z/high,1.);
}`
const paint=/* glsl */`#version 300 es
precision highp float;
in vec3 normal;in vec2 st;in float tall;out vec4 color;
uniform sampler2D print,back;uniform vec2 page;uniform float up,off;
void main(){
  vec3 n=normalize(normal),v=normalize(vec3(0.,up,1.));
  float faces=dot(n,v),wide=fwidth(faces);bool front=faces>0.;if(!front)n=-n;
  vec3 c=front?texture(print,st).rgb:texture(back,vec2(1.-st.x,st.y)).rgb;
  // The lamp hangs over the upper left. What lies flat has the light that is in the picture already.
  const vec3 lamp=vec3(-.36,-.30,.883);
  float light=dot(n,lamp)/lamp.z,lit=clamp(light,0.,1.);
  c*=mix(vec3(.76,.65,.53),vec3(1.),lit*lit*(3.-2.*lit));c+=(1.-c)*.55*clamp(light-1.,0.,.3);
  // Thin paper: from behind the light comes through a little.
  c+=vec3(.16,.095,.03)*(1.-lit);
  // Its edge, and the line where it turns away.
  vec2 e=min(st,1.-st)*page,f=fwidth(st*page);float edge=min(e.x/max(f.x,1e-3),e.y/max(f.y,1e-3));
  if(st.x*page.x<4.)edge=e.y/max(f.y,1e-3);
  float ink=max(smoothstep(1.7,.6,edge),.8*smoothstep(1.4,.2,abs(faces)/max(wide,1e-5))*step(.002,wide));
  color=vec4(mix(c,vec3(.35,.20,.10),.72*off*ink),1.);
}`
const dim=/* glsl */`#version 300 es
precision highp float;
in float tall;out vec4 color;uniform float shade;
void main(){color=vec4(smoothstep(0.,9.,tall)/shade);}`
const copy=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;uniform sampler2D from;uniform float shade;
void main(){
  if(shade<=0.){color=texture(from,uv);return;}
  // So many of the layers lie here. One soft step between two of them.
  vec2 d=2.2/vec2(textureSize(from,0));float dark=0.;
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++)dark+=texture(from,uv+d*vec2(x,y)).a*(3.-abs(float(x)))*(3.-abs(float(y)))/81.;
  dark*=.54;color=vec4(vec3(.23,.105,.035)*dark,dark);
}`

const cols=60,rows=22,layers=36,each=8
type Sheet={w:number,h:number,gone:()=>void,soft:{into:WebGLFramebuffer,texture:WebGLTexture},sharp:{into:WebGLFramebuffer,out:WebGLFramebuffer,texture:WebGLTexture}}
export class Leaf{
  readonly programs=['leaf','leaf-shade','leaf-copy'] as const
  private sides=new Map<boolean,{print:Texture,back:Texture}>()
  private mesh?:{array:WebGLVertexArrayObject,points:WebGLBuffer,data:Float32Array}
  private sheet?:Sheet
  constructor(private glass:Glass){}
  compile(){this.glass.compile('leaf',paint,vertex);this.glass.compile('leaf-shade',dim,vertex);this.glass.compile('leaf-copy',copy)}
  *bind(page:Page,phone:boolean):Generator<Step>{
    if(this.sides.has(phone))return
    const send=function*(glass:Glass,from:HTMLCanvasElement):Generator<Step,Texture>{
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
      c.canvas.width=from.width;c.canvas.height=from.height;c.drawImage(from,0,0);yield 'work'
      const d=yield* pixels(c);return yield* glass.send(new ImageData(d as Uint8ClampedArray<ArrayBuffer>,from.width,from.height))
    }
    this.sides.set(phone,{print:yield* send(this.glass,page.before(phone)),back:yield* send(this.glass,page.blank(phone))})
  }
  // Where every point of the sheet is, and which way it looks.
  private place(t:number,phone:boolean){
    const {gl}=this.glass,[W,H]=size(phone)
    if(!this.mesh){
      const array=gl.createVertexArray()!,points=gl.createBuffer()!,corners=gl.createBuffer()!,n:number[]=[],w=cols+1
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*w+i;n.push(a,a+1,a+w,a+1,a+w+1,a+w)}
      gl.bindVertexArray(array);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,corners);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(n),gl.STATIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferData(gl.ARRAY_BUFFER,w*(rows+1)*each*4,gl.DYNAMIC_DRAW)
      for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,each*4,i*16);gl.vertexAttribDivisor(i,0)}
      gl.bindVertexArray(null)
      this.mesh={array,points,data:new Float32Array(w*(rows+1)*each)}
    }
    const {points,data}=this.mesh,w=cols+1,put=(j:number,i:number,k:number)=>data[(j*w+i)*each+k]
    for(let j=0;j<=rows;j++){
      const b=shapeAt(t,j/rows*H,phone)
      for(let i=0;i<=cols;i++){const s=i/cols,[x,z]=along(b,s);data.set([x*W,j/rows*H,z*W,s],(j*w+i)*each);data[(j*w+i)*each+7]=j/rows}
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const l=Math.max(0,i-1),r=Math.min(cols,i+1),a=Math.max(0,j-1),b=Math.min(rows,j+1),d=(k:number)=>[put(j,r,k)-put(j,l,k),put(b,i,k)-put(a,i,k)]
      const [X,x]=d(0),[Y,y]=d(1),[Z,z]=d(2);data.set([Y*z-Z*y,Z*x-X*z,X*y-Y*x],(j*w+i)*each+4)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)
  }
  // Two sheets on the card while it moves: the soft shadow, half as fine, and the paper
  // itself, four samples for each pixel. They go again when it lies.
  private sheets(w:number,h:number):Sheet{
    if(this.sheet?.w===w&&this.sheet.h===h)return this.sheet
    this.free()
    const {gl}=this.glass,made:(()=>void)[]=[]
    const into=()=>{const f=gl.createFramebuffer()!;gl.bindFramebuffer(gl.FRAMEBUFFER,f);made.push(()=>gl.deleteFramebuffer(f));return f}
    const texture=(w:number,h:number)=>{
      const v=gl.createTexture()!;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,v);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);made.push(()=>gl.deleteTexture(v))
      for(const [n,m] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,m)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,v,0);return v
    }
    const buffer=(kind:number,at:number,n:number,w:number,h:number)=>{
      const b=gl.createRenderbuffer()!;gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,kind,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,b);made.push(()=>gl.deleteRenderbuffer(b))
    }
    const W=Math.ceil(w/2),H=Math.ceil(h/2),a=into(),soft=texture(W,H);buffer(gl.DEPTH_COMPONENT16,gl.DEPTH_ATTACHMENT,0,W,H)
    const b=into();buffer(gl.RGBA8,gl.COLOR_ATTACHMENT0,4,w,h);buffer(gl.DEPTH_COMPONENT16,gl.DEPTH_ATTACHMENT,4,w,h)
    const o=into(),sharp=texture(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    return this.sheet={w,h,gone:()=>made.forEach(f=>f()),soft:{into:a,texture:soft},sharp:{into:b,out:o,texture:sharp}}
  }
  // While it moves: its shadow as it lies on the page, and the leaf as one sees it.
  get seen(){const s=this.sheet;return s&&{shadow:{texture:s.soft.texture},paper:{texture:s.sharp.texture}}}
  free(){this.sheet?.gone();this.sheet=undefined}
  // First what it throws on the desk, then the leaf itself: his paw is between the two.
  // `paper`: where the page lies in the frame.
  draw(c:C,w:number,h:number,t:number,phone:boolean,paper:DOMMatrix,what:'shade'|'leaf'){
    const sides=this.sides.get(phone)
    if(!sides)return
    const {glass}=this,{gl}=glass,k=Math.min(1,2000/Math.max(w,h)),X=Math.round(w*k),Y=Math.round(h*k)
    glass.size(X,Y);const {soft,sharp}=this.sheets(X,Y),shade=what==='shade'
    this.place(t,phone)
    glass.use(shade?'leaf-shade':'leaf',{paper:[paper.a,paper.b,0,paper.c,paper.d,0,paper.e,paper.f,1],frame:[w,h],eye:pageAt(paper,w,h),high:high(phone),up:rises,off:clear(t),shade:shade?layers:0,page:size(phone),print:sides.print,back:sides.back})
    gl.bindFramebuffer(gl.FRAMEBUFFER,shade?soft.into:sharp.into)
    if(shade)gl.viewport(0,0,Math.ceil(X/2),Math.ceil(Y/2))
    gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);glass.blend(shade?'add':'none')
    gl.bindVertexArray(this.mesh!.array)
    if(shade)gl.drawElementsInstanced(gl.TRIANGLES,cols*rows*6,gl.UNSIGNED_SHORT,0,layers);else gl.drawElements(gl.TRIANGLES,cols*rows*6,gl.UNSIGNED_SHORT,0)
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST)
    if(!shade){
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sharp.into);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sharp.out)
      gl.blitFramebuffer(0,0,X,Y,0,0,X,Y,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,X,Y);glass.clear()
    glass.use('leaf-copy',{from:{texture:shade?soft.texture:sharp.texture},shade:shade?1:0});glass.fill('none')
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,X,Y,0,0,w,h);c.restore()
  }
}
