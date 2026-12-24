import type {Tube} from '../../previously/tube.ts'
import type {Glass,Texture} from './glass.ts'

// The film bends what is on the tube in three passes over canvases larger than
// the screen. In the first seconds the picture on it is the running film, and
// that alone is enough work for a frame. So here the same curve is one shader:
// for every pixel of the glass it looks up where on the flat picture it came
// from. Scanlines, reflections and the edge are still the film's own.
export const bent=/* glsl */`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform sampler2D film;uniform vec2 from,span,texel;uniform vec4 at;uniform float bow,spread;
vec2 flat_(vec2 p){
  float v=(p.y-220.)/102.,x=399.+(p.x-399.-bow*5.6*v)/(1.-bow*.034*v*v);
  float u=(x-399.)/121.;
  return vec2(x,220.+(p.y-220.-bow*(2.2*u*u-11.3*u))/(1.-bow*(.065*u*u+.036*u)));
}
void main(){
  vec2 p=(flat_(from+vec2(uv.x,1.-uv.y)*span)-at.xy)/at.zw,a=vec2(.38,.92)*texel*spread,b=vec2(-a.y*texel.x/texel.y,a.x*texel.y/texel.x);
  vec3 c=(texture(film,p+a).rgb+texture(film,p-a).rgb+texture(film,p+b).rgb+texture(film,p-b).rgb)*.25;
  vec2 e=min(p,1.-p)/max(fwidth(p),vec2(1e-6))+.5;
  color=vec4(mix(vec3(.0078,.0235,.0471),c,clamp(min(e.x,e.y),0.,1.)),1.);
}`
type Bounds={left:number,right:number,top:number,bottom:number}
type Rect={x:number,y:number,w:number,h:number}
type Project=(doc:unknown,bounds:Bounds,zoom:number,bow:number,focus:number,w:number,h:number)=>{image:HTMLCanvasElement,W:number,H:number,left:number,top:number,scale:number}

export class Bend{
  private film?:Texture
  // What stands on the tube, and where: the film's frame in room units. Without
  // it the film's own passes do the work.
  showing?:{frame:HTMLCanvasElement,at:Rect,x:number,y:number}
  constructor(private glass:Glass){}
  compile(){this.glass.compile('bent',bent)}
  // The only step of the film's tube that is replaced.
  into(tube:Tube){
    const own=tube as unknown as {project:Project},before=own.project
    own.project=(doc,bounds,zoom,bow,focus,w,h)=>this.showing?this.project(bounds,zoom,bow,w,h):before.call(tube,doc,bounds,zoom,bow,focus,w,h)
  }
  private project(bounds:Bounds,zoom:number,bow:number,w:number,h:number){
    const {frame,at,x,y}=this.showing!,{gl}=this.glass
    // Whole pixels of the screen, so nothing is sampled twice.
    const L=Math.floor(Math.max(256,bounds.left)*zoom+x),T=Math.floor(Math.max(92,bounds.top)*zoom+y)
    const W=Math.min(w+96,Math.ceil(Math.min(544,bounds.right)*zoom+x)-L),H=Math.min(h+96,Math.ceil(Math.min(348,bounds.bottom)*zoom+y)-T)
    const left=(L-x)/zoom,top=(T-y)/zoom
    this.glass.size(w+96,h+96)
    gl.viewport(0,h+96-H,W,H)
    if(!this.film){
      this.film={texture:gl.createTexture()!}
      gl.bindTexture(gl.TEXTURE_2D,this.film.texture)
      for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    }
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.film.texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame)
    // How many pixels of the film fall on one of the screen.
    const less=frame.width/(at.w*zoom)
    this.glass.use('bent',{film:this.film,from:[left,top],span:[W/zoom,H/zoom],at:[at.x,at.y,at.w,at.h],texel:[1/frame.width,1/frame.height],bow,spread:.42*Math.sqrt(Math.max(0,less*less-1))})
    this.glass.fill()
    return {image:this.glass.canvas,W,H,left,top,scale:zoom}
  }
}
