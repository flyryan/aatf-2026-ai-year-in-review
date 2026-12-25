import {type C,ease,mix} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import type {Mesh} from './puppet.ts'
import {shadow} from './shadow.ts'
import {flat,now} from './slice.ts'
import {emptied} from '../../overture/kept.ts'

// What his paws and the pencil keep from the lamp, above the page. The lamp hangs over the
// upper left, as for the leaf (leaf.ts), and this is as dark as the leaf's own shadow.
//
// The bulb is no point. The paw throws its shadow once for each of twelve bits of it, and
// what lies z above the page is moved by z on the way: so the shadow is dark and close where
// a finger touches, and parts from the arm and gets soft where that is up. Every bit has a
// channel of its own, and there only the darkest counts: the thumb over the palm throws one
// shadow and not two.
const bits=12,tiles=bits/4
const vertex=/* glsl */`#version 300 es
layout(location=0) in vec4 at;layout(location=1) in vec2 st;
uniform mat3 paper;uniform vec2 size;uniform vec3 eye;uniform float lift,ground,fine;
out vec2 uv;out float line,soft;flat out vec4 bit;
void main(){
  float i=float(gl_InstanceID),a=2.*(i+.5)/${bits}.-1.,z=max(0.,at.z-ground);
  // What is high up is seen further out than it is.
  float up=max(0.,lift-ground);vec2 p=eye.xy+(at.xy+vec2(0.,.2*up)-eye.xy)*(1.-up/eye.z);
  p+=z*(vec2(.27,.24)+.15*a*vec2(.80,.60)+.05*sin(i*2.39996)*vec2(-.60,.80));
  vec2 f=(paper*vec3(p,1.)).xy/size;
  uv=st;line=f.y;soft=log2(1.+z*.025*fine);int k=gl_InstanceID;bit=vec4(k%4==0,k%4==1,k%4==2,k%4==3);
  gl_Position=vec4(f.x*2.-1.,(float(k/4)+f.y)/${tiles}.*2.-1.,0.,1.);
}`
const one=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;in float line,soft;flat in vec4 bit;out vec4 color;uniform sampler2D art;
void main(){if(line<0.||line>1.)discard;color=bit*texture(art,uv,soft).a;}`
const all=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;uniform sampler2D from,leaf,sheet;uniform vec2 part,cell;uniform vec4 box;uniform float dark,shaded,onLeaf;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y),frame=box.xy+p*box.zw;frame.y=1.-frame.y;
  float sum=0.;
  for(int k=0;k<${tiles};k++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    vec2 q=clamp(p+cell*vec2(x,y),cell*.5,1.-cell*.5);
    sum+=dot(texture(from,vec2(q.x,(float(k)+q.y)/${tiles}.)*part),vec4(1.))*(2.-abs(float(x)))*(2.-abs(float(y)));
  }
  float a=dark*sum/${bits*16}.;
  // Where the leaf keeps the same lamp away already, it is only as dark as the darker one.
  if(shaded>0.){float b=0.;vec2 d=2.2/vec2(textureSize(leaf,0));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)b+=texture(leaf,frame+d*1.5*vec2(x,y)).a/9.;b*=.54;a=1.-(1.-max(a,b))/(1.-b);}
  if(onLeaf>0.)a*=texture(sheet,frame).a;
  color=vec4(vec3(.23,.105,.035)*a,a);
}`
export type On={
  lift?:number // how high the place is where it has the leaf, if it is drawn as seen from there
  ground?:number // how high that is what the shadow falls on
  leaf?:Texture // the leaf's shadow that is there already
  sheet?:Texture // the leaf itself: only there it falls
}
export class Shade{
  readonly programs=['paw-bits','paw-shade'] as const
  private made?:{w:number,h:number,into:WebGLFramebuffer,texture:WebGLTexture}
  private readonly glass:Glass
  constructor(glass:Glass){this.glass=glass}
  compile(){this.glass.compile('paw-bits',one,vertex);this.glass.compile('paw-shade',all)}
  private sheet(w:number,h:number){
    if(this.made&&this.made.w>=w&&this.made.h>=h)return this.made
    this.free()
    const {gl}=this.glass,texture=gl.createTexture()!,into=gl.createFramebuffer()!
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h)
    for(const [n,m] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,m)
    gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    return this.made={w,h,into,texture}
  }
  // Goes under the paw, right before it is drawn. `paper`: where the page lies in the frame;
  // box: where the paw is on the page; eye: the point of the page the lens stands over, and
  // how high.
  draw(c:C,w:number,h:number,paper:DOMMatrix,meshes:readonly Mesh[],box:readonly number[],eye:readonly number[],{lift=0,ground=0,leaf,sheet}:On={}){
    if(!meshes.length)return
    const {glass}=this,{gl}=glass,k=Math.min(1,2000/Math.max(w,h)),X=Math.round(w*k),Y=Math.round(h*k),room=[-60,-60,150,150]
    const corners=[[0,1],[2,1],[0,3],[2,3]].map(([i,j])=>paper.transformPoint({x:box[i]+room[i],y:box[j]+room[j]})),xs=corners.map(p=>p.x),ys=corners.map(p=>p.y)
    const l=Math.max(0,Math.floor(Math.min(...xs))),t=Math.max(0,Math.floor(Math.min(...ys))),W=Math.min(w,Math.ceil(Math.max(...xs)))-l,H=Math.min(h,Math.ceil(Math.max(...ys)))-t
    if(W<=0||H<=0)return
    const f=Math.min(1,X/W,Y/H),a=Math.ceil(W*f),b=Math.ceil(H*f),A=Math.ceil(a/2),B=Math.ceil(b/2)
    glass.size(X,Y);const {into,texture,w:wide,h:high}=this.sheet(Math.ceil(X/2)+1,(Math.ceil(Y/2)+1)*tiles)
    gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.viewport(0,0,A,B*tiles);glass.clear()
    for(const {array,count,texture:art} of meshes){
      glass.use('paw-bits',{paper:[paper.a,paper.b,0,paper.c,paper.d,0,paper.e-l,paper.f-t,1],size:[W,H],eye,lift,ground,fine:Math.hypot(paper.a,paper.b)*f/2,art:{texture:art}})
      gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.bindVertexArray(array);gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,bits)
    }
    gl.blendEquation(gl.FUNC_ADD);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    glass.clear();gl.viewport(0,Y-b,a,b)
    const from={texture}
    glass.use('paw-shade',{from,leaf:leaf??from,sheet:sheet??from,part:[A/wide,B*tiles/high],cell:[1/A,1/B],box:[l/w,t/h,W/w,H/h],dark,shaded:leaf?1:0,onLeaf:sheet?1:0});glass.fill('none')
    gl.viewport(0,0,X,Y)
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,a,b,l,t,W,H);c.restore()
  }
  free(){
    if(!this.made)return
    const {gl}=this.glass;gl.deleteFramebuffer(this.made.into);gl.deleteTexture(this.made.texture);this.made=undefined
  }
}

// The pencil that lies on the leaf is a picture, and so is its shadow: one close under it,
// a softer one a little off it.
const dark=.74,tone='#3b1b09',fine=.8,rim=40 // fine: sheet pixels for a unit of the page; rim: what the blur needs round it
type Art={size:readonly number[],scale:number}
let casts:Record<'touch'|'near',HTMLCanvasElement>|undefined
export const forgetPencil=()=>{casts=undefined}
emptied(forgetPencil)
function *cast({size:[w,h],scale}:Art,im:HTMLImageElement){
  const q=fine/scale,shape=()=>{const g=flat(w*q+rim*2,h*q+rim*2);g.imageSmoothingQuality='high';g.drawImage(source(im),rim,rim,w*q,h*q);return g}
  casts={touch:yield* shadow(shape(),1,tone,1),near:yield* shadow(shape(),2,tone,1)}
}
// In its own picture, right before it is drawn. `z`: how high it is; k: how large one unit of
// the picture is on the page.
export function under(c:C,art:Art,im:HTMLImageElement,z:number,k:number){
  if(!casts)now(cast(art,im))
  const {size:[w,h],scale}=art,m=c.getTransform(),all=c.globalAlpha,u=Math.hypot(m.a,m.b)/k,r=rim*scale/fine,off=ease(0,46,z)
  for(const [sheet,low,much] of [[casts!.near,20,mix(1.05,.42,off)],[casts!.touch,5,.8*(1-off)**2]] as const){
    if(much<=.004)continue
    c.save();c.setTransform(m.a,m.b,m.c,m.d,m.e+.27*u*(low+z),m.f+.24*u*(low+z))
    c.globalAlpha=all*dark*much;c.drawImage(sheet,-r,-r,w+2*r,h+2*r);c.restore()
  }
}
