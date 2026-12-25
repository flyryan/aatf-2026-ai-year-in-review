import type {Glass,Texture} from '../../glass/glass.ts'

// A drawing that can be bent. It is cut into parts, each part is a mesh, and for every
// frame somebody says where the corners of the mesh are. There are two ways to say it:
// `limb` for what has an axis, a finger or a tail, and `warp` for the rest. Neither knows
// anything of the card.

// An axis: points along the middle, and how thick it is there, as half its width. `z` is
// the height above whatever it throws its shadow on.
export type Joint=readonly [x:number,y:number,half:number,z?:number]
export type Axis=readonly Joint[]
const steps=8
export type Spine={at:Float32Array,n:number}
// Smooth through all joints. Every joint keeps its number, whatever the lengths are, so a
// knuckle stays a knuckle. Six numbers for each place: x, y, half, z and the way it runs.
export function spine(axis:Axis,into?:Spine):Spine{
  const n=(axis.length-1)*steps+1,out=into?.n===n?into:{at:new Float32Array(n*6),n},{at}=out,last=axis.length-1
  for(let i=0;i<n;i++){
    const j=Math.min(last-1,Math.floor(i/steps)),u=i/steps-j,a=axis[j],b=axis[j+1],long=Math.hypot(b[0]-a[0],b[1]-a[1])
    const o=axis[Math.max(0,j-1)],e=axis[Math.min(last,j+2)],q=u*u,c=q*u,h0=2*c-3*q+1,h1=c-2*q+u,h2=3*q-2*c,h3=c-q
    // Tangents go by the lengths of the two bones, or a short one would make a loop.
    const before=j?Math.hypot(a[0]-o[0],a[1]-o[1]):long,after=j<last-1?Math.hypot(e[0]-b[0],e[1]-b[1]):long
    for(let k=0;k<4;k++){
      const p=a[k]??0,r=b[k]??0,m0=j?((p-(o[k]??0))/before*long+(r-p)/long*before)/(long+before)*long:0,m1=j<last-1?((r-p)/long*after+((e[k]??0)-r)/after*long)/(long+after)*long:0
      const s0=j?m0:last===1?r-p:1.5*(r-p)-m1/2,s1=j<last-1?m1:last===1?r-p:1.5*(r-p)-m0/2
      at[i*6+k]=h0*p+h1*s0+h2*r+h3*s1
    }
  }
  for(let i=0;i<n;i++){
    const a=Math.max(0,i-1)*6,b=Math.min(n-1,i+1)*6,x=at[b]-at[a],y=at[b+1]-at[a+1],l=Math.hypot(x,y)||1
    at[i*6+4]=x/l;at[i*6+5]=y/l
  }
  return out
}
// An axis as its bones: where it begins, and for every bone which way and how long, then all
// widths and heights. Between two of them one may simply count: then a finger goes round its
// knuckle, and never gets short on the way. `like`: angles go the short way from there.
export type Bones=Float32Array
export function bones(axis:Axis,like?:Bones):Bones{
  const n=axis.length,out=new Float32Array(n*4)
  axis.forEach(([x,y,half,z=0],i)=>{
    if(i){
      const [a,b]=axis[i-1];let turn=Math.atan2(y-b,x-a);if(like)turn+=Math.round((like[i*2]-turn)/Math.PI/2)*Math.PI*2
      out[i*2]=turn;out[i*2+1]=Math.hypot(x-a,y-b)
    }else{out[0]=x;out[1]=y}
    out[n*2+i]=half;out[n*3+i]=z
  })
  return out
}
export function joints(b:Bones):[number,number,number,number][]{
  const n=b.length/4;let x=b[0],y=b[1]
  return Array.from({length:n},(_,i)=>{if(i){x+=b[i*2+1]*Math.cos(b[i*2]);y+=b[i*2+1]*Math.sin(b[i*2])}return [x,y,b[n*2+i],b[n*3+i]]})
}
// Where a point of the drawing is on that axis: how far along, how far across in halves of
// its width, and how far beside its place along the axis: that is much only beyond the ends.
export function bind(axis:Axis,points:ArrayLike<number>):Float32Array{
  const {at,n}=spine(axis),out=new Float32Array(points.length/2*3)
  for(let p=0;p<points.length/2;p++){
    const x=points[p*2],y=points[p*2+1];let best=Infinity
    for(let i=0;i<n-1;i++){
      const a=i*6,b=a+6,dx=at[b]-at[a],dy=at[b+1]-at[a+1],l=dx*dx+dy*dy,free=((x-at[a])*dx+(y-at[a+1])*dy)/l,u=Math.max(0,Math.min(1,free)),qx=x-at[a]-dx*u,qy=y-at[a+1]-dy*u,d=qx*qx+qy*qy
      if(d>=best)continue
      best=d
      const [tx,ty]=[at[a+4]+(at[b+4]-at[a+4])*u,at[a+5]+(at[b+5]-at[a+5])*u],t=Math.hypot(tx,ty)||1,half=at[a+2]+(at[b+2]-at[a+2])*u
      out[p*3]=i+u;out[p*3+1]=(qx*-ty+qy*tx)/t/half;out[p*3+2]=(qx*tx+qy*ty)/t
    }
  }
  return out
}
// The same points on the axis of this moment. The axis may be longer or shorter than in the
// drawing: the part is stretched along it and keeps its width. `round`: how much longer or
// shorter its end is. x, y and z for each, beginning at `from` in `out`.
export function limb(bound:Float32Array,{at,n}:Spine,out:Float32Array,from=0,stride=3,round=1){
  for(let p=0,o=from;p<bound.length;p+=3,o+=stride){
    const i=Math.min(n-2,Math.floor(bound[p])),u=bound[p]-i,a=i*6,b=a+6,mix=(k:number)=>at[a+k]+(at[b+k]-at[a+k])*u
    const tx=mix(4),ty=mix(5),t=Math.hypot(tx,ty)||1,w=bound[p+1]*mix(2),e=bound[p+2]*(bound[p]>n-1.001?round:1)
    out[o]=mix(0)+(tx*e-ty*w)/t;out[o+1]=mix(1)+(ty*e+tx*w)/t;out[o+2]=mix(3)
  }
}

// Where a finger grows out of the hand it goes with the hand: from joint `a` to joint `b` the
// corners pass from where the hand has them to where the finger has them.
export function graft(bound:Float32Array,hand:Float32Array,out:Float32Array,a=0,b=1,from=0,stride=3){
  for(let p=0,o=from,h=0;p<bound.length;p+=3,o+=stride,h+=3){
    const u=Math.max(0,(bound[p]/steps-a)/(b-a))
    if(u>=1)continue
    const k=u*u*(3-2*u);for(let i=0;i<3;i++)out[o+i]=hand[h+i]+(out[o+i]-hand[h+i])*k
  }
}

// A thin plate through landmarks: exact on each of them, as even as it can be in between.
// What only depends on the drawing is worked out once.
export class Warp{
  private readonly weights:Float64Array // for every corner its share of every landmark
  readonly corners:number
  readonly marks:number
  constructor(marks:ArrayLike<number>,points:ArrayLike<number>,stiff=0){
    const m=this.marks=marks.length/2,c=this.corners=points.length/2,n=m+3,a=new Float64Array(n*n*2),scale=1/100
    const far=(x:number,y:number)=>{const d=(x*x+y*y)*scale*scale;return d<1e-12?0:d*Math.log(d)}
    for(let i=0;i<m;i++){
      for(let j=0;j<m;j++)a[i*n*2+j]=i===j?stiff:far(marks[i*2]-marks[j*2],marks[i*2+1]-marks[j*2+1])
      for(const [k,v] of [1,marks[i*2]*scale,marks[i*2+1]*scale].entries())a[i*n*2+m+k]=a[(m+k)*n*2+i]=v
    }
    for(let i=0;i<n;i++)a[i*n*2+n+i]=1
    for(let i=0;i<n;i++){
      let top=i;for(let r=i+1;r<n;r++)if(Math.abs(a[r*n*2+i])>Math.abs(a[top*n*2+i]))top=r
      if(top!==i)for(let k=0;k<2*n;k++)[a[i*n*2+k],a[top*n*2+k]]=[a[top*n*2+k],a[i*n*2+k]]
      const d=a[i*n*2+i];if(Math.abs(d)<1e-12)throw Error('Landmarks lie on one another')
      for(let k=0;k<2*n;k++)a[i*n*2+k]/=d
      for(let r=0;r<n;r++){const f=a[r*n*2+i];if(r!==i&&f)for(let k=0;k<2*n;k++)a[r*n*2+k]-=f*a[i*n*2+k]}
    }
    this.weights=new Float64Array(c*m);const v=new Float64Array(n)
    for(let p=0;p<c;p++){
      const x=points[p*2],y=points[p*2+1]
      for(let j=0;j<m;j++)v[j]=far(x-marks[j*2],y-marks[j*2+1])
      v[m]=1;v[m+1]=x*scale;v[m+2]=y*scale
      for(let j=0;j<m;j++){let s=0;for(let i=0;i<n;i++)s+=v[i]*a[i*n*2+n+j];this.weights[p*m+j]=s}
    }
  }
  // `now`: where the landmarks are, x, y and z for each.
  place(now:ArrayLike<number>,out:Float32Array,from=0,stride=3){
    const {weights:w,marks:m}=this
    for(let p=0,o=from;p<this.corners;p++,o+=stride){
      let x=0,y=0,z=0
      for(let j=0;j<m;j++){const s=w[p*m+j];x+=s*now[j*3];y+=s*now[j*3+1];z+=s*now[j*3+2]}
      out[o]=x;out[o+1]=y;out[o+2]=z
    }
  }
}
// The corners and the triangles of a grid over a rectangle.
export function grid(x:number,y:number,w:number,h:number,cols:number,rows:number){
  const points=new Float32Array((cols+1)*(rows+1)*2),faces:number[]=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const p=j*(cols+1)+i;points[p*2]=x+w*i/cols;points[p*2+1]=y+h*j/rows}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,c=a+cols+1;faces.push(a,a+1,c,a+1,c+1,c)}
  return {points,faces}
}

// All parts of a drawing on the card. Whoever draws says where: into which target, how large
// and through which matrix. The outline of a part is the clear edge of its picture, so the
// parts can lie over one another without a depth buffer.
export type Mesh={readonly array:WebGLVertexArrayObject,readonly count:number,readonly texture:WebGLTexture}
// uv: 0 to 1 on its picture. over: a second picture and where each corner is on that one,
// for its colours alone; the outline always comes from the first.
export type Cut={readonly uv:Float32Array,readonly faces:readonly number[],readonly texture:Texture,readonly over?:{readonly uv:Float32Array,readonly texture:Texture}}
export type Turn=readonly [name:string,much:number,there?:number]|string // a part, how much of its second picture it has, and how much of it is there at all
const vertex=/* glsl */`#version 300 es
layout(location=0) in vec4 at;layout(location=1) in vec2 first;layout(location=2) in vec2 second;
uniform mat3 turn;uniform vec2 frame;uniform float flip;out vec2 uv,other;
void main(){vec3 p=turn*vec3(at.xy,1.);uv=first;other=second;gl_Position=vec4(p.x/frame.x*2.-1.,(1.-p.y/frame.y*2.)*flip,0.,1.);}`
const fragment=/* glsl */`#version 300 es
precision highp float;
in vec2 uv,other;out vec4 color;uniform sampler2D art,over;uniform float much,sharp;uniform vec4 light;
void main(){
  color=texture(art,uv,sharp);
  if(much>0.){vec4 c=texture(over,other,sharp);if(c.a>.02)color.rgb=mix(color.rgb,c.rgb/c.a*color.a,much*smoothstep(.02,.5,c.a));}
  color=vec4(color.rgb*light.rgb,color.a)*light.a;
}`
export class Skin{
  private parts=new Map<string,Mesh&{place:WebGLBuffer,data:Float32Array,over?:Texture,made:WebGLBuffer[]}>()
  private readonly glass:Glass
  constructor(glass:Glass){this.glass=glass}
  static compile(glass:Glass){glass.compile('skin',fragment,vertex)}
  add(name:string,{uv,faces,texture,over}:Cut){
    const {gl}=this.glass,n=uv.length/2,array=gl.createVertexArray()!,made:WebGLBuffer[]=[],data=new Float32Array(n*4)
    const buffer=(kind:number,what:ArrayBufferView<ArrayBuffer>|number,use:number)=>{const b=gl.createBuffer()!;made.push(b);gl.bindBuffer(kind,b);gl.bufferData(kind,what as number,use);return b}
    const corners=(i:number,size:number)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,0,0)}
    gl.bindVertexArray(array)
    buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),gl.STATIC_DRAW)
    const place=buffer(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);corners(0,4)
    buffer(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW);corners(1,2)
    if(over){buffer(gl.ARRAY_BUFFER,new Float32Array(over.uv),gl.STATIC_DRAW);corners(2,2)}
    gl.bindVertexArray(null)
    this.parts.set(name,{array,count:faces.length,texture:texture.texture,over:over?.texture,place,data,made})
  }
  // Where its corners are now: x, y and height for each, and through `to` where that is for
  // whoever draws: [a, b, c, d, e, f] as a canvas has it, and what is added to the height.
  put(name:string,at:Float32Array,to:readonly number[]=[1,0,0,1,0,0],up=0){
    const {gl}=this.glass,{data,place}=this.parts.get(name)!,[a,b,c,d,e,f]=to
    for(let i=0,o=0;i<at.length;i+=3,o+=4){const x=at[i],y=at[i+1];data[o]=a*x+c*y+e;data[o+1]=b*x+d*y+f;data[o+2]=at[i+2]+up}
    gl.bindBuffer(gl.ARRAY_BUFFER,place);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)
  }
  mesh(name:string):Mesh{return this.parts.get(name)!}
  // From below to the top, onto whatever target is bound. `turn`: from there to pixels of a
  // frame w by h. flip: for a target of one's own that somebody reads from the top line on.
  draw(order:readonly Turn[],turn:readonly number[],w:number,h:number,{light=[1,1,1,1],sharp=-.5,flip=false}:{light?:readonly number[],sharp?:number,flip?:boolean}={}){
    const {glass}=this,{gl}=glass
    glass.blend('over')
    for(const t of order){
      const [name,much,there=1]=typeof t==='string'?[t,0]:t,p=this.parts.get(name)!,art={texture:p.texture}
      glass.use('skin',{turn,frame:[w,h],flip:flip?-1:1,art,over:p.over??art,much:p.over?much:0,sharp,light:[light[0],light[1],light[2],light[3]*there]})
      gl.bindVertexArray(p.array);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,0)
    }
    gl.bindVertexArray(null)
  }
  drop(){
    const {gl}=this.glass
    for(const {array,made} of this.parts.values()){gl.deleteVertexArray(array);made.forEach(b=>gl.deleteBuffer(b))}
    this.parts.clear()
  }
}
// A target of its own with four samples for each pixel: for parts whose outline is the edge
// of a mesh, or that somebody needs as a picture again.
export class Sheet{
  private made?:{w:number,h:number,into:WebGLFramebuffer,out:WebGLFramebuffer,texture:WebGLTexture,gone:()=>void}
  private readonly glass:Glass
  constructor(glass:Glass){this.glass=glass}
  begin(w:number,h:number){
    const {gl}=this.glass
    if(this.made?.w!==w||this.made.h!==h){
      this.free()
      const into=gl.createFramebuffer()!,out=gl.createFramebuffer()!,color=gl.createRenderbuffer()!,texture=gl.createTexture()!
      gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color)
      gl.bindFramebuffer(gl.FRAMEBUFFER,out);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h)
      for(const [n,m] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,m)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
      this.made={w,h,into,out,texture,gone(){gl.deleteFramebuffer(into);gl.deleteFramebuffer(out);gl.deleteRenderbuffer(color);gl.deleteTexture(texture)}}
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.made!.into);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  }
  // Four samples become one, and it is a picture for the next shader. The canvas is bound again.
  end():Texture{
    const {gl}=this.glass,{w,h,into,out,texture}=this.made!
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,into);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,out)
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0])
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {texture}
  }
  free(){this.made?.gone();this.made=undefined}
}
